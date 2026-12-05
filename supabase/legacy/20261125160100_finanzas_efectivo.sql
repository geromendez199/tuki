-- Finanzas con pago en efectivo. Modelo (a confirmar con el negocio; vive en una sola función, post_order_ledger):
--  · Envío: el repartidor cobra el total al cliente, se queda con el envío y la propina, y deposita el resto (comida + tarifa de servicio).
--    Tuki le paga al comercio la comida menos la comisión.
--  · Retiro: el comercio cobra en el mostrador y le debe a Tuki la comisión.
-- Cada pedido entregado genera un asiento de partida doble (suma exacta 0). Importes en NUMERIC(12,2).

create or replace function ops.post_order_ledger(p_order text) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  p public.pedidos; v_pct numeric(5,2); v_j uuid := gen_random_uuid();
  f numeric(12,2); d numeric(12,2); pr numeric(12,2); s numeric(12,2); t numeric(12,2); dp numeric(12,2); dm numeric(12,2); c numeric(12,2);
  v_party ops.ledger_party; v_party_id text;
begin
  select * into p from public.pedidos where id = p_order;
  if not found then raise exception 'Pedido inexistente' using errcode = 'P0002'; end if;
  if p.estado not in ('entregado', 'retirado') then raise exception 'Solo se contabilizan pedidos entregados o retirados' using errcode = 'P0001'; end if;
  if exists (select 1 from ops.ledger_entries where order_id = p_order and entry_type = 'customer_payment') then
    return (select journal_id from ops.ledger_entries where order_id = p_order and entry_type = 'customer_payment');
  end if;
  if p.entrega = 'envio' and p.repartidor_id is null then raise exception 'Un envío entregado necesita repartidor' using errcode = 'P0001'; end if;
  select commission_pct into v_pct from ops.merchant_kyb where local_id = p.local_id;
  v_pct := coalesce(v_pct, 0);
  f := p.comida_centavos / 100.0; d := p.envio_centavos / 100.0; pr := p.propina_centavos / 100.0; s := p.service_fee;
  select coalesce(sum(platform_part), 0), coalesce(sum(merchant_part), 0) into dp, dm from ops.promotion_redemptions where order_id = p_order;
  t := f + d + s + pr - dp - dm;
  if abs(t - p.total_centavos / 100.0) > 0.005 then raise exception 'El total del pedido no coincide con sus componentes' using errcode = '23514'; end if;
  c := round((f - dm) * v_pct / 100, 2);
  if p.entrega = 'envio' then v_party := 'rider'; v_party_id := p.repartidor_id::text; else v_party := 'merchant'; v_party_id := p.local_id; end if;
  insert into ops.ledger_entries (journal_id, order_id, entry_type, party, party_id, amount, memo) values (v_j, p_order, 'customer_payment', v_party, v_party_id, t, 'Efectivo cobrado al cliente');
  if f > 0  then insert into ops.ledger_entries (journal_id, order_id, entry_type, party, party_id, amount, memo) values (v_j, p_order, 'food_subtotal', 'merchant', p.local_id, -f, 'Comida'); end if;
  if d > 0  then insert into ops.ledger_entries (journal_id, order_id, entry_type, party, party_id, amount, memo) values (v_j, p_order, 'delivery_fee', 'rider', p.repartidor_id::text, -d, 'Envío'); end if;
  if pr > 0 then insert into ops.ledger_entries (journal_id, order_id, entry_type, party, party_id, amount, memo) values (v_j, p_order, 'tip', v_party, v_party_id, -pr, 'Propina'); end if;
  if s > 0  then insert into ops.ledger_entries (journal_id, order_id, entry_type, party, amount, memo) values (v_j, p_order, 'service_fee', 'platform', -s, 'Tarifa de servicio'); end if;
  if dp > 0 then insert into ops.ledger_entries (journal_id, order_id, entry_type, party, amount, memo) values (v_j, p_order, 'discount_platform', 'platform', dp, 'Descuento financiado por Tuki'); end if;
  if dm > 0 then insert into ops.ledger_entries (journal_id, order_id, entry_type, party, party_id, amount, memo) values (v_j, p_order, 'discount_merchant', 'merchant', p.local_id, dm, 'Descuento financiado por el comercio'); end if;
  if c > 0 then
    insert into ops.ledger_entries (journal_id, order_id, entry_type, party, party_id, amount, memo) values
      (v_j, p_order, 'platform_commission_debit', 'merchant', p.local_id, c, 'Comisión de Tuki'),
      (v_j, p_order, 'platform_commission_credit', 'platform', null, -c, 'Comisión de Tuki');
  end if;
  return v_j;
end $$;

-- Al entregarse un pedido: asiento contable y, si lo llevó un repartidor, el efectivo que debe depositar.
-- Si algo falla no se frena la entrega: queda en auditoría y en "pedidos sin asiento" para revisarlo.
create or replace function ops.tg_pedido_contabilidad() returns trigger language plpgsql security definer set search_path = '' as $$
declare v_cash numeric(12,2);
begin
  begin
    perform ops.post_order_ledger(new.id);
    if new.entrega = 'envio' and new.repartidor_id is not null then
      v_cash := (new.total_centavos - new.envio_centavos - new.propina_centavos) / 100.0;
      if v_cash > 0 and not exists (select 1 from ops.cash_movements where order_id = new.id and move_type = 'collection') then
        insert into ops.rider_profiles (rider_id, vehicle)
        select usuario_id, case vehiculo when 'bicicleta' then 'bicycle' when 'moto' then 'motorcycle' when 'auto' then 'car' else 'on_foot' end::ops.vehicle_type
        from public.repartidores where usuario_id = new.repartidor_id on conflict (rider_id) do nothing;
        insert into ops.cash_movements (rider_id, move_type, amount, order_id, note) values (new.repartidor_id, 'collection', v_cash, new.id, 'Efectivo a depositar');
      end if;
    end if;
  exception when others then
    insert into ops.audit_logs (user_id, action, entity_type, entity_id, new_values) values (null, 'ledger_post_failed', 'public.pedidos', new.id, jsonb_build_object('error', sqlerrm));
  end;
  return null;
end $$;
create trigger pedidos_contabilidad after update of estado on public.pedidos
  for each row when (new.estado in ('entregado', 'retirado') and old.estado is distinct from new.estado) execute function ops.tg_pedido_contabilidad();

-- Un repartidor con efectivo por encima de su tope no toma entregas hasta depositar.
create or replace function public.tomar_entrega(p_pedido_id text) returns public.pedidos
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_p public.pedidos; v_activas int; v_perfil ops.rider_profiles;
begin
  if not exists (select 1 from public.repartidores r where r.usuario_id = v_uid and r.estado = 'aprobado' and r.disponible) then
    raise exception 'Ponete disponible para tomar entregas' using errcode = '42501';
  end if;
  select * into v_perfil from ops.rider_profiles where rider_id = v_uid;
  if found and v_perfil.cash_blocked then
    raise exception 'Tenés % en efectivo para depositar. Entregalo a Atención y seguí.', public.formato_pesos((v_perfil.cash_in_hand * 100)::integer) using errcode = 'P0001';
  end if;
  select count(*) into v_activas from public.pedidos where repartidor_id = v_uid and estado in ('preparacion', 'listo_reparto', 'en_camino');
  if v_activas >= 3 then raise exception 'Ya tenés 3 entregas en curso' using errcode = 'P0001'; end if;
  update public.pedidos set repartidor_id = v_uid, tomado_en = now(), actualizado_en = now()
  where id = p_pedido_id and repartidor_id is null and entrega = 'envio' and estado in ('preparacion', 'listo_reparto')
  returning * into v_p;
  if not found then raise exception 'Otro repartidor ya tomó esta entrega o dejó de estar disponible' using errcode = 'P0001'; end if;
  insert into public.pedido_eventos (pedido_id, ocurrido_en, autor, texto) values (v_p.id, now(), 'Tuki', 'Un repartidor tomó la entrega');
  return v_p;
end; $$;

-- Resumen financiero de un período (fechas de Argentina).
create or replace function public.ops_finanzas_resumen(p_desde date, p_hasta date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  z constant text := 'America/Argentina/Buenos_Aires';
  d0 timestamptz; d1 timestamptz; v jsonb;
begin
  if not privado.puede_admin('finance.view') then raise exception 'Sin permiso' using errcode = '42501'; end if;
  if p_desde is null or p_hasta is null or p_hasta < p_desde or p_hasta - p_desde > 366 then raise exception 'Período inválido' using errcode = '22023'; end if;
  d0 := p_desde::timestamp at time zone z; d1 := (p_hasta + 1)::timestamp at time zone z;
  select jsonb_build_object(
    'desde', p_desde, 'hasta', p_hasta,
    'pedidos', (select count(distinct order_id) from ops.ledger_entries where entry_type = 'customer_payment' and created_at >= d0 and created_at < d1),
    'cobrado', (select coalesce(sum(amount), 0) from ops.ledger_entries where entry_type = 'customer_payment' and created_at >= d0 and created_at < d1),
    'comida', (select coalesce(-sum(amount), 0) from ops.ledger_entries where entry_type = 'food_subtotal' and created_at >= d0 and created_at < d1),
    'envios', (select coalesce(-sum(amount), 0) from ops.ledger_entries where entry_type = 'delivery_fee' and created_at >= d0 and created_at < d1),
    'propinas', (select coalesce(-sum(amount), 0) from ops.ledger_entries where entry_type = 'tip' and created_at >= d0 and created_at < d1),
    'servicio', (select coalesce(-sum(amount), 0) from ops.ledger_entries where entry_type = 'service_fee' and created_at >= d0 and created_at < d1),
    'comision', (select coalesce(-sum(amount), 0) from ops.ledger_entries where entry_type = 'platform_commission_credit' and created_at >= d0 and created_at < d1),
    'descuentos_tuki', (select coalesce(sum(amount), 0) from ops.ledger_entries where entry_type = 'discount_platform' and created_at >= d0 and created_at < d1),
    'cancelados', (select count(*) from ops.order_cancellations where cancelled_at >= d0 and cancelled_at < d1),
    'sin_asiento', (select count(*) from public.pedidos p where p.estado in ('entregado', 'retirado') and not exists (select 1 from ops.ledger_entries l where l.order_id = p.id and l.entry_type = 'customer_payment')),
    'efectivo_en_repartidores', (select coalesce(sum(cash_in_hand), 0) from ops.rider_profiles),
    'repartidores', coalesce((select jsonb_agg(jsonb_build_object('id', r.usuario_id, 'nombre', r.nombre, 'efectivo', rp.cash_in_hand, 'tope', rp.max_cash_limit, 'bloqueado', rp.cash_blocked) order by rp.cash_in_hand desc, r.nombre)
      from ops.rider_profiles rp join public.repartidores r on r.usuario_id = rp.rider_id), '[]'::jsonb),
    'comercios', coalesce((select jsonb_agg(jsonb_build_object('id', x.party_id, 'nombre', l.nombre, 'saldo', x.saldo, 'pedidos', x.pedidos) order by x.saldo desc)
      from (select party_id, -sum(amount) as saldo, count(distinct order_id) as pedidos from ops.ledger_entries where party = 'merchant' and settlement_id is null group by party_id having sum(amount) <> 0) x
      join public.locales l on l.id = x.party_id), '[]'::jsonb),
    'liquidaciones', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'desde', s.period_start, 'hasta', s.period_end, 'estado', s.status, 'total', s.total, 'referencia', s.bank_reference, 'creada', s.created_at,
        'comercios', (select count(distinct party_id) from ops.ledger_entries e where e.settlement_id = s.id and e.entry_type <> 'settlement_payout')) order by s.created_at desc)
      from (select * from ops.settlements order by created_at desc limit 20) s), '[]'::jsonb)
  ) into v;
  return v;
end $$;

-- Depósito de efectivo de un repartidor a Tuki.
create or replace function public.ops_registrar_deposito(p_repartidor uuid, p_monto numeric, p_nota text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_m numeric(12,2) := round(p_monto, 2); v_perfil ops.rider_profiles; v_j uuid := gen_random_uuid(); v_nota text := nullif(trim(coalesce(p_nota, '')), '');
begin
  if not privado.puede_admin('riders.cash.manage') then raise exception 'Sin permiso para registrar depósitos' using errcode = '42501'; end if;
  if v_m is null or v_m <= 0 then raise exception 'El monto debe ser mayor a cero' using errcode = '22023'; end if;
  select * into v_perfil from ops.rider_profiles where rider_id = p_repartidor for update;
  if not found then raise exception 'Ese repartidor no tiene efectivo registrado' using errcode = 'P0002'; end if;
  if v_m > v_perfil.cash_in_hand then raise exception 'El depósito supera el efectivo que tiene (%)', v_perfil.cash_in_hand using errcode = 'P0001'; end if;
  insert into ops.cash_movements (rider_id, move_type, amount, note, recorded_by) values (p_repartidor, 'deposit', -v_m, v_nota, (select auth.uid()));
  insert into ops.ledger_entries (journal_id, entry_type, party, party_id, amount, memo, created_by) values
    (v_j, 'cash_deposit', 'rider', p_repartidor::text, -v_m, coalesce(v_nota, 'Depósito de efectivo'), (select auth.uid())),
    (v_j, 'cash_deposit', 'platform', null, v_m, coalesce(v_nota, 'Depósito de efectivo'), (select auth.uid()));
end $$;

-- Ajuste manual a favor (+) o en contra (−) de un comercio o repartidor. Siempre con motivo.
create or replace function public.ops_ajuste_manual(p_parte text, p_parte_id text, p_monto numeric, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_m numeric(12,2) := round(p_monto, 2); v_j uuid := gen_random_uuid(); v_motivo text := trim(coalesce(p_motivo, ''));
begin
  if not privado.puede_admin('finance.adjust') then raise exception 'Sin permiso para ajustar saldos' using errcode = '42501'; end if;
  if p_parte not in ('merchant', 'rider') then raise exception 'Elegí comercio o repartidor' using errcode = '22023'; end if;
  if v_m is null or v_m = 0 or abs(v_m) > 10000000 then raise exception 'Monto inválido' using errcode = '22023'; end if;
  if char_length(v_motivo) < 3 or char_length(v_motivo) > 300 then raise exception 'Escribí el motivo del ajuste' using errcode = '22023'; end if;
  if p_parte = 'merchant' and not exists (select 1 from public.locales where id = p_parte_id) then raise exception 'Ese comercio no existe' using errcode = 'P0002'; end if;
  if p_parte = 'rider' and not exists (select 1 from public.repartidores where usuario_id::text = p_parte_id) then raise exception 'Ese repartidor no existe' using errcode = 'P0002'; end if;
  insert into ops.ledger_entries (journal_id, entry_type, party, party_id, amount, memo, created_by) values
    (v_j, 'adjustment', p_parte::ops.ledger_party, p_parte_id, -v_m, v_motivo, (select auth.uid())),
    (v_j, 'adjustment', 'platform', null, v_m, v_motivo, (select auth.uid()));
  insert into ops.audit_logs (user_id, action, entity_type, entity_id, new_values)
  values ((select auth.uid()), 'manual_adjustment', 'ops.ledger_entries', v_j::text, jsonb_build_object('parte', p_parte, 'parte_id', p_parte_id, 'monto', v_m, 'motivo', v_motivo));
end $$;

-- Lote de liquidación a comercios: reúne los saldos a favor (sin liquidar) generados en el período.
-- Los comercios con saldo en contra (por ejemplo, comisión de retiros) quedan abiertos para el próximo lote.
create or replace function public.ops_crear_liquidacion(p_desde date, p_hasta date) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  z constant text := 'America/Argentina/Buenos_Aires'; d0 timestamptz; d1 timestamptz; v_id uuid; v_total numeric(12,2); v_ids text[];
begin
  if not privado.puede_admin('finance.settle') then raise exception 'Sin permiso para liquidar' using errcode = '42501'; end if;
  if p_desde is null or p_hasta is null or p_hasta < p_desde then raise exception 'Período inválido' using errcode = '22023'; end if;
  d0 := p_desde::timestamp at time zone z; d1 := (p_hasta + 1)::timestamp at time zone z;
  if d1 > now() + interval '1 day' then raise exception 'El período no puede terminar en el futuro' using errcode = '22023'; end if;
  select array_agg(party_id), sum(neto) into v_ids, v_total from (
    select party_id, -sum(amount) as neto from ops.ledger_entries
    where party = 'merchant' and settlement_id is null and created_at >= d0 and created_at < d1 and party_id is not null
    group by party_id having -sum(amount) > 0) x;
  if v_ids is null then raise exception 'No hay saldos a pagar en ese período' using errcode = 'P0001'; end if;
  insert into ops.settlements (party, period_start, period_end, status, total, created_by) values ('merchant', p_desde, p_hasta, 'pending', v_total, (select auth.uid())) returning id into v_id;
  update ops.ledger_entries set settlement_id = v_id
  where party = 'merchant' and settlement_id is null and created_at >= d0 and created_at < d1 and party_id = any (v_ids);
  return v_id;
end $$;

-- Detalle de un lote: una fila por comercio. Los datos bancarios solo los ve quien puede editarlos.
create or replace function public.ops_liquidacion_detalle(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_banco boolean;
begin
  if not privado.puede_admin('finance.view') then raise exception 'Sin permiso' using errcode = '42501'; end if;
  v_banco := privado.puede_admin('merchants.edit_bank');
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', x.party_id, 'nombre', l.nombre, 'pedidos', x.pedidos, 'neto', x.neto,
      'razon_social', k.legal_name, 'cuit', k.cuit, 'cbu', case when v_banco then b.cbu end, 'alias', case when v_banco then b.alias end) order by l.nombre)
    from (select party_id, -sum(amount) as neto, count(distinct order_id) as pedidos from ops.ledger_entries
          where settlement_id = p_id and party = 'merchant' and entry_type <> 'settlement_payout' group by party_id) x
    join public.locales l on l.id = x.party_id
    left join ops.merchant_kyb k on k.local_id = x.party_id
    left join ops.merchant_bank_accounts b on b.local_id = x.party_id), '[]'::jsonb);
end $$;

-- pendiente → en proceso → pagada (con referencia). En proceso → fallida → en proceso otra vez. Al pagar se asienta la salida de dinero.
create or replace function public.ops_actualizar_liquidacion(p_id uuid, p_estado text, p_referencia text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare s ops.settlements; v_ref text := nullif(trim(coalesce(p_referencia, '')), ''); r record; v_j uuid;
begin
  if not privado.puede_admin('finance.settle') then raise exception 'Sin permiso para liquidar' using errcode = '42501'; end if;
  select * into s from ops.settlements where id = p_id for update;
  if not found then raise exception 'No encontramos ese lote' using errcode = 'P0002'; end if;
  if not ((s.status = 'pending' and p_estado = 'processing') or (s.status = 'processing' and p_estado in ('paid', 'failed')) or (s.status = 'failed' and p_estado = 'processing')) then
    raise exception 'No se puede pasar de % a %', s.status, p_estado using errcode = 'P0001';
  end if;
  if p_estado = 'paid' then
    if v_ref is null or char_length(v_ref) < 3 then raise exception 'Escribí la referencia de la transferencia' using errcode = '22023'; end if;
    for r in select party_id, -sum(amount) as neto from ops.ledger_entries where settlement_id = p_id and party = 'merchant' and entry_type <> 'settlement_payout' group by party_id loop
      v_j := gen_random_uuid();
      insert into ops.ledger_entries (journal_id, entry_type, party, party_id, amount, settlement_id, memo, created_by) values
        (v_j, 'settlement_payout', 'merchant', r.party_id, r.neto, p_id, 'Pago de liquidación', (select auth.uid())),
        (v_j, 'settlement_payout', 'platform', null, -r.neto, p_id, 'Pago de liquidación', (select auth.uid()));
    end loop;
    update ops.settlements set status = 'paid', paid_at = now(), bank_reference = v_ref where id = p_id;
  else
    update ops.settlements set status = p_estado::ops.settlement_status, bank_reference = coalesce(v_ref, bank_reference) where id = p_id;
  end if;
end $$;

-- Asientos del libro mayor, del más nuevo al más viejo; opcionalmente de un solo pedido.
create or replace function public.ops_libro_mayor(p_pedido text default null, p_limite integer default 100) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.puede_admin('finance.view') then raise exception 'Sin permiso' using errcode = '42501'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', e.id, 'asiento', e.journal_id, 'pedido', e.order_id, 'tipo', e.entry_type, 'parte', e.party, 'parte_id', e.party_id,
      'nombre', coalesce(l.nombre, r.nombre, case e.party when 'platform' then 'Tuki' end), 'monto', e.amount, 'detalle', e.memo, 'creado', e.created_at, 'lote', e.settlement_id) order by e.id desc)
    from (select * from ops.ledger_entries where p_pedido is null or order_id = p_pedido order by id desc limit least(greatest(p_limite, 1), 300)) e
    left join public.locales l on e.party = 'merchant' and l.id = e.party_id
    left join public.repartidores r on e.party = 'rider' and r.usuario_id::text = e.party_id), '[]'::jsonb);
end $$;

revoke all on function public.ops_finanzas_resumen(date, date), public.ops_registrar_deposito(uuid, numeric, text), public.ops_ajuste_manual(text, text, numeric, text),
  public.ops_crear_liquidacion(date, date), public.ops_liquidacion_detalle(uuid), public.ops_actualizar_liquidacion(uuid, text, text), public.ops_libro_mayor(text, integer) from public, anon;
grant execute on function public.ops_finanzas_resumen(date, date), public.ops_registrar_deposito(uuid, numeric, text), public.ops_ajuste_manual(text, text, numeric, text),
  public.ops_crear_liquidacion(date, date), public.ops_liquidacion_detalle(uuid), public.ops_actualizar_liquidacion(uuid, text, text), public.ops_libro_mayor(text, integer) to authenticated;
