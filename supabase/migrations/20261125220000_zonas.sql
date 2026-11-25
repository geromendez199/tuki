-- Zonas de reparto por barrio: se pueden apagar barrios o zonas enteras y cobrar un recargo por zona. Sin polígonos:
-- las direcciones de los clientes son texto, así que la zona se decide por el barrio que eligen.
alter table ops.zones alter column polygon drop not null;

create or replace function public.ops_zonas_lista() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.puede_admin('zones.manage') then raise exception 'Sin permiso' using errcode = '42501'; end if;
  return jsonb_build_object(
    'zonas', coalesce((select jsonb_agg(jsonb_build_object('id', z.id, 'nombre', z.name, 'activa', z.is_active, 'recargo', z.surge_multiplier,
        'barrios', coalesce((select jsonb_agg(n.name order by n.name) from ops.neighborhoods n where n.zone_id = z.id), '[]'::jsonb),
        'pedidos', (select count(*) from public.pedidos p where p.zone_id = z.id and p.creado_en > now() - interval '7 days')) order by z.name) from ops.zones z), '[]'::jsonb),
    'barrios', coalesce((select jsonb_agg(jsonb_build_object('nombre', n.name, 'zona', n.zone_id, 'activo', n.is_active) order by n.name) from ops.neighborhoods n), '[]'::jsonb));
end $$;

create or replace function public.ops_zona_guardar(p_id uuid, p_nombre text, p_recargo numeric, p_activa boolean) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := p_id; v_nombre text := trim(coalesce(p_nombre, ''));
begin
  if not privado.puede_admin('zones.manage') then raise exception 'Sin permiso para administrar zonas' using errcode = '42501'; end if;
  if char_length(v_nombre) not between 2 and 60 then raise exception 'Escribí un nombre de entre 2 y 60 caracteres' using errcode = '22023'; end if;
  if p_recargo is null or p_recargo < 1 or p_recargo > 5 then raise exception 'El recargo debe estar entre 1 y 5 veces el envío' using errcode = '22023'; end if;
  begin
    if p_id is null then
      insert into ops.zones (name, polygon, is_active, surge_multiplier, updated_by) values (v_nombre, null, coalesce(p_activa, true), round(p_recargo, 2), (select auth.uid())) returning id into v_id;
    else
      update ops.zones set name = v_nombre, is_active = coalesce(p_activa, is_active), surge_multiplier = round(p_recargo, 2), updated_by = (select auth.uid()), updated_at = now() where id = p_id;
      if not found then raise exception 'No encontramos esa zona' using errcode = 'P0002'; end if;
    end if;
  exception when unique_violation then raise exception 'Ya hay una zona con ese nombre' using errcode = 'P0001';
  end;
  insert into public.auditoria_admin (autor_id, autor_rol, accion, detalle) values ((select auth.uid()), 'operador', 'zona_guardar', jsonb_build_object('zona', v_id, 'nombre', v_nombre, 'recargo', p_recargo, 'activa', p_activa));
  return v_id;
end $$;

-- Deja a la zona exactamente con estos barrios (los que tenía y no figuran quedan sin zona).
create or replace function public.ops_zona_barrios(p_zona uuid, p_barrios text[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.puede_admin('zones.manage') then raise exception 'Sin permiso para administrar zonas' using errcode = '42501'; end if;
  if not exists (select 1 from ops.zones where id = p_zona) then raise exception 'No encontramos esa zona' using errcode = 'P0002'; end if;
  if exists (select 1 from unnest(coalesce(p_barrios, '{}')) b where not exists (select 1 from ops.neighborhoods n where n.name = b)) then raise exception 'Hay un barrio que no existe' using errcode = 'P0002'; end if;
  update ops.neighborhoods set zone_id = null where zone_id = p_zona and not (name = any (coalesce(p_barrios, '{}')));
  update ops.neighborhoods set zone_id = p_zona where name = any (coalesce(p_barrios, '{}'));
  insert into public.auditoria_admin (autor_id, autor_rol, accion, detalle) values ((select auth.uid()), 'operador', 'zona_barrios', jsonb_build_object('zona', p_zona, 'barrios', coalesce(p_barrios, '{}')));
end $$;

create or replace function public.ops_barrio_activo(p_barrio text, p_activo boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.puede_admin('zones.manage') then raise exception 'Sin permiso para administrar zonas' using errcode = '42501'; end if;
  update ops.neighborhoods set is_active = p_activo where name = p_barrio;
  if not found then raise exception 'Ese barrio no existe' using errcode = 'P0002'; end if;
  insert into public.auditoria_admin (autor_id, autor_rol, accion, detalle) values ((select auth.uid()), 'operador', 'barrio_activo', jsonb_build_object('barrio', p_barrio, 'activo', p_activo));
end $$;

-- config_pedido pasa a recibir el barrio elegido: dice si hay envío ahí y el recargo de su zona.
drop function public.config_pedido(text);
create or replace function public.config_pedido(p_local text, p_barrio text default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n ops.neighborhoods; z ops.zones; v_ok boolean := true; v_rz numeric := 1;
begin
  if (select auth.uid()) is null then raise exception 'Necesitás una sesión' using errcode = '28000'; end if;
  if p_barrio is not null then
    select * into n from ops.neighborhoods where name = p_barrio;
    if found then
      select * into z from ops.zones where id = n.zone_id;
      v_ok := n.is_active and (z.id is null or z.is_active);
      v_rz := coalesce(z.surge_multiplier, 1);
    end if;
  end if;
  return jsonb_build_object(
    'envio_domicilio', ops.flag_enabled('delivery.home', null, p_local),
    'barrio_disponible', v_ok,
    'recargo_zona', v_rz,
    'efectivo', ops.flag_enabled('payments.cash', null, p_local),
    'cupones', ops.flag_enabled('coupons.enabled', null, p_local),
    'servicio', (select jsonb_build_object('pct', pct, 'minimo', min_fee, 'maximo', max_fee) from ops.service_fee_rules where zone_id is null and is_active order by id limit 1),
    'recargo_lluvia', case when ops.flag_enabled('weather.rain_mode', null, p_local) then coalesce((select multiplier from ops.weather_surge_rules where zone_id is null order by id limit 1), 1) else 1 end);
end $$;

-- crear_pedido: barrio o zona apagados no reciben envíos; el recargo de la zona se suma al de la lluvia (máximo 5×).
do $$ declare d text;
begin
  d := pg_get_functiondef('public.crear_pedido(text,text,jsonb,text,text,text,text,integer,text)'::regprocedure);
  if position('v_regla ops.service_fee_rules;' in d) = 0 or position('select * into v_regla from ops.service_fee_rules' in d) = 0
     or position('service_fee, surge_multiplier, total_centavos,' in d) = 0 or position('v_desc, v_servicio / 100.0, v_surge,' in d) = 0 then
    raise exception 'anclas de crear_pedido no encontradas';
  end if;
  d := replace(d, 'v_regla ops.service_fee_rules;', 'v_regla ops.service_fee_rules; v_zona uuid; v_zmult numeric(4,2) := 1;');
  d := replace(d, 'select * into v_regla from ops.service_fee_rules', $q$if p_entrega = 'envio' then
    select z.id, coalesce(z.surge_multiplier, 1) into v_zona, v_zmult
    from ops.neighborhoods n left join ops.zones z on z.id = n.zone_id
    where n.name = p_barrio and n.is_active and (z.id is null or z.is_active);
    if not found and exists (select 1 from ops.neighborhoods n where n.name = p_barrio) then
      raise exception 'Por ahora no hacemos envíos a %. Podés retirar en el local.', p_barrio using errcode = 'P0001';
    end if;
    if v_zmult > 1 then
      v_envio := round(v_envio * v_zmult)::integer;
      v_surge := least(5, v_surge * v_zmult);
    end if;
  end if;
  select * into v_regla from ops.service_fee_rules$q$);
  d := replace(d, 'service_fee, surge_multiplier, total_centavos,', 'service_fee, surge_multiplier, zone_id, total_centavos,');
  d := replace(d, 'v_desc, v_servicio / 100.0, v_surge,', 'v_desc, v_servicio / 100.0, v_surge, v_zona,');
  execute d;
end $$;

revoke all on function public.ops_zonas_lista(), public.ops_zona_guardar(uuid, text, numeric, boolean), public.ops_zona_barrios(uuid, text[]), public.ops_barrio_activo(text, boolean), public.config_pedido(text, text) from public, anon;
grant execute on function public.ops_zonas_lista(), public.ops_zona_guardar(uuid, text, numeric, boolean), public.ops_zona_barrios(uuid, text[]), public.ops_barrio_activo(text, boolean), public.config_pedido(text, text) to authenticated;
