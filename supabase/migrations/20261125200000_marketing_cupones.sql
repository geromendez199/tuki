-- Marketing: cupones con presupuesto y cofinanciación. El descuento lo calcula y lo valida el servidor al crear el pedido.
alter table public.pedidos add column if not exists descuento_centavos integer not null default 0 check (descuento_centavos >= 0);

-- Calcula el descuento de un cupón para un pedido, o explica por qué no aplica. No escribe nada.
create or replace function ops.cupon_calcular(p_codigo text, p_uid uuid, p_local text, p_comida integer, p_envio integer, p_entrega text)
returns table (promo_id uuid, nombre text, descuento integer, parte_tuki numeric, parte_comercio numeric)
language plpgsql stable security definer set search_path = '' as $$
declare pr ops.promotions; v_desc integer; v_tuki numeric(12,2); v_codigo text := upper(trim(coalesce(p_codigo, '')));
begin
  if not ops.flag_enabled('coupons.enabled') then raise exception 'Los cupones no están disponibles por ahora' using errcode = 'P0001'; end if;
  select * into pr from ops.promotions where code = v_codigo;
  if not found or pr.status <> 'active' or now() not between pr.valid_from and pr.valid_to then
    raise exception 'Ese cupón no existe o no está vigente' using errcode = 'P0001';
  end if;
  if exists (select 1 from ops.promotion_merchants m where m.promotion_id = pr.id) and not exists (select 1 from ops.promotion_merchants m where m.promotion_id = pr.id and m.local_id = p_local) then
    raise exception 'Este cupón no vale en este comercio' using errcode = 'P0001';
  end if;
  if p_comida < round(pr.min_order_amount * 100) then
    raise exception 'El cupón pide una compra mínima de %', public.formato_pesos(round(pr.min_order_amount * 100)::integer) using errcode = 'P0001';
  end if;
  if pr.new_users_only and exists (select 1 from public.pedidos x where x.cliente_id = p_uid and x.estado <> 'cancelado') then
    raise exception 'Este cupón es solo para tu primer pedido' using errcode = 'P0001';
  end if;
  if (select count(*) from ops.promotion_redemptions r where r.promotion_id = pr.id and r.user_id = p_uid) >= pr.per_user_limit then
    raise exception 'Ya usaste este cupón' using errcode = 'P0001';
  end if;
  if pr.kind = 'free_delivery' and (p_entrega <> 'envio' or p_envio <= 0) then raise exception 'Este cupón es para pedidos con envío' using errcode = 'P0001'; end if;
  v_desc := case pr.kind when 'percent' then round(p_comida * pr.value / 100.0)::integer
                         when 'fixed' then least(round(pr.value * 100)::integer, p_comida)
                         else p_envio end;
  v_desc := least(v_desc, p_comida + p_envio);
  if v_desc <= 0 then raise exception 'El cupón no aplica a este pedido' using errcode = 'P0001'; end if;
  if pr.budget_spent + v_desc / 100.0 > pr.max_budget_cap then raise exception 'Este cupón ya se agotó' using errcode = 'P0001'; end if;
  v_tuki := round(v_desc / 100.0 * pr.platform_share_pct / 100, 2);
  return query select pr.id, pr.name, v_desc, v_tuki, (v_desc / 100.0)::numeric(12,2) - v_tuki;
end $$;
revoke all on function ops.cupon_calcular(text, uuid, text, integer, integer, text) from public, anon, authenticated;

-- Vista previa para el cliente: cuánto descuenta el cupón con lo que tiene en el carrito.
create or replace function public.validar_cupon(p_codigo text, p_local_id text, p_lineas jsonb, p_entrega text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_local public.locales; v_comida integer := 0; v_envio integer; v_linea jsonb; v_item public.menu_items; v_cant integer; r record;
begin
  if v_uid is null then raise exception 'Necesitás una sesión' using errcode = '28000'; end if;
  if p_entrega is null or p_entrega not in ('envio', 'retiro') then raise exception 'Elegí envío o retiro' using errcode = '22023'; end if;
  select * into v_local from public.locales where id = p_local_id;
  if not found then raise exception 'Ese local no existe' using errcode = 'P0002'; end if;
  if p_lineas is null or jsonb_typeof(p_lineas) <> 'array' or jsonb_array_length(p_lineas) = 0 or jsonb_array_length(p_lineas) > 30 then raise exception 'El pedido está vacío' using errcode = '22023'; end if;
  for v_linea in select * from jsonb_array_elements(p_lineas) loop
    begin v_cant := (v_linea ->> 'cantidad')::integer; exception when others then raise exception 'Cantidad inválida' using errcode = '22023'; end;
    if v_cant is null or v_cant < 1 or v_cant > 20 then raise exception 'Cantidad inválida' using errcode = '22023'; end if;
    select * into v_item from public.menu_items where id = v_linea ->> 'item_id' and local_id = v_local.id;
    if not found then raise exception 'Hay un producto que no es de este local' using errcode = '22023'; end if;
    v_comida := v_comida + v_item.precio_centavos * v_cant;
  end loop;
  v_envio := case when p_entrega = 'retiro' then 0 else v_local.envio_centavos end;
  select * into r from ops.cupon_calcular(p_codigo, v_uid, v_local.id, v_comida, v_envio, p_entrega);
  return jsonb_build_object('codigo', upper(trim(p_codigo)), 'nombre', r.nombre, 'descuento_centavos', r.descuento);
end $$;
revoke all on function public.validar_cupon(text, text, jsonb, text) from public, anon;
grant execute on function public.validar_cupon(text, text, jsonb, text) to authenticated;

-- crear_pedido con cupón opcional: el servidor calcula el descuento, lo asienta y descuenta del presupuesto en la misma transacción.
do $$ declare d text;
begin
  d := pg_get_functiondef('public.crear_pedido(text,text,jsonb,text,text,text,text,integer)'::regprocedure);
  if position('p_propina_centavos integer DEFAULT 0)' in d) = 0 or position('v_recientes integer;' in d) = 0
     or position($q$v_num := nextval('public.pedidos_numero_seq');$q$ in d) = 0 or position('propina_centavos, total_centavos,' in d) = 0
     or position('p_propina_centavos, v_comida + v_envio + p_propina_centavos,' in d) = 0 or position('insert into public.pedido_lineas' in d) = 0 then
    raise exception 'anclas de crear_pedido no encontradas';
  end if;
  d := replace(d, 'p_propina_centavos integer DEFAULT 0)', 'p_propina_centavos integer DEFAULT 0, p_cupon text DEFAULT NULL::text)');
  d := replace(d, 'v_recientes integer;', 'v_recientes integer; v_desc integer := 0; v_promo_id uuid; v_d_tuki numeric(12,2); v_d_com numeric(12,2);');
  d := replace(d, $q$v_num := nextval('public.pedidos_numero_seq');$q$, $q$if nullif(trim(coalesce(p_cupon, '')), '') is not null then
    select c.promo_id, c.descuento, c.parte_tuki, c.parte_comercio into v_promo_id, v_desc, v_d_tuki, v_d_com
    from ops.cupon_calcular(p_cupon, v_uid, v_local.id, v_comida, v_envio, p_entrega) c;
  end if;
  v_num := nextval('public.pedidos_numero_seq');$q$);
  d := replace(d, 'propina_centavos, total_centavos,', 'propina_centavos, descuento_centavos, total_centavos,');
  d := replace(d, 'p_propina_centavos, v_comida + v_envio + p_propina_centavos,', 'p_propina_centavos, v_desc, v_comida + v_envio + p_propina_centavos - v_desc,');
  d := replace(d, 'insert into public.pedido_lineas', $q$if v_promo_id is not null then
    insert into ops.promotion_redemptions (promotion_id, order_id, user_id, discount, platform_part, merchant_part)
    values (v_promo_id, v_pedido.id, v_uid, v_desc / 100.0, v_d_tuki, v_d_com);
  end if;
  insert into public.pedido_lineas$q$);
  drop function public.crear_pedido(text, text, jsonb, text, text, text, text, integer);
  execute d;
end $$;
revoke all on function public.crear_pedido(text, text, jsonb, text, text, text, text, integer, text) from public, anon;
grant execute on function public.crear_pedido(text, text, jsonb, text, text, text, text, integer, text) to authenticated;

-- ---- Administración de promociones (permiso marketing.manage)
create or replace function public.ops_promos_lista() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.puede_admin('marketing.manage') then raise exception 'Sin permiso' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', p.id, 'codigo', p.code, 'nombre', p.name, 'tipo', p.kind, 'valor', p.value, 'minimo', p.min_order_amount, 'solo_nuevos', p.new_users_only, 'limite_usuario', p.per_user_limit,
      'desde', p.valid_from, 'hasta', p.valid_to, 'parte_tuki', p.platform_share_pct, 'tope', p.max_budget_cap, 'gastado', p.budget_spent, 'estado', p.status,
      'vigente', p.status = 'active' and now() between p.valid_from and p.valid_to,
      'usos', (select count(*) from ops.promotion_redemptions r where r.promotion_id = p.id),
      'comercios', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'nombre', l.nombre) order by l.nombre) from ops.promotion_merchants m join public.locales l on l.id = m.local_id where m.promotion_id = p.id), '[]'::jsonb))
    order by p.created_at desc) from ops.promotions p), '[]'::jsonb);
end $$;

create or replace function public.ops_promo_guardar(p_id uuid, p_datos jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  pr ops.promotions; v_id uuid := p_id;
  v_codigo text := upper(trim(coalesce(p_datos ->> 'codigo', ''))); v_nombre text := trim(coalesce(p_datos ->> 'nombre', ''));
  v_tipo text := p_datos ->> 'tipo'; v_valor numeric := coalesce((p_datos ->> 'valor')::numeric, 0); v_min numeric := coalesce((p_datos ->> 'minimo')::numeric, 0);
  v_nuevos boolean := coalesce((p_datos ->> 'solo_nuevos')::boolean, false); v_lim integer := coalesce((p_datos ->> 'limite_usuario')::integer, 1);
  v_desde timestamptz := (p_datos ->> 'desde')::timestamptz; v_hasta timestamptz := (p_datos ->> 'hasta')::timestamptz;
  v_tuki numeric := coalesce((p_datos ->> 'parte_tuki')::numeric, 100); v_tope numeric := (p_datos ->> 'tope')::numeric;
  v_coms text[] := coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(p_datos -> 'comercios', '[]'::jsonb)) x), '{}');
  v_completo boolean := true;
begin
  if not privado.puede_admin('marketing.manage') then raise exception 'Sin permiso para administrar promociones' using errcode = '42501'; end if;
  if char_length(v_nombre) not between 3 and 80 then raise exception 'Escribí un nombre de entre 3 y 80 caracteres' using errcode = '22023'; end if;
  if v_hasta is null or v_desde is null or v_hasta <= v_desde then raise exception 'La fecha de fin tiene que ser posterior a la de inicio' using errcode = '22023'; end if;
  if v_tope is null or v_tope <= 0 or v_tope > 100000000 then raise exception 'El presupuesto máximo debe ser mayor a cero' using errcode = '22023'; end if;
  if p_id is not null then
    select * into pr from ops.promotions where id = p_id for update;
    if not found then raise exception 'No encontramos esa promoción' using errcode = 'P0002'; end if;
    v_completo := pr.status in ('draft', 'paused') and not exists (select 1 from ops.promotion_redemptions r where r.promotion_id = p_id);
    if v_tope < pr.budget_spent then raise exception 'El presupuesto no puede ser menor a lo ya gastado' using errcode = '22023'; end if;
  end if;
  if v_completo then
    if v_codigo !~ '^[A-Z0-9_-]{3,24}$' then raise exception 'El código debe tener entre 3 y 24 letras mayúsculas, números, guion o guion bajo' using errcode = '22023'; end if;
    if v_tipo not in ('percent', 'fixed', 'free_delivery') then raise exception 'Elegí el tipo de cupón' using errcode = '22023'; end if;
    if v_tipo = 'percent' and (v_valor <= 0 or v_valor > 100) then raise exception 'El porcentaje debe estar entre 1 y 100' using errcode = '22023'; end if;
    if v_tipo = 'fixed' and v_valor <= 0 then raise exception 'El monto del descuento debe ser mayor a cero' using errcode = '22023'; end if;
    if v_tipo = 'free_delivery' then v_valor := 0; end if;
    if v_min < 0 or v_lim < 1 or v_tuki < 0 or v_tuki > 100 then raise exception 'Revisá la compra mínima, el límite por persona y el porcentaje que paga Tuki' using errcode = '22023'; end if;
    if exists (select 1 from unnest(v_coms) c where not exists (select 1 from public.locales l where l.id = c)) then raise exception 'Hay un comercio que no existe' using errcode = 'P0002'; end if;
  end if;
  begin
    if p_id is null then
      insert into ops.promotions (code, name, kind, value, min_order_amount, new_users_only, per_user_limit, valid_from, valid_to, platform_share_pct, merchant_share_pct, max_budget_cap, status, created_by)
      values (v_codigo, v_nombre, v_tipo::ops.promo_kind, v_valor, v_min, v_nuevos, v_lim, v_desde, v_hasta, v_tuki, 100 - v_tuki, v_tope, 'draft', (select auth.uid())) returning id into v_id;
    elsif v_completo then
      update ops.promotions set code = v_codigo, name = v_nombre, kind = v_tipo::ops.promo_kind, value = v_valor, min_order_amount = v_min, new_users_only = v_nuevos, per_user_limit = v_lim,
        valid_from = v_desde, valid_to = v_hasta, platform_share_pct = v_tuki, merchant_share_pct = 100 - v_tuki, max_budget_cap = v_tope where id = p_id;
    else
      update ops.promotions set name = v_nombre, valid_to = v_hasta, max_budget_cap = v_tope where id = p_id;
    end if;
  exception when unique_violation then raise exception 'Ya existe una promoción con ese código' using errcode = 'P0001';
  end;
  if p_id is null or v_completo then
    delete from ops.promotion_merchants where promotion_id = v_id;
    insert into ops.promotion_merchants (promotion_id, local_id) select v_id, c from unnest(v_coms) c;
  end if;
  insert into public.auditoria_admin (autor_id, autor_rol, accion, detalle) values ((select auth.uid()), 'operador', 'promo_guardar', jsonb_build_object('promo', v_id, 'codigo', v_codigo, 'nueva', p_id is null));
  return v_id;
end $$;

-- borrador → activa → pausada → activa. Una agotada se pausa para poder subirle el tope y volver a activarla.
create or replace function public.ops_promo_estado(p_id uuid, p_estado text) returns void
language plpgsql security definer set search_path = '' as $$
declare pr ops.promotions;
begin
  if not privado.puede_admin('marketing.manage') then raise exception 'Sin permiso para administrar promociones' using errcode = '42501'; end if;
  select * into pr from ops.promotions where id = p_id for update;
  if not found then raise exception 'No encontramos esa promoción' using errcode = 'P0002'; end if;
  if not ((pr.status in ('draft', 'paused') and p_estado = 'active') or (pr.status in ('active', 'exhausted') and p_estado = 'paused')) then
    raise exception 'No se puede pasar de % a %', pr.status, p_estado using errcode = 'P0001';
  end if;
  if p_estado = 'active' and (pr.valid_to <= now() or pr.budget_spent >= pr.max_budget_cap) then raise exception 'La promoción ya venció o agotó su presupuesto: ajustá la fecha o el tope' using errcode = 'P0001'; end if;
  update ops.promotions set status = p_estado::ops.promo_status where id = p_id;
  insert into public.auditoria_admin (autor_id, autor_rol, accion, detalle) values ((select auth.uid()), 'operador', 'promo_estado', jsonb_build_object('promo', p_id, 'estado', p_estado));
end $$;

revoke all on function public.ops_promos_lista(), public.ops_promo_guardar(uuid, jsonb), public.ops_promo_estado(uuid, text) from public, anon;
grant execute on function public.ops_promos_lista(), public.ops_promo_guardar(uuid, jsonb), public.ops_promo_estado(uuid, text) to authenticated;
