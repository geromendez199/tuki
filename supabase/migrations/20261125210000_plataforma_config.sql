-- Interruptores, tarifa de servicio, recargo por lluvia (manual), parámetros de despacho y monitor de integraciones.

-- ---------------------------------------------------------------- despacho
alter table ops.dispatch_config add column if not exists max_concurrent_per_rider smallint not null default 3 check (max_concurrent_per_rider between 1 and 10);

create or replace function ops.despacho_max_simultaneas() returns integer language sql stable security definer set search_path = '' as $$
  select coalesce((select max_concurrent_per_rider::integer from ops.dispatch_config where is_active), 3);
$$;
revoke all on function ops.despacho_max_simultaneas() from public, anon, authenticated;

-- El tope de entregas simultáneas por repartidor deja de estar fijo en 3: sale de la configuración activa.
do $$ declare r record; d text;
begin
  for r in select * from (values
    ('public.tomar_entrega(text)', $q$if v_activas >= 3 then raise exception 'Ya tenés 3 entregas en curso' using errcode = 'P0001'; end if;$q$,
       $q$if v_activas >= ops.despacho_max_simultaneas() then raise exception 'Ya tenés % entregas en curso', ops.despacho_max_simultaneas() using errcode = 'P0001'; end if;$q$),
    ('public.ops_reasignar_repartidor(text,uuid,text)', $q$if v_activas >= 3 then raise exception 'Ese repartidor ya tiene 3 entregas en curso' using errcode = 'P0001'; end if;$q$,
       $q$if v_activas >= ops.despacho_max_simultaneas() then raise exception 'Ese repartidor ya tiene % entregas en curso', ops.despacho_max_simultaneas() using errcode = 'P0001'; end if;$q$)
  ) as x(firma, desde, hasta) loop
    d := pg_get_functiondef(r.firma::regprocedure);
    if position(r.desde in d) = 0 then raise exception 'ancla no encontrada en %', r.firma; end if;
    execute replace(d, r.desde, r.hasta);
  end loop;
end $$;

create or replace function public.ops_despacho_obtener() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.puede_admin('dispatch.manage') then raise exception 'Sin permiso' using errcode = '42501'; end if;
  return jsonb_build_object(
    'activa', (select to_jsonb(c) - 'created_by' from ops.dispatch_config c where c.is_active),
    'historial', coalesce((select jsonb_agg(jsonb_build_object('version', h.version, 'creada', h.created_at, 'activa', h.is_active) order by h.version desc) from (select * from ops.dispatch_config order by version desc limit 15) h), '[]'::jsonb));
end $$;

-- Guarda una versión nueva y la activa. Las anteriores quedan en el historial.
create or replace function public.ops_despacho_guardar(p jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare v_ver integer;
begin
  if not privado.puede_admin('dispatch.manage') then raise exception 'Sin permiso para cambiar el despacho' using errcode = '42501'; end if;
  if coalesce((p ->> 'max_radius_m')::integer, 0) < coalesce((p ->> 'initial_radius_m')::integer, 0) then raise exception 'El radio máximo no puede ser menor al inicial' using errcode = '22023'; end if;
  select coalesce(max(version), 0) + 1 into v_ver from ops.dispatch_config;
  update ops.dispatch_config set is_active = false where is_active;
  begin
    insert into ops.dispatch_config (version, is_active, initial_radius_m, radius_step_m, radius_expand_every_s, max_radius_m, offer_timeout_s, batching_enabled, batching_max_orders, batching_max_detour_m,
      rejection_penalty_score, rejection_cooldown_s, max_concurrent_per_rider, created_by)
    values (v_ver, true, (p ->> 'initial_radius_m')::integer, (p ->> 'radius_step_m')::integer, (p ->> 'radius_expand_every_s')::integer, (p ->> 'max_radius_m')::integer, (p ->> 'offer_timeout_s')::integer,
      (p ->> 'batching_enabled')::boolean, (p ->> 'batching_max_orders')::smallint, (p ->> 'batching_max_detour_m')::integer, (p ->> 'rejection_penalty_score')::numeric, (p ->> 'rejection_cooldown_s')::integer,
      (p ->> 'max_concurrent_per_rider')::smallint, (select auth.uid()));
  exception when check_violation or numeric_value_out_of_range or invalid_text_representation or not_null_violation then
    raise exception 'Algún valor está fuera de rango. Revisá los límites de cada campo.' using errcode = '22023';
  end;
  insert into public.auditoria_admin (autor_id, autor_rol, accion, detalle) values ((select auth.uid()), 'operador', 'despacho_guardar', jsonb_build_object('version', v_ver));
  return v_ver;
end $$;

-- ---------------------------------------------------------------- tarifas
create or replace function public.ops_tarifas_obtener() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.puede_admin('pricing.manage') then raise exception 'Sin permiso' using errcode = '42501'; end if;
  return jsonb_build_object(
    'servicio', (select jsonb_build_object('pct', pct, 'minimo', min_fee, 'maximo', max_fee) from ops.service_fee_rules where zone_id is null and is_active order by id limit 1),
    'lluvia_multiplicador', (select multiplier from ops.weather_surge_rules where zone_id is null order by id limit 1),
    'lluvia_activa', ops.flag_enabled('weather.rain_mode'));
end $$;

create or replace function public.ops_servicio_guardar(p_pct numeric, p_minimo numeric, p_maximo numeric) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.puede_admin('pricing.manage') then raise exception 'Sin permiso para cambiar tarifas' using errcode = '42501'; end if;
  if p_pct is null or p_pct < 0 or p_pct > 30 then raise exception 'El porcentaje debe estar entre 0 y 30' using errcode = '22023'; end if;
  if coalesce(p_minimo, 0) < 0 or (p_maximo is not null and p_maximo < coalesce(p_minimo, 0)) then raise exception 'Revisá el mínimo y el máximo' using errcode = '22023'; end if;
  update ops.service_fee_rules set is_active = false where zone_id is null and is_active;
  insert into ops.service_fee_rules (zone_id, pct, min_fee, max_fee, is_active) values (null, round(p_pct, 2), coalesce(p_minimo, 0), p_maximo, true);
  insert into public.auditoria_admin (autor_id, autor_rol, accion, detalle) values ((select auth.uid()), 'operador', 'servicio_guardar', jsonb_build_object('pct', p_pct, 'minimo', p_minimo, 'maximo', p_maximo));
end $$;

create or replace function public.ops_lluvia_guardar(p_multiplicador numeric) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.puede_admin('pricing.manage') then raise exception 'Sin permiso para cambiar tarifas' using errcode = '42501'; end if;
  if p_multiplicador is null or p_multiplicador < 1 or p_multiplicador > 3 then raise exception 'El recargo debe estar entre 1 y 3 veces el envío' using errcode = '22023'; end if;
  if exists (select 1 from ops.weather_surge_rules where zone_id is null) then
    update ops.weather_surge_rules set multiplier = round(p_multiplicador, 2), is_enabled = true where zone_id is null;
  else
    insert into ops.weather_surge_rules (zone_id, condition, precip_mm_h_min, multiplier, is_enabled) values (null, 'rain_heavy', 0.1, round(p_multiplicador, 2), true);
  end if;
  insert into public.auditoria_admin (autor_id, autor_rol, accion, detalle) values ((select auth.uid()), 'operador', 'lluvia_guardar', jsonb_build_object('multiplicador', p_multiplicador));
end $$;

-- Lo que el carrito necesita saber de un comercio: qué está habilitado y qué tarifas rigen. Es solo vista previa; manda crear_pedido.
create or replace function public.config_pedido(p_local text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'Necesitás una sesión' using errcode = '28000'; end if;
  return jsonb_build_object(
    'envio_domicilio', ops.flag_enabled('delivery.home', null, p_local),
    'efectivo', ops.flag_enabled('payments.cash', null, p_local),
    'cupones', ops.flag_enabled('coupons.enabled', null, p_local),
    'servicio', (select jsonb_build_object('pct', pct, 'minimo', min_fee, 'maximo', max_fee) from ops.service_fee_rules where zone_id is null and is_active order by id limit 1),
    'recargo_lluvia', case when ops.flag_enabled('weather.rain_mode', null, p_local) then coalesce((select multiplier from ops.weather_surge_rules where zone_id is null order by id limit 1), 1) else 1 end);
end $$;

-- crear_pedido: interruptores, recargo por lluvia y tarifa de servicio, calculados por el servidor.
do $$ declare d text;
  v_ancla constant text := $q$if nullif(trim(coalesce(p_cupon, '')), '') is not null then$q$;
begin
  d := pg_get_functiondef('public.crear_pedido(text,text,jsonb,text,text,text,text,integer,text)'::regprocedure);
  if position(v_ancla in d) = 0 or position('v_recientes integer; v_desc integer := 0;' in d) = 0
     or position('propina_centavos, descuento_centavos, total_centavos,' in d) = 0
     or position('p_propina_centavos, v_desc, v_comida + v_envio + p_propina_centavos - v_desc,' in d) = 0 then
    raise exception 'anclas de crear_pedido no encontradas';
  end if;
  d := replace(d, 'v_recientes integer; v_desc integer := 0;', 'v_recientes integer; v_servicio integer := 0; v_surge numeric(4,2) := 1; v_regla ops.service_fee_rules; v_desc integer := 0;');
  d := replace(d, v_ancla, $q$if not ops.flag_enabled('payments.cash', null, v_local.id) then
    raise exception 'Por ahora no estamos tomando pedidos en efectivo. Probá de nuevo más tarde.' using errcode = 'P0001';
  end if;
  if p_entrega = 'envio' and not ops.flag_enabled('delivery.home', null, v_local.id) then
    raise exception 'El envío a domicilio no está disponible por ahora. Podés retirar en el local.' using errcode = 'P0001';
  end if;
  if p_entrega = 'envio' and ops.flag_enabled('weather.rain_mode', null, v_local.id) then
    select coalesce(max(multiplier), 1) into v_surge from ops.weather_surge_rules where zone_id is null;
    v_envio := round(v_envio * v_surge)::integer;
  end if;
  select * into v_regla from ops.service_fee_rules where zone_id is null and is_active order by id limit 1;
  if found then
    v_servicio := least(greatest(round(v_comida * v_regla.pct / 100.0)::integer, round(v_regla.min_fee * 100)::integer), coalesce(round(v_regla.max_fee * 100)::integer, 2147483647));
  end if;
  if nullif(trim(coalesce(p_cupon, '')), '') is not null then$q$);
  d := replace(d, 'propina_centavos, descuento_centavos, total_centavos,', 'propina_centavos, descuento_centavos, service_fee, surge_multiplier, total_centavos,');
  d := replace(d, 'p_propina_centavos, v_desc, v_comida + v_envio + p_propina_centavos - v_desc,', 'p_propina_centavos, v_desc, v_servicio / 100.0, v_surge, v_comida + v_envio + p_propina_centavos - v_desc + v_servicio,');
  execute d;
end $$;

-- ---------------------------------------------------------------- interruptores
create or replace function public.ops_flags_lista() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.puede_admin('flags.manage') then raise exception 'Sin permiso' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('clave', f.key, 'descripcion', f.description, 'activo', f.enabled, 'corte', f.is_kill_switch, 'actualizado', f.updated_at,
      'excepciones', coalesce((select jsonb_agg(jsonb_build_object('comercio', o.scope_id, 'nombre', l.nombre, 'activo', o.enabled) order by l.nombre)
        from ops.feature_flag_overrides o left join public.locales l on l.id = o.scope_id where o.flag_key = f.key and o.scope = 'merchant'), '[]'::jsonb)) order by f.key) from ops.feature_flags f), '[]'::jsonb);
end $$;

create or replace function public.ops_flag_set(p_clave text, p_activo boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.puede_admin('flags.manage') then raise exception 'Sin permiso para cambiar interruptores' using errcode = '42501'; end if;
  update ops.feature_flags set enabled = p_activo, updated_by = (select auth.uid()), updated_at = now() where key = p_clave;
  if not found then raise exception 'Ese interruptor no existe' using errcode = 'P0002'; end if;
  insert into public.auditoria_admin (autor_id, autor_rol, accion, detalle) values ((select auth.uid()), 'operador', 'flag_set', jsonb_build_object('clave', p_clave, 'activo', p_activo));
end $$;

-- Excepción por comercio. p_activo null la quita y el comercio vuelve a seguir el valor general.
create or replace function public.ops_flag_excepcion(p_clave text, p_comercio text, p_activo boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.puede_admin('flags.manage') then raise exception 'Sin permiso para cambiar interruptores' using errcode = '42501'; end if;
  if not exists (select 1 from ops.feature_flags where key = p_clave) then raise exception 'Ese interruptor no existe' using errcode = 'P0002'; end if;
  if not exists (select 1 from public.locales where id = p_comercio) then raise exception 'Ese comercio no existe' using errcode = 'P0002'; end if;
  if p_activo is null then
    delete from ops.feature_flag_overrides where flag_key = p_clave and scope = 'merchant' and scope_id = p_comercio;
  else
    insert into ops.feature_flag_overrides (flag_key, scope, scope_id, enabled) values (p_clave, 'merchant', p_comercio, p_activo)
    on conflict (flag_key, scope, scope_id) do update set enabled = excluded.enabled;
  end if;
  insert into public.auditoria_admin (autor_id, autor_rol, accion, detalle) values ((select auth.uid()), 'operador', 'flag_excepcion', jsonb_build_object('clave', p_clave, 'comercio', p_comercio, 'activo', p_activo));
end $$;

-- ---------------------------------------------------------------- integraciones
create or replace function public.ops_webhooks_lista(p_estado text default null, p_proveedor text default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.puede_admin('webhooks.view') then raise exception 'Sin permiso' using errcode = '42501'; end if;
  return jsonb_build_object(
    'total', (select count(*) from ops.webhook_events),
    'filas', coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'direccion', w.direction, 'proveedor', w.provider, 'evento', w.event_type, 'endpoint', w.endpoint, 'metodo', w.http_method,
        'http', w.http_status, 'estado', w.status, 'intentos', w.attempts, 'error', w.error, 'firma_valida', w.signature_valid, 'pedido', w.order_id, 'payload', w.payload, 'respuesta', w.response_body, 'creado', w.created_at) order by w.created_at desc)
      from (select * from ops.webhook_events where (p_estado is null or status::text = p_estado) and (p_proveedor is null or provider = p_proveedor) order by created_at desc limit 100) w), '[]'::jsonb));
end $$;

revoke all on function public.ops_despacho_obtener(), public.ops_despacho_guardar(jsonb), public.ops_tarifas_obtener(), public.ops_servicio_guardar(numeric, numeric, numeric), public.ops_lluvia_guardar(numeric),
  public.config_pedido(text), public.ops_flags_lista(), public.ops_flag_set(text, boolean), public.ops_flag_excepcion(text, text, boolean), public.ops_webhooks_lista(text, text) from public, anon;
grant execute on function public.ops_despacho_obtener(), public.ops_despacho_guardar(jsonb), public.ops_tarifas_obtener(), public.ops_servicio_guardar(numeric, numeric, numeric), public.ops_lluvia_guardar(numeric),
  public.config_pedido(text), public.ops_flags_lista(), public.ops_flag_set(text, boolean), public.ops_flag_excepcion(text, text, boolean), public.ops_webhooks_lista(text, text) to authenticated;
