-- =====================================================================================================================
-- TUKI · BACKOFFICE v2 · FASE 1 · ESQUEMA DE BASE DE DATOS (PostgreSQL / Supabase)
-- PROPUESTA: no se aplica sola. Vive en supabase/proposals/. Para aplicarla hay que convertirla en migración
-- (supabase/migrations/) después de validarla. Validada contra el proyecto Tuki en una transacción revertida.
--
-- Decisiones clave
--  1. Todo el backoffice vive en el esquema `ops`, no expuesto a la API REST. Se accede por RPC (security definer),
--     igual que el resto de Tuki. RLS activado en TODAS las tablas; acceso solo con permiso (ops.has_permission).
--  2. Se EXTIENDE lo existente (public.pedidos, public.repartidores, public.locales, public.casos); no se duplica.
--  3. Dinero nuevo: NUMERIC(12,2). Lo existente (pedidos) está en centavos enteros: se convierte con /100.0 exacto.
--  4. Libro mayor de partida doble inmutable: cada asiento (journal) suma exactamente 0, verificado al commit.
--  5. Audit logs inmutables con cadena de hashes (cualquier alteración rompe la cadena).
--  6. Mapeo de estados actuales de pedido: confirmado = pendiente de aceptación; preparacion = en preparación;
--     listo_reparto / listo_retiro = listo; en_camino; entregado / retirado = finalizado.
-- =====================================================================================================================

create extension if not exists postgis    with schema extensions;
create extension if not exists btree_gist with schema extensions;
create schema if not exists ops;
revoke all on schema ops from public, anon;
grant usage on schema ops to authenticated;

-- ---------------------------------------------------------------------------------------------------- ENUMS
create type ops.staff_role        as enum ('super_admin','ops_manager','support_agent','finance_analyst','merchant_onboarding');
create type ops.kyb_status        as enum ('pending_review','approved','rejected','suspended');
create type ops.vehicle_type      as enum ('bicycle','motorcycle','car','on_foot');
create type ops.rider_presence    as enum ('offline','online_free','online_busy');
create type ops.document_type     as enum ('national_id','driver_license','vehicle_insurance','vehicle_registration','selfie');
create type ops.document_status   as enum ('pending','approved','rejected','expired');
create type ops.offer_response    as enum ('accepted','rejected','expired');
create type ops.cancel_fault      as enum ('merchant','rider','customer','platform');
create type ops.refund_kind       as enum ('full','partial');
create type ops.refund_method     as enum ('wallet','card','cash','promo_credit');
create type ops.refund_status     as enum ('requested','approved','paid','rejected');
create type ops.cash_move_type    as enum ('collection','deposit','adjustment');
create type ops.ledger_party      as enum ('customer','merchant','rider','platform');
create type ops.ledger_entry_type as enum ('customer_payment','food_subtotal','delivery_fee','platform_delivery_margin','service_fee','tip',
                                           'discount_platform','discount_merchant','platform_commission_debit','platform_commission_credit',
                                           'refund','adjustment','chargeback','settlement_payout');
create type ops.settlement_status as enum ('pending','processing','paid','failed');
create type ops.promo_kind        as enum ('percent','fixed','free_delivery');
create type ops.promo_status      as enum ('draft','active','paused','exhausted','expired');
create type ops.ad_kind           as enum ('home_banner','featured_merchant');
create type ops.ticket_status     as enum ('open','investigating','waiting_customer','resolved','closed');
create type ops.ticket_category   as enum ('not_delivered','missing_items','wrong_order','late','quality','payment','rider_behavior','other');
create type ops.fraud_status      as enum ('open','reviewed','dismissed','confirmed');
create type ops.webhook_direction as enum ('inbound','outbound');
create type ops.webhook_status    as enum ('received','processed','failed','retrying','dead');
create type ops.catalog_change    as enum ('price','availability','new_item','policy_violation');
create type ops.review_status     as enum ('pending','approved','rejected');
create type ops.billing_period    as enum ('monthly','yearly');
create type ops.subscription_state as enum ('active','past_due','cancelled','expired');
create type ops.weather_condition as enum ('rain_light','rain_heavy','storm');
create type ops.flag_scope        as enum ('global','zone','merchant');

-- ---------------------------------------------------------------------------------------------------- FUNCIONES PURAS
-- CUIT argentino: 11 dígitos con dígito verificador (módulo 11).
create or replace function ops.valid_cuit(p text) returns boolean language plpgsql immutable as $$
declare d int[]; w int[] := array[5,4,3,2,7,6,5,4,3,2]; s int := 0; r int;
begin
  if p is null or p !~ '^[0-9]{11}$' then return false; end if;
  d := regexp_split_to_array(p,'')::int[];
  for i in 1..10 loop s := s + d[i]*w[i]; end loop;
  r := 11 - (s % 11);
  if r = 11 then r := 0; end if;
  if r = 10 then return false; end if;
  return d[11] = r;
end $$;

-- ---------------------------------------------------------------------------------------------------- RBAC
create table ops.staff (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  full_name  text not null check (char_length(trim(full_name)) between 2 and 80),
  role       ops.staff_role not null,
  is_active  boolean not null default true,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create table ops.role_permissions (
  role       ops.staff_role not null,
  permission text not null check (permission ~ '^[a-z_]+\.[a-z_.]+$'),
  primary key (role, permission)
);

create or replace function ops.has_permission(p text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from ops.staff s
    where s.user_id = (select auth.uid()) and s.is_active
      and (s.role = 'super_admin' or exists (select 1 from ops.role_permissions rp where rp.role = s.role and rp.permission = p))
  );
$$;

-- ---------------------------------------------------------------------------------------------------- AUDITORÍA INMUTABLE
create table ops.audit_logs (
  id          bigint generated always as identity primary key,
  user_id     uuid,
  action      text not null,
  entity_type text not null,
  entity_id   text,
  old_values  jsonb,
  new_values  jsonb,
  created_at  timestamptz not null default now(),
  prev_hash   text,
  row_hash    text not null default ''
);
create index audit_logs_entity_idx on ops.audit_logs (entity_type, entity_id, created_at desc);
create index audit_logs_user_idx   on ops.audit_logs (user_id, created_at desc);

create or replace function ops.tg_audit_chain() returns trigger language plpgsql security definer set search_path = '' as $$
declare v_prev text;
begin
  perform pg_advisory_xact_lock(70011);
  select row_hash into v_prev from ops.audit_logs order by id desc limit 1;
  new.prev_hash := v_prev;
  new.row_hash  := encode(extensions.digest(concat_ws('|', coalesce(v_prev,''), new.id, coalesce(new.user_id::text,''), new.action, new.entity_type,
                          coalesce(new.entity_id,''), coalesce(new.old_values::text,''), coalesce(new.new_values::text,''), new.created_at), 'sha256'), 'hex');
  return new;
end $$;
create trigger audit_chain before insert on ops.audit_logs for each row execute function ops.tg_audit_chain();

create or replace function ops.tg_immutable() returns trigger language plpgsql as $$
begin raise exception 'ops.% es inmutable: no se permite % ', tg_table_name, tg_op using errcode = '42501'; end $$;
create trigger audit_no_update before update or delete on ops.audit_logs for each row execute function ops.tg_immutable();
create trigger audit_no_truncate before truncate on ops.audit_logs for each statement execute function ops.tg_immutable();

-- Disparador genérico: tg_argv[0] = nombre de la columna que identifica la entidad.
create or replace function ops.tg_audit() returns trigger language plpgsql security definer set search_path = '' as $$
declare v_old jsonb; v_new jsonb;
begin
  v_old := case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end;
  v_new := case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) end;
  insert into ops.audit_logs (user_id, action, entity_type, entity_id, old_values, new_values)
  values ((select auth.uid()), lower(tg_op), tg_table_schema || '.' || tg_table_name, coalesce(v_new, v_old) ->> tg_argv[0], v_old, v_new);
  return null;
end $$;

-- ---------------------------------------------------------------------------------------------------- ZONAS (GEOFENCING)
create table ops.zones (
  id                    uuid primary key default gen_random_uuid(),
  name                  text not null unique,
  polygon               extensions.geography(MultiPolygon,4326) not null,
  is_active             boolean not null default true,
  surge_multiplier      numeric(4,2) not null default 1.00 check (surge_multiplier between 1.00 and 5.00),
  max_delivery_radius_m integer not null default 5000 check (max_delivery_radius_m between 300 and 30000),
  base_delivery_fee     numeric(12,2) not null default 0 check (base_delivery_fee >= 0),
  updated_by            uuid references auth.users(id),
  updated_at            timestamptz not null default now()
);
create index zones_polygon_gix on ops.zones using gist (polygon);

create table ops.neighborhoods (            -- barrios oficiales de Rafaela asignados a una zona operativa
  name      text primary key,
  zone_id   uuid references ops.zones(id) on delete set null,
  is_active boolean not null default true
);
create index neighborhoods_zone_idx on ops.neighborhoods (zone_id);

create table ops.zone_surge_history (
  id         bigint generated always as identity primary key,
  zone_id    uuid not null references ops.zones(id) on delete cascade,
  multiplier numeric(4,2) not null check (multiplier between 1.00 and 5.00),
  reason     text not null check (reason in ('manual','weather','demand')),
  set_by     uuid references auth.users(id),
  set_at     timestamptz not null default now()
);
create index zone_surge_hist_idx on ops.zone_surge_history (zone_id, set_at desc);

create or replace function ops.zone_for_point(p_lng double precision, p_lat double precision) returns uuid
language sql stable set search_path = '' as $$
  select z.id from ops.zones z
  where z.is_active and extensions.st_covers(z.polygon, extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography)
  order by z.name limit 1;
$$;

-- ---------------------------------------------------------------------------------------------------- PEDIDOS: extensión del modelo actual
alter table public.pedidos
  add column if not exists zone_id            uuid references ops.zones(id) on delete set null,
  add column if not exists surge_multiplier   numeric(4,2) not null default 1.00 check (surge_multiplier between 1.00 and 5.00),
  add column if not exists service_fee        numeric(12,2) not null default 0 check (service_fee >= 0),
  add column if not exists customer_location  extensions.geography(Point,4326);
create index if not exists pedidos_zone_estado_idx on public.pedidos (zone_id, estado);
create index if not exists pedidos_customer_loc_gix on public.pedidos using gist (customer_location);

create table ops.order_status_log (          -- línea de tiempo exacta de estados (base de SLAs y War Room)
  id          bigint generated always as identity primary key,
  order_id    text not null references public.pedidos(id) on delete cascade,
  from_status text,
  to_status   text not null,
  changed_at  timestamptz not null default now(),
  actor_id    uuid
);
create index order_status_log_order_idx on ops.order_status_log (order_id, changed_at);
create index order_status_log_time_idx  on ops.order_status_log (to_status, changed_at desc);

create or replace function ops.tg_order_status_log() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    insert into ops.order_status_log (order_id, from_status, to_status, actor_id) values (new.id, null, new.estado, (select auth.uid()));
  elsif new.estado is distinct from old.estado then
    insert into ops.order_status_log (order_id, from_status, to_status, actor_id) values (new.id, old.estado, new.estado, (select auth.uid()));
  end if;
  return null;
end $$;
create trigger pedidos_status_log after insert or update of estado on public.pedidos for each row execute function ops.tg_order_status_log();

create table ops.order_cancellations (
  order_id     text primary key references public.pedidos(id) on delete cascade,
  reason_code  text not null check (reason_code in ('merchant_rejected','merchant_closed','no_rider','rider_unreachable','customer_request','payment_failed','fraud','platform_error','other')),
  fault        ops.cancel_fault not null,
  note         text check (char_length(note) <= 500),
  cancelled_by uuid references auth.users(id),
  cancelled_at timestamptz not null default now()
);
create index order_cancel_fault_idx on ops.order_cancellations (fault, cancelled_at desc);

create table ops.refunds (
  id           uuid primary key default gen_random_uuid(),
  order_id     text not null references public.pedidos(id),
  kind         ops.refund_kind not null,
  amount       numeric(12,2) not null check (amount > 0),
  method       ops.refund_method not null,
  status       ops.refund_status not null default 'requested',
  reason       text not null check (char_length(reason) between 3 and 500),
  requested_by uuid references auth.users(id),
  approved_by  uuid references auth.users(id),
  created_at   timestamptz not null default now(),
  paid_at      timestamptz,
  check (approved_by is null or approved_by is distinct from requested_by)   -- cuatro ojos
);
create index refunds_order_idx on ops.refunds (order_id);
create index refunds_status_idx on ops.refunds (status, created_at desc);

create table ops.order_ratings (
  order_id        text primary key references public.pedidos(id) on delete cascade,
  merchant_rating smallint check (merchant_rating between 1 and 5),
  rider_rating    smallint check (rider_rating between 1 and 5),
  comment         text check (char_length(comment) <= 500),
  created_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------------------------------------- COMERCIOS (KYB)
create table ops.merchant_kyb (
  local_id         text primary key references public.locales(id) on delete cascade,
  status           ops.kyb_status not null default 'pending_review',
  legal_name       text not null check (char_length(trim(legal_name)) between 2 and 120),
  cuit             text not null check (ops.valid_cuit(cuit)),
  commission_pct   numeric(5,2) not null default 15.00 check (commission_pct between 0 and 100),
  fiscal_doc_path  text,
  reviewed_by      uuid references auth.users(id),
  reviewed_at      timestamptz,
  rejection_reason text,
  suspended_reason text,
  created_at       timestamptz not null default now(),
  check (status <> 'rejected'  or rejection_reason is not null),
  check (status <> 'suspended' or suspended_reason is not null)
);
create index merchant_kyb_status_idx on ops.merchant_kyb (status);

create table ops.merchant_bank_accounts (   -- separado: solo quien tenga merchants.edit_bank lo ve o modifica
  local_id    text primary key references public.locales(id) on delete cascade,
  holder_name text not null,
  cbu         text check (cbu ~ '^[0-9]{22}$'),
  alias       text check (alias ~ '^[A-Za-z0-9.\-]{6,20}$'),
  verified_by uuid references auth.users(id),
  verified_at timestamptz,
  check (cbu is not null or alias is not null)
);

create table ops.merchant_ops_state (
  local_id               text primary key references public.locales(id) on delete cascade,
  forced_closed          boolean not null default false,
  forced_closed_reason   text,
  forced_closed_until    timestamptz,
  forced_by              uuid references auth.users(id),
  saturation             text not null default 'normal' check (saturation in ('normal','busy','saturated')),
  avg_prep_seconds_7d    integer check (avg_prep_seconds_7d >= 0),
  rejection_rate_7d      numeric(5,2) check (rejection_rate_7d between 0 and 100),
  updated_at             timestamptz not null default now(),
  check (not forced_closed or forced_closed_reason is not null)
);

create table ops.catalog_change_requests (
  id           uuid primary key default gen_random_uuid(),
  local_id     text not null references public.locales(id) on delete cascade,
  item_id      text,
  change_type  ops.catalog_change not null,
  old_values   jsonb,
  new_values   jsonb,
  status       ops.review_status not null default 'pending',
  requested_by uuid references auth.users(id),
  reviewed_by  uuid references auth.users(id),
  reviewed_at  timestamptz,
  note         text,
  created_at   timestamptz not null default now()
);
create index catalog_changes_status_idx on ops.catalog_change_requests (status, created_at desc);
create index catalog_changes_local_idx  on ops.catalog_change_requests (local_id);

-- ---------------------------------------------------------------------------------------------------- FLOTA
create table ops.rider_profiles (
  rider_id         uuid primary key references public.repartidores(usuario_id) on delete cascade,
  vehicle          ops.vehicle_type not null,
  plate            text,
  rating           numeric(3,2) check (rating between 1 and 5),
  max_cash_limit   numeric(12,2) not null default 30000.00 check (max_cash_limit >= 0),
  cash_in_hand     numeric(12,2) not null default 0 check (cash_in_hand >= 0),
  cash_blocked     boolean not null default false,
  cash_blocked_at  timestamptz,
  created_at       timestamptz not null default now()
);
create index rider_profiles_blocked_idx on ops.rider_profiles (cash_blocked) where cash_blocked;

create table ops.rider_documents (
  id          uuid primary key default gen_random_uuid(),
  rider_id    uuid not null references ops.rider_profiles(rider_id) on delete cascade,
  doc_type    ops.document_type not null,
  status      ops.document_status not null default 'pending',
  file_path   text not null,
  expires_at  date,
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  note        text,
  created_at  timestamptz not null default now(),
  unique (rider_id, doc_type, created_at)
);
create index rider_docs_status_idx on ops.rider_documents (status, expires_at);

create table ops.cash_movements (             -- billetera de efectivo del rider (cash-on-delivery)
  id          bigint generated always as identity primary key,
  rider_id    uuid not null references ops.rider_profiles(rider_id),
  move_type   ops.cash_move_type not null,
  amount      numeric(12,2) not null,         -- cobro > 0, depósito < 0, ajuste ± (distinto de 0)
  order_id    text references public.pedidos(id),
  note        text,
  recorded_by uuid references auth.users(id),
  created_at  timestamptz not null default now(),
  check (amount <> 0),
  check (move_type <> 'collection' or amount > 0),
  check (move_type <> 'deposit'    or amount < 0)
);
create index cash_moves_rider_idx on ops.cash_movements (rider_id, created_at desc);
create unique index cash_moves_collection_once on ops.cash_movements (order_id) where move_type = 'collection';

create or replace function ops.tg_cash_move() returns trigger language plpgsql security definer set search_path = '' as $$
declare v ops.rider_profiles;
begin
  update ops.rider_profiles set cash_in_hand = cash_in_hand + new.amount where rider_id = new.rider_id returning * into v;
  update ops.rider_profiles
     set cash_blocked    = (v.cash_in_hand >= v.max_cash_limit),
         cash_blocked_at = case when v.cash_in_hand >= v.max_cash_limit then coalesce(v.cash_blocked_at, now()) else null end
   where rider_id = new.rider_id;
  return null;
end $$;
create trigger cash_move_apply after insert on ops.cash_movements for each row execute function ops.tg_cash_move();
create trigger cash_move_no_change before update or delete on ops.cash_movements for each row execute function ops.tg_immutable();

create or replace function ops.rider_can_take_cash_orders(p_rider uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select not cash_blocked from ops.rider_profiles where rider_id = p_rider), false);
$$;

create table ops.rider_positions (            -- última posición viva (una fila por rider; se actualiza con upsert)
  rider_id    uuid primary key references ops.rider_profiles(rider_id) on delete cascade,
  presence    ops.rider_presence not null default 'offline',
  location    extensions.geography(Point,4326),
  heading     smallint check (heading between 0 and 359),
  speed_mps   numeric(5,2) check (speed_mps >= 0),
  accuracy_m  numeric(6,1),
  stopped_since timestamptz,
  updated_at  timestamptz not null default now()
);
create index rider_positions_gix on ops.rider_positions using gist (location);
create index rider_positions_presence_idx on ops.rider_positions (presence);

create table ops.rider_route_points (         -- ruta real por pedido. Retención sugerida: 90 días (limpieza programada)
  id          bigint generated always as identity primary key,
  order_id    text not null references public.pedidos(id) on delete cascade,
  rider_id    uuid not null references ops.rider_profiles(rider_id),
  location    extensions.geography(Point,4326) not null,
  recorded_at timestamptz not null default now()
);
create index rider_route_order_idx on ops.rider_route_points (order_id, recorded_at);

create table ops.expected_routes (
  order_id   text primary key references public.pedidos(id) on delete cascade,
  route      extensions.geography(LineString,4326) not null,
  distance_m integer not null check (distance_m >= 0),
  eta_s      integer not null check (eta_s >= 0),
  source     text not null default 'estimated' check (source in ('estimated','provider')),
  created_at timestamptz not null default now()
);

create table ops.delivery_offers (
  id           bigint generated always as identity primary key,
  order_id     text not null references public.pedidos(id) on delete cascade,
  rider_id     uuid not null references ops.rider_profiles(rider_id),
  offered_at   timestamptz not null default now(),
  responded_at timestamptz,
  response     ops.offer_response,
  radius_m     integer,
  check ((response is null) = (responded_at is null))
);
create index delivery_offers_rider_idx on ops.delivery_offers (rider_id, offered_at desc);
create index delivery_offers_order_idx on ops.delivery_offers (order_id);

-- ---------------------------------------------------------------------------------------------------- FINANZAS: libro mayor de partida doble
-- Convención: amount > 0 = débito, amount < 0 = crédito. Todo journal suma EXACTAMENTE 0 (verificado al commit).
-- A pagar a una parte = -SUM(amount) de sus asientos sin liquidar.
create table ops.settlements (
  id           uuid primary key default gen_random_uuid(),
  party        ops.ledger_party not null check (party in ('merchant','rider')),
  period_start date not null,
  period_end   date not null,
  status       ops.settlement_status not null default 'pending',
  total        numeric(12,2) not null default 0,
  bank_reference text,
  created_by   uuid references auth.users(id),
  created_at   timestamptz not null default now(),
  exported_at  timestamptz,
  paid_at      timestamptz,
  check (period_end >= period_start),
  check (status <> 'paid' or paid_at is not null)
);
create index settlements_status_idx on ops.settlements (party, status, period_end desc);

create table ops.ledger_entries (
  id            bigint generated always as identity primary key,
  journal_id    uuid not null,
  order_id      text references public.pedidos(id),
  entry_type    ops.ledger_entry_type not null,
  party         ops.ledger_party not null,
  party_id      text,                                       -- local_id o rider uuid (texto); null para plataforma / cliente anónimo
  amount        numeric(12,2) not null check (amount <> 0),
  currency      char(3) not null default 'ARS' check (currency = 'ARS'),
  settlement_id uuid references ops.settlements(id),
  memo          text,
  created_by    uuid references auth.users(id),
  created_at    timestamptz not null default now()
);
create index ledger_journal_idx   on ops.ledger_entries (journal_id);
create index ledger_order_idx     on ops.ledger_entries (order_id);
create index ledger_party_open_idx on ops.ledger_entries (party, party_id) where settlement_id is null;
create unique index ledger_one_payment_per_order on ops.ledger_entries (order_id) where entry_type = 'customer_payment';

create or replace function ops.tg_ledger_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then raise exception 'El libro mayor es inmutable' using errcode = '42501'; end if;
  -- única modificación permitida: asignar una vez el lote de liquidación
  if old.settlement_id is null and new.settlement_id is not null
     and (to_jsonb(new) - 'settlement_id') = (to_jsonb(old) - 'settlement_id') then
    return new;
  end if;
  raise exception 'El libro mayor es inmutable: registrá un asiento de ajuste' using errcode = '42501';
end $$;
create trigger ledger_immutable before update or delete on ops.ledger_entries for each row execute function ops.tg_ledger_guard();
create trigger ledger_no_truncate before truncate on ops.ledger_entries for each statement execute function ops.tg_immutable();

create or replace function ops.tg_ledger_balanced() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select coalesce(sum(amount),0) from ops.ledger_entries where journal_id = new.journal_id) <> 0 then
    raise exception 'Asiento descuadrado (journal %)', new.journal_id using errcode = '23514';
  end if;
  return null;
end $$;
create constraint trigger ledger_balanced after insert on ops.ledger_entries deferrable initially deferred for each row execute function ops.tg_ledger_balanced();

create table ops.settlement_adjustments (     -- débitos/créditos manuales a la próxima liquidación
  id            uuid primary key default gen_random_uuid(),
  party         ops.ledger_party not null check (party in ('merchant','rider')),
  party_id      text not null,
  amount        numeric(12,2) not null check (amount <> 0),   -- crédito a favor de la parte > 0; débito < 0
  reason        text not null check (char_length(reason) between 3 and 500),
  created_by    uuid references auth.users(id),
  settlement_id uuid references ops.settlements(id),
  created_at    timestamptz not null default now()
);
create index settlement_adj_open_idx on ops.settlement_adjustments (party, party_id) where settlement_id is null;

create table ops.chargebacks (
  id          uuid primary key default gen_random_uuid(),
  order_id    text not null references public.pedidos(id),
  amount      numeric(12,2) not null check (amount > 0),
  provider    text not null,
  provider_ref text,
  status      text not null default 'open' check (status in ('open','won','lost')),
  created_at  timestamptz not null default now()
);

-- Asiento completo de un pedido (idempotente: un solo customer_payment por pedido).
create or replace function ops.post_order_ledger(p_order text) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  p public.pedidos; v_pct numeric(5,2); v_j uuid := gen_random_uuid();
  f numeric(12,2); d numeric(12,2); pr numeric(12,2); s numeric(12,2); t numeric(12,2);
  dp numeric(12,2); dm numeric(12,2); c numeric(12,2); r_share numeric(12,2);
begin
  select * into p from public.pedidos where id = p_order;
  if not found then raise exception 'Pedido inexistente' using errcode = 'P0002'; end if;
  if exists (select 1 from ops.ledger_entries where order_id = p_order and entry_type = 'customer_payment') then
    return (select journal_id from ops.ledger_entries where order_id = p_order and entry_type = 'customer_payment');
  end if;
  select commission_pct into v_pct from ops.merchant_kyb where local_id = p.local_id;
  v_pct := coalesce(v_pct, 0);
  f := p.comida_centavos / 100.0; d := p.envio_centavos / 100.0; pr := p.propina_centavos / 100.0; s := p.service_fee;
  select coalesce(sum(platform_part),0), coalesce(sum(merchant_part),0) into dp, dm from ops.promotion_redemptions where order_id = p_order;
  t := f + d + s + pr - dp - dm;
  if abs(t - p.total_centavos / 100.0) > 0.005 then raise exception 'El total del pedido no coincide con sus componentes' using errcode = '23514'; end if;
  c := round((f - dm) * v_pct / 100, 2);
  r_share := d;                                               -- 100 % del envío al rider; margen de envío = 0 (configurable en Fase 3)
  insert into ops.ledger_entries (journal_id, order_id, entry_type, party, party_id, amount, memo) values
    (v_j, p_order, 'customer_payment',            'customer', p.cliente_id::text,  t, 'Pago del cliente'),
    (v_j, p_order, 'food_subtotal',               'merchant', p.local_id,         -f, 'Subtotal comida'),
    (v_j, p_order, 'delivery_fee',                'rider',    p.repartidor_id::text, -r_share, 'Costo de envío');
  if s  > 0 then insert into ops.ledger_entries (journal_id, order_id, entry_type, party, amount, memo) values (v_j, p_order, 'service_fee', 'platform', -s, 'Tarifa de servicio'); end if;
  if pr > 0 then insert into ops.ledger_entries (journal_id, order_id, entry_type, party, party_id, amount, memo) values (v_j, p_order, 'tip', 'rider', p.repartidor_id::text, -pr, 'Propina'); end if;
  if dp > 0 then insert into ops.ledger_entries (journal_id, order_id, entry_type, party, amount, memo) values (v_j, p_order, 'discount_platform', 'platform', dp, 'Descuento financiado por Tuki'); end if;
  if dm > 0 then insert into ops.ledger_entries (journal_id, order_id, entry_type, party, party_id, amount, memo) values (v_j, p_order, 'discount_merchant', 'merchant', p.local_id, dm, 'Descuento financiado por el comercio'); end if;
  if c  > 0 then insert into ops.ledger_entries (journal_id, order_id, entry_type, party, party_id, amount, memo) values
    (v_j, p_order, 'platform_commission_debit', 'merchant', p.local_id, c, 'Comisión de plataforma'),
    (v_j, p_order, 'platform_commission_credit', 'platform', null, -c, 'Comisión de plataforma'); end if;
  return v_j;
end $$;

create or replace view ops.v_party_balance with (security_invoker = true) as
  select party, party_id, -sum(amount) as payable, count(*) as entries
  from ops.ledger_entries where settlement_id is null and party in ('merchant','rider') group by party, party_id;

-- ---------------------------------------------------------------------------------------------------- MARKETING
create table ops.promotions (
  id                 uuid primary key default gen_random_uuid(),
  code               text unique check (code ~ '^[A-Z0-9_-]{3,24}$'),
  name               text not null,
  kind               ops.promo_kind not null,
  value              numeric(12,2) not null default 0 check (value >= 0),
  min_order_amount   numeric(12,2) not null default 0 check (min_order_amount >= 0),
  new_users_only     boolean not null default false,
  per_user_limit     integer not null default 1 check (per_user_limit >= 1),
  days_of_week       smallint[] check (days_of_week <@ array[0,1,2,3,4,5,6]::smallint[]),
  hour_from          time,
  hour_to            time,
  valid_from         timestamptz not null,
  valid_to           timestamptz not null,
  platform_share_pct numeric(5,2) not null check (platform_share_pct between 0 and 100),
  merchant_share_pct numeric(5,2) not null check (merchant_share_pct between 0 and 100),
  max_budget_cap     numeric(12,2) not null check (max_budget_cap > 0),
  budget_spent       numeric(12,2) not null default 0 check (budget_spent >= 0),
  status             ops.promo_status not null default 'draft',
  created_by         uuid references auth.users(id),
  created_at         timestamptz not null default now(),
  check (platform_share_pct + merchant_share_pct = 100),
  check (valid_to > valid_from),
  check (kind <> 'percent' or value <= 100),
  check (kind = 'free_delivery' or value > 0)
);
create index promotions_status_idx on ops.promotions (status, valid_from, valid_to);
create table ops.promotion_merchants (
  promotion_id uuid not null references ops.promotions(id) on delete cascade,
  local_id     text not null references public.locales(id) on delete cascade,
  primary key (promotion_id, local_id)
);
create table ops.promotion_redemptions (
  id            bigint generated always as identity primary key,
  promotion_id  uuid not null references ops.promotions(id),
  order_id      text not null references public.pedidos(id),
  user_id       uuid,
  discount      numeric(12,2) not null check (discount > 0),
  platform_part numeric(12,2) not null check (platform_part >= 0),
  merchant_part numeric(12,2) not null check (merchant_part >= 0),
  created_at    timestamptz not null default now(),
  unique (promotion_id, order_id),
  check (platform_part + merchant_part = discount)
);
create index promo_redemptions_user_idx on ops.promotion_redemptions (promotion_id, user_id);
create index promo_redemptions_order_idx on ops.promotion_redemptions (order_id);

-- Apaga la promoción automáticamente al alcanzar el tope de presupuesto (bloqueo de fila: sin carreras).
create or replace function ops.tg_promo_budget() returns trigger language plpgsql security definer set search_path = '' as $$
declare pr ops.promotions;
begin
  select * into pr from ops.promotions where id = new.promotion_id for update;
  if pr.status <> 'active' or now() not between pr.valid_from and pr.valid_to then
    raise exception 'La promoción no está vigente' using errcode = '23514';
  end if;
  if pr.budget_spent + new.discount > pr.max_budget_cap then
    update ops.promotions set status = 'exhausted' where id = pr.id;
    raise exception 'Presupuesto de la promoción agotado' using errcode = '23514';
  end if;
  update ops.promotions set budget_spent = budget_spent + new.discount,
         status = case when budget_spent + new.discount >= max_budget_cap then 'exhausted' else status end
   where id = pr.id;
  return new;
end $$;
create trigger promo_budget before insert on ops.promotion_redemptions for each row execute function ops.tg_promo_budget();

create table ops.ad_placements (
  id         uuid primary key default gen_random_uuid(),
  kind       ops.ad_kind not null,
  local_id   text references public.locales(id) on delete cascade,
  zone_id    uuid references ops.zones(id) on delete set null,
  image_path text,
  title      text not null,
  priority   smallint not null default 0 check (priority between 0 and 100),
  starts_at  timestamptz not null,
  ends_at    timestamptz not null,
  is_active  boolean not null default true,
  impressions bigint not null default 0,
  clicks      bigint not null default 0,
  created_by uuid references auth.users(id),
  check (ends_at > starts_at),
  check (kind <> 'featured_merchant' or local_id is not null),
  check (kind <> 'home_banner' or image_path is not null)
);
create index ad_placements_active_idx on ops.ad_placements (is_active, zone_id, starts_at, ends_at);

-- ---------------------------------------------------------------------------------------------------- SOPORTE Y FRAUDE
create table ops.support_tickets (
  id          uuid primary key default gen_random_uuid(),
  order_id    text references public.pedidos(id),
  caso_id     text references public.casos(id),               -- reclamo existente de Tuki (se conserva)
  customer_id uuid,
  category    ops.ticket_category not null,
  status      ops.ticket_status not null default 'open',
  priority    smallint not null default 2 check (priority between 1 and 4),
  assigned_to uuid references auth.users(id),
  sla_due_at  timestamptz,
  resolution  jsonb,                                           -- {tipo: 'cupon'|'reembolso_billetera'|'reembolso_tarjeta', monto, ...}
  created_at  timestamptz not null default now(),
  resolved_at timestamptz
);
create index tickets_status_idx   on ops.support_tickets (status, priority, sla_due_at);
create index tickets_customer_idx on ops.support_tickets (customer_id, created_at desc);
create index tickets_order_idx    on ops.support_tickets (order_id);
create table ops.ticket_events (
  id         bigint generated always as identity primary key,
  ticket_id  uuid not null references ops.support_tickets(id) on delete cascade,
  actor_id   uuid,
  kind       text not null check (kind in ('note','status','assignment','resolution','message')),
  body       text,
  created_at timestamptz not null default now()
);
create index ticket_events_idx on ops.ticket_events (ticket_id, created_at);

create table ops.fraud_rules (
  code        text primary key,
  description text not null,
  params      jsonb not null default '{}',
  severity    smallint not null default 2 check (severity between 1 and 4),
  is_active   boolean not null default true
);
create table ops.fraud_flags (
  id           uuid primary key default gen_random_uuid(),
  rule_code    text not null references ops.fraud_rules(code),
  subject_type text not null check (subject_type in ('user','device','address','rider','merchant')),
  subject_id   text not null,
  evidence     jsonb not null default '{}',
  status       ops.fraud_status not null default 'open',
  reviewed_by  uuid references auth.users(id),
  reviewed_at  timestamptz,
  created_at   timestamptz not null default now()
);
create index fraud_flags_status_idx on ops.fraud_flags (status, created_at desc);
create unique index fraud_flags_open_once on ops.fraud_flags (rule_code, subject_type, subject_id) where status = 'open';
create table ops.user_devices (
  user_id      uuid not null references auth.users(id) on delete cascade,
  fingerprint  text not null,
  address_hash text,
  first_seen   timestamptz not null default now(),
  last_seen    timestamptz not null default now(),
  primary key (user_id, fingerprint)
);
create index user_devices_fp_idx on ops.user_devices (fingerprint);
create index user_devices_addr_idx on ops.user_devices (address_hash) where address_hash is not null;

create or replace view ops.v_multi_account_devices with (security_invoker = true) as
  select fingerprint, count(distinct user_id) as accounts, array_agg(distinct user_id) as user_ids
  from ops.user_devices group by fingerprint having count(distinct user_id) >= 3;
create or replace view ops.v_not_delivered_rate with (security_invoker = true) as
  select t.customer_id, count(*) filter (where t.category = 'not_delivered') as not_delivered_30d,
         (select count(*) from public.pedidos p where p.cliente_id = t.customer_id and p.creado_en > now() - interval '30 days') as orders_30d
  from ops.support_tickets t where t.created_at > now() - interval '30 days' and t.customer_id is not null group by t.customer_id
  having count(*) filter (where t.category = 'not_delivered') >= 2;

-- ---------------------------------------------------------------------------------------------------- MÓDULO 8 · MOTOR DE DESPACHO
create table ops.dispatch_config (            -- versionado: una fila activa; los cambios crean versión nueva
  id                       uuid primary key default gen_random_uuid(),
  version                  integer not null unique,
  is_active                boolean not null default false,
  initial_radius_m         integer not null default 1500 check (initial_radius_m between 200 and 20000),
  radius_step_m            integer not null default 500  check (radius_step_m between 100 and 5000),
  radius_expand_every_s    integer not null default 30   check (radius_expand_every_s between 5 and 600),
  max_radius_m             integer not null default 5000 check (max_radius_m between 500 and 30000),
  offer_timeout_s          integer not null default 25   check (offer_timeout_s between 5 and 120),
  batching_enabled         boolean not null default false,
  batching_max_orders      smallint not null default 2   check (batching_max_orders between 1 and 5),
  batching_max_detour_m    integer not null default 800  check (batching_max_detour_m between 0 and 5000),
  rejection_penalty_score  numeric(5,2) not null default 5.00 check (rejection_penalty_score >= 0),
  rejection_cooldown_s     integer not null default 120  check (rejection_cooldown_s >= 0),
  weights                  jsonb not null default '{"distance":0.5,"rating":0.2,"acceptance":0.2,"idle":0.1}',
  created_by               uuid references auth.users(id),
  created_at               timestamptz not null default now(),
  check (max_radius_m >= initial_radius_m)
);
create unique index dispatch_config_one_active on ops.dispatch_config (is_active) where is_active;

-- ---------------------------------------------------------------------------------------------------- MÓDULO 8 · PRICING, CLIMA Y SUSCRIPCIONES
create table ops.pricing_distance_tiers (
  id        uuid primary key default gen_random_uuid(),
  zone_id   uuid references ops.zones(id) on delete cascade,        -- null = tarifa general
  km_range  numrange not null check (lower(km_range) >= 0 and upper(km_range) is not null),
  fee       numeric(12,2) not null check (fee >= 0),
  is_active boolean not null default true,
  exclude using gist ((coalesce(zone_id, '00000000-0000-0000-0000-000000000000'::uuid)) with =, km_range with &&) where (is_active)
);
create table ops.service_fee_rules (
  id        uuid primary key default gen_random_uuid(),
  zone_id   uuid references ops.zones(id) on delete cascade,
  pct       numeric(5,2) not null check (pct between 0 and 30),
  min_fee   numeric(12,2) not null default 0 check (min_fee >= 0),
  max_fee   numeric(12,2) check (max_fee is null or max_fee >= min_fee),
  is_active boolean not null default true
);
create table ops.weather_observations (
  id          bigint generated always as identity primary key,
  zone_id     uuid references ops.zones(id) on delete cascade,
  observed_at timestamptz not null,
  precip_mm_h numeric(6,2) not null check (precip_mm_h >= 0),
  temp_c      numeric(4,1),
  source      text not null,
  unique (zone_id, observed_at, source)
);
create index weather_obs_idx on ops.weather_observations (zone_id, observed_at desc);
create table ops.weather_surge_rules (        -- la integración con la API meteorológica requiere proveedor y credenciales (bloqueo documentado)
  id             uuid primary key default gen_random_uuid(),
  zone_id        uuid references ops.zones(id) on delete cascade,
  condition      ops.weather_condition not null,
  precip_mm_h_min numeric(6,2) not null check (precip_mm_h_min > 0),
  multiplier     numeric(4,2) not null check (multiplier between 1.00 and 5.00),
  is_enabled     boolean not null default false
);
create table ops.subscription_plans (
  id                      uuid primary key default gen_random_uuid(),
  code                    text not null unique check (code ~ '^[a-z0-9_-]{3,24}$'),
  name                    text not null,
  price                   numeric(12,2) not null check (price >= 0),
  period                  ops.billing_period not null,
  free_delivery_min_order numeric(12,2) check (free_delivery_min_order >= 0),
  service_fee_discount_pct numeric(5,2) not null default 0 check (service_fee_discount_pct between 0 and 100),
  is_active               boolean not null default true
);
create table ops.subscriptions (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references auth.users(id) on delete cascade,
  plan_id            uuid not null references ops.subscription_plans(id),
  state              ops.subscription_state not null default 'active',
  started_at         timestamptz not null default now(),
  current_period_end timestamptz not null,
  cancelled_at       timestamptz,
  provider_ref       text
);
create unique index subscriptions_one_active on ops.subscriptions (user_id) where state in ('active','past_due');

-- ---------------------------------------------------------------------------------------------------- MÓDULO 8 · WEBHOOKS / INTEGRACIONES
create table ops.webhook_events (
  id               uuid primary key default gen_random_uuid(),
  direction        ops.webhook_direction not null,
  provider         text not null check (provider in ('mercadopago','stripe','pos','weather','other')),
  event_type       text not null,
  endpoint         text,
  http_method      text check (http_method in ('GET','POST','PUT','PATCH','DELETE')),
  http_status      smallint check (http_status between 100 and 599),
  headers          jsonb not null default '{}',                -- siempre sin Authorization ni firmas completas (redactar al ingresar)
  payload          jsonb,
  response_body    jsonb,
  signature_valid  boolean,
  idempotency_key  text,
  status           ops.webhook_status not null default 'received',
  attempts         smallint not null default 0 check (attempts >= 0),
  last_attempt_at  timestamptz,
  next_retry_at    timestamptz,
  error            text,
  order_id         text references public.pedidos(id) on delete set null,
  created_at       timestamptz not null default now()
);
create unique index webhook_idem_idx on ops.webhook_events (provider, idempotency_key) where idempotency_key is not null;
create index webhook_status_idx on ops.webhook_events (status, next_retry_at);
create index webhook_provider_time_idx on ops.webhook_events (provider, created_at desc);
create table ops.webhook_retries (
  id         bigint generated always as identity primary key,
  event_id   uuid not null references ops.webhook_events(id) on delete cascade,
  retried_by uuid references auth.users(id),
  result_status smallint,
  result_note text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------------------------------- MÓDULO 8 · FEATURE FLAGS / KILL SWITCHES
create table ops.feature_flags (
  key         text primary key check (key ~ '^[a-z0-9_.]{3,48}$'),
  description text not null,
  enabled     boolean not null default true,
  is_kill_switch boolean not null default false,
  updated_by  uuid references auth.users(id),
  updated_at  timestamptz not null default now()
);
create table ops.feature_flag_overrides (
  flag_key   text not null references ops.feature_flags(key) on delete cascade,
  scope      ops.flag_scope not null check (scope in ('zone','merchant')),
  scope_id   text not null,
  enabled    boolean not null,
  primary key (flag_key, scope, scope_id)
);
create or replace function ops.flag_enabled(p_key text, p_zone uuid default null, p_merchant text default null) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select o.enabled from ops.feature_flag_overrides o where o.flag_key = p_key and o.scope = 'merchant' and o.scope_id = p_merchant),
    (select o.enabled from ops.feature_flag_overrides o where o.flag_key = p_key and o.scope = 'zone' and o.scope_id = p_zone::text),
    (select f.enabled from ops.feature_flags f where f.key = p_key), false);
$$;

-- ---------------------------------------------------------------------------------------------------- MÓDULO 8 · WAR ROOM (ventanas de 15 minutos)
create table ops.metrics_15m (
  bucket                 timestamptz not null,
  zone_id                uuid references ops.zones(id) on delete cascade,
  orders_created         integer not null default 0,
  orders_delivered       integer not null default 0,
  orders_cancelled       integer not null default 0,
  avg_prep_seconds       integer,
  avg_delivery_seconds   integer,
  riders_online          integer not null default 0,
  riders_busy            integer not null default 0,
  utr                    numeric(6,2),                           -- entregas por rider online por hora
  supply_demand_ratio    numeric(6,2),                           -- riders libres / pedidos sin rider
  net_cost_per_order     numeric(12,2),                          -- costo neto de la plataforma por pedido (positivo = cuesta)
  created_at             timestamptz not null default now(),
  check (extract(minute from bucket)::int % 15 = 0 and extract(second from bucket) = 0)
);
create unique index metrics_15m_uq on ops.metrics_15m (bucket, coalesce(zone_id, '00000000-0000-0000-0000-000000000000'::uuid));
create index metrics_15m_time_idx on ops.metrics_15m (bucket desc);

create or replace function ops.refresh_metrics_15m(p_bucket timestamptz default null) returns void language plpgsql security definer set search_path = '' as $$
declare b timestamptz := coalesce(p_bucket, date_trunc('hour', now()) + floor(extract(minute from now()) / 15) * interval '15 minutes' - interval '15 minutes');
        e timestamptz := b + interval '15 minutes'; v_created int; v_deliv int; v_canc int; v_prep int; v_ship int; v_on int; v_busy int; v_pending int; v_margin numeric;
begin
  select count(*) into v_created from ops.order_status_log where from_status is null and changed_at >= b and changed_at < e;
  select count(*) into v_deliv   from ops.order_status_log where to_status in ('entregado','retirado') and changed_at >= b and changed_at < e;
  select count(*) into v_canc    from ops.order_cancellations where cancelled_at >= b and cancelled_at < e;
  select avg(extract(epoch from (r.changed_at - a.changed_at)))::int into v_prep from ops.order_status_log a join ops.order_status_log r on r.order_id = a.order_id
    where a.to_status = 'preparacion' and r.to_status in ('listo_reparto','listo_retiro') and r.changed_at >= b and r.changed_at < e;
  select avg(extract(epoch from (d.changed_at - s.changed_at)))::int into v_ship from ops.order_status_log s join ops.order_status_log d on d.order_id = s.order_id
    where s.to_status = 'en_camino' and d.to_status = 'entregado' and d.changed_at >= b and d.changed_at < e;
  select count(*) filter (where presence <> 'offline'), count(*) filter (where presence = 'online_busy') into v_on, v_busy from ops.rider_positions;
  select count(*) into v_pending from public.pedidos where entrega = 'envio' and repartidor_id is null and estado in ('preparacion','listo_reparto');
  select -coalesce(sum(amount),0) into v_margin from ops.ledger_entries where party = 'platform' and created_at >= b and created_at < e;
  insert into ops.metrics_15m (bucket, zone_id, orders_created, orders_delivered, orders_cancelled, avg_prep_seconds, avg_delivery_seconds, riders_online, riders_busy, utr, supply_demand_ratio, net_cost_per_order)
  values (b, null, v_created, v_deliv, v_canc, v_prep, v_ship, v_on, v_busy,
          case when v_on > 0 then round(v_deliv / (v_on * 0.25), 2) end,
          case when v_pending > 0 then round((v_on - v_busy)::numeric / v_pending, 2) end,
          case when v_deliv > 0 then round(-v_margin / v_deliv, 2) end)
  on conflict (bucket, coalesce(zone_id, '00000000-0000-0000-0000-000000000000'::uuid)) do update
    set orders_created = excluded.orders_created, orders_delivered = excluded.orders_delivered, orders_cancelled = excluded.orders_cancelled,
        avg_prep_seconds = excluded.avg_prep_seconds, avg_delivery_seconds = excluded.avg_delivery_seconds, riders_online = excluded.riders_online,
        riders_busy = excluded.riders_busy, utr = excluded.utr, supply_demand_ratio = excluded.supply_demand_ratio, net_cost_per_order = excluded.net_cost_per_order;
end $$;

-- ---------------------------------------------------------------------------------------------------- VISTAS OPERATIVAS (LIVE OPS)
create or replace view ops.v_order_state_since with (security_invoker = true) as
  select p.id as order_id, p.estado, p.entrega, p.repartidor_id, p.local_id,
         coalesce((select max(l.changed_at) from ops.order_status_log l where l.order_id = p.id and l.to_status = p.estado), p.actualizado_en) as since
  from public.pedidos p where p.estado in ('confirmado','preparacion','listo_reparto','listo_retiro','en_camino');

create or replace view ops.v_live_exceptions with (security_invoker = true) as          -- panel "Fuegos"
  select 'order_unaccepted_5m'::text as kind, 'high'::text as severity, 'order'::text as entity_type, order_id as entity_id, since,
         round(extract(epoch from now() - since) / 60) as minutes
    from ops.v_order_state_since where estado = 'confirmado' and since < now() - interval '5 minutes'
  union all
  select 'order_no_rider_10m', 'high', 'order', order_id, since, round(extract(epoch from now() - since) / 60)
    from ops.v_order_state_since where entrega = 'envio' and repartidor_id is null and estado in ('preparacion','listo_reparto') and since < now() - interval '10 minutes'
  union all
  select 'rider_stopped_7m', 'medium', 'rider', rp.rider_id::text, rp.stopped_since, round(extract(epoch from now() - rp.stopped_since) / 60)
    from ops.rider_positions rp where rp.presence = 'online_busy' and rp.stopped_since < now() - interval '7 minutes';

create or replace view ops.v_rider_metrics with (security_invoker = true) as
  select rp.rider_id,
         count(o.*) filter (where true)                                                             as offers,
         round(100.0 * count(o.*) filter (where o.response = 'accepted') / nullif(count(o.*),0), 1) as acceptance_rate,
         (select count(*) from public.pedidos p where p.repartidor_id = rp.rider_id and p.estado = 'entregado') as delivered,
         round(100.0 * (select count(*) from public.pedidos p where p.repartidor_id = rp.rider_id and p.estado = 'entregado')
               / nullif((select count(*) from public.pedidos p where p.repartidor_id = rp.rider_id),0), 1) as completion_rate,
         rp.rating, rp.cash_in_hand, rp.max_cash_limit, rp.cash_blocked
  from ops.rider_profiles rp left join ops.delivery_offers o on o.rider_id = rp.rider_id group by rp.rider_id;

-- ---------------------------------------------------------------------------------------------------- AUDITORÍA: disparadores en tablas críticas
do $$ declare t record; begin
  for t in select * from (values
    ('staff','user_id'),('role_permissions','role'),('zones','id'),('neighborhoods','name'),('merchant_kyb','local_id'),('merchant_bank_accounts','local_id'),
    ('merchant_ops_state','local_id'),('catalog_change_requests','id'),('rider_profiles','rider_id'),('rider_documents','id'),('cash_movements','id'),
    ('order_cancellations','order_id'),('refunds','id'),('settlements','id'),('settlement_adjustments','id'),('chargebacks','id'),('promotions','id'),
    ('ad_placements','id'),('fraud_rules','code'),('fraud_flags','id'),('support_tickets','id'),('dispatch_config','id'),('pricing_distance_tiers','id'),
    ('service_fee_rules','id'),('weather_surge_rules','id'),('subscription_plans','id'),('feature_flags','key'),('feature_flag_overrides','flag_key')
  ) as x(tabla, pk) loop
    execute format('create trigger %I after insert or update or delete on ops.%I for each row execute function ops.tg_audit(%L)', 'audit_' || t.tabla, t.tabla, t.pk);
  end loop;
end $$;

-- ---------------------------------------------------------------------------------------------------- RLS: denegar por defecto; leer solo con permiso. Escrituras: RPC security definer (Fase 3).
do $$ declare t record; begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'ops' and c.relkind = 'r' loop
    execute format('alter table ops.%I enable row level security', t.relname);
    execute format('revoke all on ops.%I from public, anon, authenticated', t.relname);
    execute format('grant select on ops.%I to authenticated', t.relname);
  end loop;
end $$;

do $$ declare m record; begin
  for m in select * from (values
    ('staff','settings.rbac'),('role_permissions','settings.rbac'),('audit_logs','settings.audit.view'),
    ('zones','live.view'),('neighborhoods','live.view'),('zone_surge_history','live.view'),('order_status_log','live.view'),('order_cancellations','live.view'),
    ('refunds','live.view'),('order_ratings','live.view'),('rider_positions','live.view'),('rider_route_points','live.view'),('expected_routes','live.view'),
    ('delivery_offers','live.view'),('merchant_kyb','merchants.view'),('merchant_ops_state','merchants.view'),('merchant_bank_accounts','merchants.edit_bank'),
    ('catalog_change_requests','catalog.review'),('rider_profiles','riders.view'),('rider_documents','riders.view'),('cash_movements','riders.cash.manage'),
    ('settlements','finance.view'),('ledger_entries','finance.view'),('settlement_adjustments','finance.view'),('chargebacks','finance.view'),
    ('promotions','marketing.manage'),('promotion_merchants','marketing.manage'),('promotion_redemptions','marketing.manage'),('ad_placements','marketing.manage'),
    ('support_tickets','support.view'),('ticket_events','support.view'),('fraud_rules','fraud.review'),('fraud_flags','fraud.review'),('user_devices','fraud.review'),
    ('dispatch_config','dispatch.manage'),('pricing_distance_tiers','pricing.manage'),('service_fee_rules','pricing.manage'),('weather_observations','pricing.manage'),
    ('weather_surge_rules','pricing.manage'),('subscription_plans','pricing.manage'),('subscriptions','pricing.manage'),
    ('webhook_events','webhooks.view'),('webhook_retries','webhooks.view'),('feature_flag_overrides','flags.manage'),('metrics_15m','metrics.view')
  ) as x(tabla, permiso) loop
    execute format('create policy %I on ops.%I for select to authenticated using (ops.has_permission(%L))', 'leer_' || m.tabla, m.tabla, m.permiso);
  end loop;
end $$;
-- Los flags de apagado los lee cualquier cliente autenticado (no contienen secretos); solo se escriben con flags.manage.
create policy leer_feature_flags on ops.feature_flags for select to authenticated using (true);

-- ---------------------------------------------------------------------------------------------------- REALTIME (solo lo que Live Ops necesita)
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table ops.rider_positions, ops.feature_flags, ops.metrics_15m;
  end if;
end $$;

-- ---------------------------------------------------------------------------------------------------- SEMILLAS: permisos por rol, flags, reglas de fraude y migración de operadores actuales
insert into ops.role_permissions (role, permission) values
  ('ops_manager','live.view'),('ops_manager','live.intervene'),('ops_manager','orders.cancel'),('ops_manager','orders.refund'),('ops_manager','zones.manage'),
  ('ops_manager','merchants.view'),('ops_manager','merchants.suspend'),('ops_manager','catalog.review'),('ops_manager','riders.view'),('ops_manager','riders.approve'),
  ('ops_manager','support.view'),('ops_manager','dispatch.manage'),('ops_manager','webhooks.view'),('ops_manager','flags.manage'),('ops_manager','metrics.view'),
  ('support_agent','live.view'),('support_agent','support.view'),('support_agent','support.resolve'),('support_agent','support.compensate'),
  ('support_agent','orders.refund.small'),('support_agent','merchants.view'),('support_agent','riders.view'),
  ('finance_analyst','finance.view'),('finance_analyst','finance.adjust'),('finance_analyst','finance.settle'),('finance_analyst','finance.export'),
  ('finance_analyst','riders.cash.manage'),('finance_analyst','riders.view'),('finance_analyst','merchants.view'),('finance_analyst','orders.refund'),
  ('finance_analyst','pricing.manage'),('finance_analyst','webhooks.view'),('finance_analyst','webhooks.retry'),('finance_analyst','metrics.view'),
  ('merchant_onboarding','merchants.view'),('merchant_onboarding','merchants.approve'),('merchant_onboarding','merchants.edit_commission'),
  ('merchant_onboarding','merchants.edit_bank'),('merchant_onboarding','catalog.review')
on conflict do nothing;

insert into ops.feature_flags (key, description, enabled, is_kill_switch) values
  ('payments.mercadopago','Cobro con Mercado Pago',false,true),
  ('payments.cash','Pago en efectivo',true,true),
  ('coupons.enabled','Cupones y promociones',true,true),
  ('weather.rain_mode','Modo lluvia (recargo automático)',false,true),
  ('delivery.home','Envío a domicilio',true,true)
on conflict do nothing;

insert into ops.fraud_rules (code, description, params, severity) values
  ('multi_account_device','3 o más cuentas en el mismo dispositivo','{"min_accounts":3}',3),
  ('multi_account_address','3 o más cuentas con la misma dirección','{"min_accounts":3}',2),
  ('not_delivered_rate','2 o más "no entregado" en 30 días','{"window_days":30,"min_tickets":2}',3)
on conflict do nothing;

insert into ops.neighborhoods (name)
select unnest(array['Microcentro','Martín Güemes','Martín Fierro','Luis Fasoli','Guillermo Lehmann','Barranquitas','Villa Dominga','Italia','9 de Julio','30 de Octubre',
  'Alberdi','Sarmiento','Villa Rosas','Belgrano','Malvinas Argentinas','Los Nogales','Juan de Garay','San Martín','Mosconi','Central Córdoba','Villa del Parque',
  'Fátima','Villa Podio','Amancay','Ilolay','17 de Octubre','Brigadier López','Villa Los Álamos','Villa Aero Club','Antártida Argentina','Pablo Pizzurno','Jardín',
  'Independencia','San José','Nuestra Señora de Luján','Monseñor Zazpe','Mora','Virgen del Rosario','2 de Abril'])
on conflict do nothing;

insert into ops.dispatch_config (version, is_active) values (1, true) on conflict do nothing;

-- Los operadores actuales de Tuki pasan a SuperAdmin (sin perder acceso).
insert into ops.staff (user_id, full_name, role)
select o.user_id, o.nombre, 'super_admin' from public.operadores o on conflict do nothing;
