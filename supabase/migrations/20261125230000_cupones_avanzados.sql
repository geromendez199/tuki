-- Cupones por día y horario, y cupón de compensación personal desde Soporte.
alter table ops.promotions add column if not exists assigned_user uuid references auth.users(id) on delete set null;

do $$ declare d text;
begin
  -- 1) cupon_calcular: día de la semana, franja horaria (hora de Argentina) y cupones personales.
  d := pg_get_functiondef('ops.cupon_calcular(text,uuid,text,integer,integer,text)'::regprocedure);
  if position('if (select count(*) from ops.promotion_redemptions r where r.promotion_id = pr.id and r.user_id = p_uid) >= pr.per_user_limit then' in d) = 0
     or position($q$if not found or pr.status <> 'active' or now() not between pr.valid_from and pr.valid_to then$q$ in d) = 0 then raise exception 'anclas de cupon_calcular no encontradas'; end if;
  d := replace(d, $q$if not found or pr.status <> 'active' or now() not between pr.valid_from and pr.valid_to then$q$,
    $q$if not found or pr.status <> 'active' or now() not between pr.valid_from and pr.valid_to or (pr.assigned_user is not null and pr.assigned_user is distinct from p_uid) then$q$);
  d := replace(d, 'if (select count(*) from ops.promotion_redemptions r where r.promotion_id = pr.id and r.user_id = p_uid) >= pr.per_user_limit then', $q$if pr.days_of_week is not null and not (extract(dow from now() at time zone 'America/Argentina/Buenos_Aires')::smallint = any (pr.days_of_week)) then
    raise exception 'Este cupón no vale hoy' using errcode = 'P0001';
  end if;
  if pr.hour_from is not null and pr.hour_to is not null then
    if (pr.hour_from <= pr.hour_to and not ((now() at time zone 'America/Argentina/Buenos_Aires')::time between pr.hour_from and pr.hour_to))
       or (pr.hour_from > pr.hour_to and not ((now() at time zone 'America/Argentina/Buenos_Aires')::time >= pr.hour_from or (now() at time zone 'America/Argentina/Buenos_Aires')::time <= pr.hour_to)) then
      raise exception 'Este cupón vale de % a % hs', to_char(pr.hour_from, 'HH24:MI'), to_char(pr.hour_to, 'HH24:MI') using errcode = 'P0001';
    end if;
  end if;
  if (select count(*) from ops.promotion_redemptions r where r.promotion_id = pr.id and r.user_id = p_uid) >= pr.per_user_limit then$q$);
  execute d;

  -- 2) ops_promo_guardar: días y horarios.
  d := pg_get_functiondef('public.ops_promo_guardar(uuid,jsonb)'::regprocedure);
  if position('v_completo boolean := true;' in d) = 0 or position(E'begin\n    if p_id is null then' in d) = 0
     or position('merchant_share_pct, max_budget_cap, status, created_by)' in d) = 0 or position($q$100 - v_tuki, v_tope, 'draft', (select auth.uid())$q$ in d) = 0
     or position('merchant_share_pct = 100 - v_tuki, max_budget_cap = v_tope where id = p_id;' in d) = 0 then raise exception 'anclas de ops_promo_guardar no encontradas'; end if;
  d := replace(d, 'v_completo boolean := true;', 'v_completo boolean := true; v_dias smallint[]; v_hd time; v_hh time;');
  d := replace(d, E'begin\n    if p_id is null then', $q$v_dias := (select array_agg(x::smallint) from jsonb_array_elements_text(coalesce(nullif(p_datos -> 'dias', 'null'::jsonb), '[]'::jsonb)) x);
    if v_dias is not null and (cardinality(v_dias) = 0 or exists (select 1 from unnest(v_dias) u where u not between 0 and 6)) then
      if cardinality(v_dias) = 0 then v_dias := null; else raise exception 'Los días deben ser de 0 (domingo) a 6 (sábado)' using errcode = '22023'; end if;
    end if;
    v_hd := nullif(p_datos ->> 'hora_desde', '')::time; v_hh := nullif(p_datos ->> 'hora_hasta', '')::time;
    if (v_hd is null) <> (v_hh is null) then raise exception 'Completá la hora de inicio y la de fin, o dejá las dos vacías' using errcode = '22023'; end if;
    if p_id is null then$q$);
  d := replace(d, 'merchant_share_pct, max_budget_cap, status, created_by)', 'merchant_share_pct, max_budget_cap, days_of_week, hour_from, hour_to, status, created_by)');
  d := replace(d, $q$100 - v_tuki, v_tope, 'draft', (select auth.uid())$q$, $q$100 - v_tuki, v_tope, v_dias, v_hd, v_hh, 'draft', (select auth.uid())$q$);
  d := replace(d, 'merchant_share_pct = 100 - v_tuki, max_budget_cap = v_tope where id = p_id;', 'merchant_share_pct = 100 - v_tuki, max_budget_cap = v_tope, days_of_week = v_dias, hour_from = v_hd, hour_to = v_hh where id = p_id;');
  execute d;

  -- 3) ops_promos_lista: devuelve días y horarios y deja afuera los cupones personales de compensación.
  d := pg_get_functiondef('public.ops_promos_lista()'::regprocedure);
  if position($q$'estado', p.status,$q$ in d) = 0 or position('from ops.promotions p), ' in d) = 0 then raise exception 'anclas de ops_promos_lista no encontradas'; end if;
  d := replace(d, $q$'estado', p.status,$q$, $q$'estado', p.status, 'dias', p.days_of_week, 'hora_desde', to_char(p.hour_from, 'HH24:MI'), 'hora_hasta', to_char(p.hour_to, 'HH24:MI'),$q$);
  d := replace(d, 'from ops.promotions p), ', 'from ops.promotions p where p.assigned_user is null), ');
  execute d;
end $$;

-- Cupón de compensación personal: un monto fijo que paga Tuki, de un solo uso, para quien hizo el reclamo. El código le llega en el historial del reclamo.
create or replace function public.ops_caso_compensar(p_caso text, p_monto numeric, p_dias integer default 30) returns text
language plpgsql security definer set search_path = '' as $$
declare c public.casos; v_codigo text; v_m numeric(12,2) := round(p_monto, 2); v_hasta timestamptz; v_intento integer := 0;
begin
  if not privado.puede_admin('support.compensate') then raise exception 'Sin permiso para compensar' using errcode = '42501'; end if;
  if v_m is null or v_m <= 0 or v_m > 50000 then raise exception 'El monto debe estar entre $1 y $50.000' using errcode = '22023'; end if;
  if p_dias is null or p_dias not between 1 and 90 then raise exception 'La vigencia debe ser de 1 a 90 días' using errcode = '22023'; end if;
  select * into c from public.casos where id = p_caso for update;
  if not found then raise exception 'No encontramos ese reclamo' using errcode = 'P0002'; end if;
  if c.cliente_id is null then raise exception 'Este reclamo no tiene cliente' using errcode = 'P0001'; end if;
  v_hasta := now() + make_interval(days => p_dias);
  loop
    v_codigo := 'COMP-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
    begin
      insert into ops.promotions (code, name, kind, value, min_order_amount, per_user_limit, valid_from, valid_to, platform_share_pct, merchant_share_pct, max_budget_cap, status, assigned_user, created_by)
      values (v_codigo, 'Compensación ' || c.id, 'fixed', v_m, 0, 1, now(), v_hasta, 100, 0, v_m, 'active', c.cliente_id, (select auth.uid()));
      exit;
    exception when unique_violation then
      v_intento := v_intento + 1;
      if v_intento > 3 then raise exception 'No pudimos generar el código: probá de nuevo'; end if;
    end;
  end loop;
  insert into public.caso_eventos (caso_id, ocurrido_en, autor, texto)
  values (c.id, now(), 'Tuki', 'Te regalamos un cupón de ' || public.formato_pesos((v_m * 100)::integer) || ' para tu próximo pedido: ' || v_codigo || ' (vale hasta el ' || to_char(v_hasta at time zone 'America/Argentina/Buenos_Aires', 'DD/MM') || ').');
  insert into public.auditoria_admin (autor_id, autor_rol, accion, detalle) values ((select auth.uid()), 'operador', 'caso_compensar', jsonb_build_object('caso', c.id, 'monto', v_m, 'codigo', v_codigo));
  return v_codigo;
end $$;

revoke all on function public.ops_caso_compensar(text, numeric, integer) from public, anon;
grant execute on function public.ops_caso_compensar(text, numeric, integer) to authenticated;
