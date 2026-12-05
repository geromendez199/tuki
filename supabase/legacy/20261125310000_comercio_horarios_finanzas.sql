-- Portal de Comercio: horarios editables, pausa temporal de pedidos y Finanzas (solo lectura, desde el libro mayor).

-- ---------------------------------------------------------------- Horarios y pausa
alter table public.locales add column if not exists pausado_hasta timestamptz;

-- Horario semanal. Cada franja es del mismo día (desde < hasta); para cruzar la medianoche se cargan dos franjas.
create or replace function public.comercio_guardar_horario(p_local text, p_horario jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare f jsonb; v_ant jsonb; v_dias jsonb; d jsonb; v_desde time; v_hasta time; v_n int;
begin
  if not privado.puede_ver_local(p_local) then raise exception 'No tenés acceso a este local' using errcode = '42501'; end if;
  if p_horario is null or jsonb_typeof(p_horario) <> 'array' then raise exception 'El horario no es válido' using errcode = '22023'; end if;
  v_n := jsonb_array_length(p_horario);
  if v_n > 14 then raise exception 'Podés cargar hasta 14 franjas horarias' using errcode = '22023'; end if;
  for f in select * from jsonb_array_elements(p_horario) loop
    if jsonb_typeof(f -> 'dias') <> 'array' or jsonb_array_length(f -> 'dias') = 0 then raise exception 'Cada franja necesita al menos un día' using errcode = '22023'; end if;
    for d in select * from jsonb_array_elements(f -> 'dias') loop
      if jsonb_typeof(d) <> 'number' or (d #>> '{}')::numeric not between 0 and 6 or (d #>> '{}')::numeric <> trunc((d #>> '{}')::numeric) then raise exception 'Los días van de 0 (domingo) a 6 (sábado)' using errcode = '22023'; end if;
    end loop;
    if coalesce(f ->> 'desde', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' or coalesce(f ->> 'hasta', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then raise exception 'Las horas tienen que ser como 08:30' using errcode = '22023'; end if;
    v_desde := (f ->> 'desde')::time; v_hasta := (f ->> 'hasta')::time;
    if v_hasta <= v_desde then raise exception 'La hora de cierre tiene que ser posterior a la de apertura (para pasar la medianoche, cargá dos franjas)' using errcode = '22023'; end if;
  end loop;
  -- Se guarda normalizado: solo dias, desde, hasta.
  select horario into v_ant from public.locales where id = p_local for update;
  update public.locales set horario = (select coalesce(jsonb_agg(jsonb_build_object('dias', (select jsonb_agg(distinct (x)::int order by (x)::int) from jsonb_array_elements_text(e -> 'dias') x), 'desde', e ->> 'desde', 'hasta', e ->> 'hasta')), '[]'::jsonb) from jsonb_array_elements(p_horario) e)
  where id = p_local returning horario into v_dias;
  insert into ops.audit_logs (user_id, action, entity_type, entity_id, old_values, new_values)
  values ((select auth.uid()), 'update_hours', 'public.locales', p_local, jsonb_build_object('horario', v_ant), jsonb_build_object('horario', v_dias));
  return v_dias;
end $$;

-- Pausa temporal de pedidos: 30 min, 1 h, 2 h, hasta el cierre del día o reanudar. Nunca queda abierta para siempre.
create or replace function public.comercio_pausar(p_local text, p_modo text) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare v_hasta timestamptz; v_ant timestamptz;
begin
  if not privado.puede_ver_local(p_local) then raise exception 'No tenés acceso a este local' using errcode = '42501'; end if;
  v_hasta := case p_modo
    when '30' then now() + interval '30 minutes'
    when '60' then now() + interval '1 hour'
    when '120' then now() + interval '2 hours'
    when 'hoy' then ((now() at time zone 'America/Argentina/Buenos_Aires')::date + 1)::timestamp at time zone 'America/Argentina/Buenos_Aires'
    when 'reanudar' then null
    else null end;
  if p_modo not in ('30', '60', '120', 'hoy', 'reanudar') then raise exception 'Elegí cuánto tiempo pausar' using errcode = '22023'; end if;
  select pausado_hasta into v_ant from public.locales where id = p_local for update;
  update public.locales set pausado_hasta = v_hasta where id = p_local;
  insert into ops.audit_logs (user_id, action, entity_type, entity_id, old_values, new_values)
  values ((select auth.uid()), case when v_hasta is null then 'resume_orders' else 'pause_orders' end, 'public.locales', p_local, jsonb_build_object('pausado_hasta', v_ant), jsonb_build_object('pausado_hasta', v_hasta, 'modo', p_modo));
  return v_hasta;
end $$;

-- crear_pedido respeta la pausa.
do $$ declare d text;
begin
  d := pg_get_functiondef('public.crear_pedido(text,text,jsonb,text,text,text,text,integer,text)'::regprocedure);
  if position('if not public.local_abierto(v_local.horario, v_ahora) then' in d) = 0 then raise exception 'ancla de crear_pedido no encontrada'; end if;
  d := replace(d, 'if not public.local_abierto(v_local.horario, v_ahora) then', $q$if v_local.pausado_hasta is not null and v_local.pausado_hasta > v_ahora then
    raise exception '% pausó los pedidos por un rato. Probá de nuevo más tarde.', v_local.nombre using errcode = 'P0001';
  end if;
  if not public.local_abierto(v_local.horario, v_ahora) then$q$);
  execute d;
end $$;

-- ---------------------------------------------------------------- Finanzas (lectura)
-- Saldo: positivo = Tuki te debe; negativo = le debés a Tuki (por ejemplo, efectivo cobrado en retiros). Importes en centavos.
create or replace function public.comercio_finanzas(p_local text, p_desde date, p_hasta date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare z constant text := 'America/Argentina/Buenos_Aires'; d0 timestamptz; d1 timestamptz; v_kyb ops.merchant_kyb;
begin
  if not privado.puede_ver_local(p_local) then raise exception 'No tenés acceso a este local' using errcode = '42501'; end if;
  if p_desde is null or p_hasta is null or p_hasta < p_desde or p_hasta - p_desde > 365 then raise exception 'Revisá el rango de fechas' using errcode = '22023'; end if;
  d0 := p_desde::timestamp at time zone z; d1 := (p_hasta + 1)::timestamp at time zone z;
  select * into v_kyb from ops.merchant_kyb where local_id = p_local;
  return jsonb_build_object(
    'estado_alta', coalesce(v_kyb.status::text, 'sin_datos'),
    'comision_pct', v_kyb.commission_pct,
    'cuenta_cargada', exists (select 1 from ops.merchant_bank_accounts b where b.local_id = p_local),
    'saldo_centavos', (select coalesce(round(-sum(amount) * 100), 0)::bigint from ops.ledger_entries where party = 'merchant' and party_id = p_local and settlement_id is null),
    'periodo', (select jsonb_build_object(
        'pedidos', count(distinct order_id) filter (where entry_type = 'food_subtotal'),
        'ventas_centavos', coalesce(round(-sum(amount) filter (where entry_type = 'food_subtotal') * 100), 0)::bigint,
        'descuentos_centavos', coalesce(round(sum(amount) filter (where entry_type = 'discount_merchant') * 100), 0)::bigint,
        'comision_centavos', coalesce(round(sum(amount) filter (where entry_type = 'platform_commission_debit') * 100), 0)::bigint,
        'cobrado_en_local_centavos', coalesce(round(sum(amount) filter (where entry_type = 'customer_payment') * 100), 0)::bigint)
      from ops.ledger_entries where party = 'merchant' and party_id = p_local and created_at >= d0 and created_at < d1),
    'pedidos', coalesce((select jsonb_agg(x order by x.fecha desc) from (
        select e.order_id as pedido, max(e.created_at) as fecha,
          coalesce(round(-sum(amount) filter (where entry_type = 'food_subtotal') * 100), 0)::bigint as venta_centavos,
          coalesce(round(sum(amount) filter (where entry_type = 'discount_merchant') * 100), 0)::bigint as descuento_centavos,
          coalesce(round(sum(amount) filter (where entry_type = 'platform_commission_debit') * 100), 0)::bigint as comision_centavos,
          coalesce(round(sum(amount) filter (where entry_type = 'customer_payment') * 100), 0)::bigint as cobrado_en_local_centavos,
          bool_or(e.settlement_id is not null) as liquidado
        from ops.ledger_entries e where e.party = 'merchant' and e.party_id = p_local and e.order_id is not null and e.created_at >= d0 and e.created_at < d1
        group by e.order_id order by max(e.created_at) desc limit 200) x), '[]'::jsonb),
    'liquidaciones', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'desde', s.period_start, 'hasta', s.period_end, 'estado', s.status, 'monto_centavos', m.monto, 'referencia', s.bank_reference, 'pagada', s.paid_at) order by s.created_at desc)
      from ops.settlements s join lateral (select coalesce(round(-sum(amount) * 100), 0)::bigint as monto from ops.ledger_entries l where l.settlement_id = s.id and l.party = 'merchant' and l.party_id = p_local and l.entry_type <> 'settlement_payout') m on true
      where exists (select 1 from ops.ledger_entries l where l.settlement_id = s.id and l.party = 'merchant' and l.party_id = p_local)), '[]'::jsonb));
end $$;

revoke all on function public.comercio_guardar_horario(text, jsonb), public.comercio_pausar(text, text), public.comercio_finanzas(text, date, date) from public, anon;
grant execute on function public.comercio_guardar_horario(text, jsonb), public.comercio_pausar(text, text), public.comercio_finanzas(text, date, date) to authenticated;
