-- Fase 1.1 · bloqueo temporal, pagos idempotentes y extras con precio congelado.
-- Requiere 20261205010000_reservas_esquema.sql y 20261205020000_reservas_funciones.sql.
--
-- Reglas:
--  * 'hold' bloquea el turno 7 minutos (expires_at). Lo crea el servidor; el cliente solo muestra el contador.
--  * confirmar_hold pasa el hold a 'pending_payment' (si hay seña, 15 min) o a 'confirmed' (sin seña).
--  * Un hold o una seña vencidos dejan de bloquear: se liberan en las RPC y en el job de expiración.
--    La restricción EXCLUDE no puede depender de now(), así que la liberación es explícita.

-- ---------------------------------------------------------------------------------------------
-- 1. Estados y restricciones de bookings
-- ---------------------------------------------------------------------------------------------
alter table public.bookings drop constraint if exists bookings_estado_check;
alter table public.bookings add constraint bookings_estado_check
  check (estado in ('hold', 'pending_payment', 'confirmed', 'completed', 'cancelled', 'no_show'));

do $$
declare
  c record;
begin
  -- Check de tabla sin nombre: "estado <> 'pending_payment' or expires_at is not null". Se identifica por definición.
  for c in
    select conname from pg_constraint
     where conrelid = 'public.bookings'::regclass and contype = 'c'
       and pg_get_constraintdef(oid) ilike '%expires_at IS NOT NULL%'
       and pg_get_constraintdef(oid) ilike '%pending_payment%'
  loop
    execute format('alter table public.bookings drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.bookings add constraint bookings_hold_o_pendiente_con_vencimiento
  check (estado not in ('hold', 'pending_payment') or expires_at is not null);

alter table public.bookings drop constraint reservas_sin_solapar;
alter table public.bookings add constraint reservas_sin_solapar
  exclude using gist (resource_id with =, tstzrange(inicia_en, termina_en, '[)') with &&)
  where (estado in ('hold', 'pending_payment', 'confirmed', 'completed'));

create index if not exists bookings_vencimiento_idx on public.bookings (expires_at)
  where estado in ('hold', 'pending_payment');
create index if not exists bookings_estado_idx on public.bookings (estado);

-- ---------------------------------------------------------------------------------------------
-- 2. Liberación de bloqueos vencidos (interna)
-- ---------------------------------------------------------------------------------------------
create or replace function privado.liberar_vencidas(p_resource_id uuid default null)
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  n integer;
begin
  with x as (
    update public.bookings
       set estado = 'cancelled', cancelado_en = now(), expires_at = null, motivo_cancelacion = 'reserva_vencida'
     where estado in ('hold', 'pending_payment')
       and expires_at <= now()
       and (p_resource_id is null or resource_id = p_resource_id)
    returning 1
  )
  select count(*) into n from x;
  return n;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 3. Disponibilidad: un hold vigente también ocupa el turno
-- ---------------------------------------------------------------------------------------------
create or replace function public.disponibilidad(p_resource_id uuid, p_fecha date)
returns table (
  turno_inicia_en timestamptz,
  turno_termina_en timestamptz,
  precio_centavos bigint,
  disponible boolean
)
language plpgsql stable security definer set search_path = '' as $$
declare
  r public.resources;
  v public.venues;
  oh record;
  v_paso integer;
  v_ini timestamptz;
  v_fin timestamptz;
begin
  select * into r from public.resources where id = p_resource_id and activo;
  if not found then
    return;
  end if;
  select * into v from public.venues where id = r.venue_id and estado = 'activo';
  if not found then
    return;
  end if;

  for oh in
    select h.abre_min, h.cierra_min
      from public.operating_hours h
     where h.venue_id = v.id
       and h.dia_semana = extract(dow from p_fecha)::integer
     order by h.abre_min
  loop
    v_paso := oh.abre_min;
    while v_paso + r.duracion_minutos <= oh.cierra_min loop
      v_ini := (p_fecha::timestamp + make_interval(mins => v_paso)) at time zone v.zona_horaria;
      v_fin := v_ini + make_interval(mins => r.duracion_minutos);

      turno_inicia_en := v_ini;
      turno_termina_en := v_fin;
      precio_centavos := public.precio_turno(r.id, v_ini);
      disponible := v_ini > now()
        and not exists (
          select 1 from public.bookings b
           where b.resource_id = r.id
             and tstzrange(b.inicia_en, b.termina_en, '[)') && tstzrange(v_ini, v_fin, '[)')
             and (
               b.estado in ('confirmed', 'completed')
               or (b.estado in ('hold', 'pending_payment') and b.expires_at > now())
             )
        )
        and not exists (
          select 1 from public.venue_blocks bl
           where bl.venue_id = v.id
             and (bl.resource_id is null or bl.resource_id = r.id)
             and tstzrange(bl.inicia_en, bl.termina_en, '[)') && tstzrange(v_ini, v_fin, '[)')
        );
      return next;
      v_paso := v_paso + r.duracion_minutos;
    end loop;
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 4. Hold y confirmación
-- ---------------------------------------------------------------------------------------------
create or replace function public.crear_hold(
  p_resource_id uuid,
  p_inicia_en timestamptz,
  p_nombre text default null,
  p_telefono text default null,
  p_email text default null,
  p_notas text default null
)
returns public.bookings
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v public.venues;
  r public.resources;
  v_fin timestamptz;
  v_precio bigint;
  v_sena bigint;
  b public.bookings;
begin
  if v_uid is null and (p_telefono is null or btrim(p_telefono) = '') then
    raise exception 'contacto_requerido' using errcode = 'P0001';
  end if;

  select * into r from public.resources where id = p_resource_id;
  if not found then
    raise exception 'recurso_no_disponible' using errcode = 'P0001';
  end if;
  select * into v from public.venues where id = r.venue_id;

  v_fin := privado.validar_franja(p_resource_id, p_inicia_en);
  v_precio := public.precio_turno(p_resource_id, p_inicia_en);
  v_sena := (v_precio * v.sena_porcentaje) / 100;

  perform privado.liberar_vencidas(r.id);

  begin
    insert into public.bookings (
      venue_id, resource_id, customer_id, contacto_nombre, contacto_telefono, contacto_email,
      inicia_en, termina_en, estado, monto_total_centavos, monto_sena_centavos, expires_at, notas
    ) values (
      v.id, r.id, v_uid,
      nullif(btrim(coalesce(p_nombre, '')), ''),
      nullif(btrim(coalesce(p_telefono, '')), ''),
      nullif(btrim(coalesce(p_email, '')), ''),
      p_inicia_en, v_fin, 'hold', v_precio, v_sena, now() + interval '7 minutes',
      nullif(btrim(coalesce(p_notas, '')), '')
    )
    returning * into b;
  exception when exclusion_violation then
    raise exception 'turno_ocupado' using errcode = 'P0001';
  end;

  return b;
end;
$$;

create or replace function public.confirmar_hold(p_booking_id uuid)
returns public.bookings
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  b public.bookings;
begin
  select * into b from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'reserva_no_encontrada' using errcode = 'P0002';
  end if;
  -- Un hold de cliente registrado solo lo confirma su dueño o el equipo del local.
  if b.customer_id is not null and v_uid is distinct from b.customer_id
     and not privado.puede_administrar(b.venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  if b.estado <> 'hold' then
    raise exception 'transicion_invalida' using errcode = 'P0001';
  end if;
  -- No se actualiza el hold vencido acá: un RAISE revierte cualquier cambio. Lo libera liberar_vencidas().
  if b.expires_at <= now() then
    raise exception 'hold_vencido' using errcode = 'P0001';
  end if;

  if b.monto_sena_centavos > 0 then
    update public.bookings
       set estado = 'pending_payment', expires_at = now() + interval '15 minutes'
     where id = b.id returning * into b;
  else
    update public.bookings
       set estado = 'confirmed', expires_at = null
     where id = b.id returning * into b;
  end if;
  return b;
end;
$$;

-- Compatibilidad: crear_reserva = hold + confirmación en la misma transacción.
create or replace function public.crear_reserva(
  p_resource_id uuid,
  p_inicia_en timestamptz,
  p_nombre text default null,
  p_telefono text default null,
  p_email text default null,
  p_notas text default null
)
returns public.bookings
language plpgsql security definer set search_path = '' as $$
declare
  h public.bookings;
begin
  h := public.crear_hold(p_resource_id, p_inicia_en, p_nombre, p_telefono, p_email, p_notas);
  return public.confirmar_hold(h.id);
end;
$$;

-- Expiración: libera holds y señas vencidos (job cada minuto).
create or replace function public.expirar_reservas_pendientes()
returns integer
language plpgsql security definer set search_path = '' as $$
begin
  return privado.liberar_vencidas(null);
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 5. Pagos (Mercado Pago) con idempotencia
-- ---------------------------------------------------------------------------------------------
create table public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  proveedor text not null check (proveedor in ('mercado_pago')),
  id_evento text not null check (char_length(id_evento) between 1 and 120),
  recibido_en timestamptz not null default now(),
  procesado_en timestamptz,
  unique (proveedor, id_evento)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete restrict,
  proveedor text not null check (proveedor in ('mercado_pago')),
  id_externo text not null check (char_length(id_externo) between 1 and 120),
  estado text not null check (estado in ('pendiente', 'aprobado', 'rechazado', 'reembolsado')),
  monto_centavos bigint not null check (monto_centavos >= 0),
  payload jsonb not null default '{}'::jsonb check (jsonb_typeof(payload) = 'object'),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  unique (proveedor, id_externo)
);
create index payments_booking_idx on public.payments (booking_id);

alter table public.webhook_events enable row level security;
alter table public.payments enable row level security;
revoke all on public.webhook_events from public, anon, authenticated;
revoke all on public.payments from public, anon, authenticated;
grant select on public.payments to authenticated;
create policy "pagos solo equipo del local" on public.payments for select to authenticated
  using (exists (select 1 from public.bookings b where b.id = payments.booking_id and privado.es_miembro(b.venue_id)));

-- Lo llama la Edge Function con service_role después de validar la firma del webhook.
-- Idempotente: un id_evento repetido no produce ningún efecto.
create or replace function public.registrar_pago_mercadopago(
  p_id_evento text,
  p_id_externo text,
  p_booking_id uuid,
  p_estado text,
  p_monto_centavos bigint,
  p_payload jsonb default '{}'::jsonb
)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_evento uuid;
  b public.bookings;
  v_resultado text;
begin
  insert into public.webhook_events (proveedor, id_evento)
  values ('mercado_pago', p_id_evento)
  on conflict (proveedor, id_evento) do nothing
  returning id into v_evento;
  if v_evento is null then
    return 'duplicado';
  end if;

  select * into b from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'reserva_no_encontrada' using errcode = 'P0002';
  end if;

  insert into public.payments (booking_id, proveedor, id_externo, estado, monto_centavos, payload)
  values (p_booking_id, 'mercado_pago', p_id_externo, p_estado, p_monto_centavos, coalesce(p_payload, '{}'::jsonb))
  on conflict (proveedor, id_externo) do update
    set estado = excluded.estado, monto_centavos = excluded.monto_centavos,
        payload = excluded.payload, actualizado_en = now();

  if p_estado <> 'aprobado' then
    v_resultado := 'registrado';
  elsif p_monto_centavos <> b.monto_sena_centavos then
    v_resultado := 'monto_no_coincide';
  elsif b.estado = 'pending_payment' and b.expires_at > now() then
    update public.bookings
       set estado = 'confirmed', expires_at = null, sena_cobrada_en = now(), metodo_pago = 'mercado_pago'
     where id = b.id;
    v_resultado := 'confirmado';
  else
    -- Pagó una reserva que ya venció o cambió de estado: queda para revisión manual (reembolso).
    v_resultado := 'reserva_no_vigente';
  end if;

  update public.webhook_events set procesado_en = now() where id = v_evento;
  return v_resultado;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 6. Extras con precio congelado
-- ---------------------------------------------------------------------------------------------
create table public.venue_extras (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues (id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 60),
  precio_centavos bigint not null check (precio_centavos >= 0),
  activo boolean not null default true,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create index venue_extras_venue_idx on public.venue_extras (venue_id) where activo;

create table public.booking_extras (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  extra_id uuid not null references public.venue_extras (id) on delete restrict,
  nombre_congelado text not null check (char_length(nombre_congelado) between 1 and 60),
  precio_congelado_centavos bigint not null check (precio_congelado_centavos >= 0),
  cantidad integer not null check (cantidad between 1 and 20),
  creado_en timestamptz not null default now()
);
create index booking_extras_booking_idx on public.booking_extras (booking_id);

alter table public.venue_extras enable row level security;
alter table public.booking_extras enable row level security;
revoke all on public.venue_extras from public, anon, authenticated;
revoke all on public.booking_extras from public, anon, authenticated;
grant select on public.venue_extras to anon, authenticated;
grant select on public.booking_extras to authenticated;
create policy "extras activos de locales visibles" on public.venue_extras for select to anon, authenticated
  using (activo and privado.local_visible(venue_id));
create policy "extras de reservas propias o del local" on public.booking_extras for select to authenticated
  using (exists (
    select 1 from public.bookings b
     where b.id = booking_extras.booking_id
       and (b.customer_id = (select auth.uid()) or privado.es_miembro(b.venue_id))
  ));

create or replace function public.guardar_extra(
  p_venue_id uuid,
  p_id uuid,
  p_nombre text,
  p_precio_centavos bigint,
  p_activo boolean default true
)
returns public.venue_extras
language plpgsql security definer set search_path = '' as $$
declare
  e public.venue_extras;
begin
  if not privado.puede_administrar(p_venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  if p_id is null then
    insert into public.venue_extras (venue_id, nombre, precio_centavos, activo)
    values (p_venue_id, btrim(p_nombre), p_precio_centavos, coalesce(p_activo, true))
    returning * into e;
  else
    -- Cambiar el precio no altera las reservas ya hechas: booking_extras guarda su propia copia.
    update public.venue_extras
       set nombre = btrim(p_nombre), precio_centavos = p_precio_centavos,
           activo = coalesce(p_activo, true), actualizado_en = now()
     where id = p_id and venue_id = p_venue_id
    returning * into e;
    if not found then
      raise exception 'extra_no_encontrado' using errcode = 'P0002';
    end if;
  end if;
  return e;
end;
$$;

-- Agrega un extra a una reserva activa del local y suma su precio al total. Precio y nombre se congelan.
create or replace function public.agregar_extra_reserva(p_booking_id uuid, p_extra_id uuid, p_cantidad integer)
returns public.booking_extras
language plpgsql security definer set search_path = '' as $$
declare
  b public.bookings;
  e public.venue_extras;
  x public.booking_extras;
begin
  select * into b from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'reserva_no_encontrada' using errcode = 'P0002';
  end if;
  if not privado.puede_administrar(b.venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  if b.estado not in ('hold', 'pending_payment', 'confirmed') then
    raise exception 'transicion_invalida' using errcode = 'P0001';
  end if;
  if p_cantidad is null or p_cantidad < 1 or p_cantidad > 20 then
    raise exception 'cantidad_fuera_de_rango' using errcode = 'P0001';
  end if;

  select * into e from public.venue_extras where id = p_extra_id and venue_id = b.venue_id and activo;
  if not found then
    raise exception 'extra_no_disponible' using errcode = 'P0001';
  end if;

  insert into public.booking_extras (booking_id, extra_id, nombre_congelado, precio_congelado_centavos, cantidad)
  values (b.id, e.id, e.nombre, e.precio_centavos, p_cantidad)
  returning * into x;

  update public.bookings
     set monto_total_centavos = monto_total_centavos + e.precio_centavos * p_cantidad
   where id = b.id;

  return x;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 7. Permisos
-- ---------------------------------------------------------------------------------------------
revoke all on function privado.liberar_vencidas(uuid) from public, anon, authenticated;
revoke all on function public.expirar_reservas_pendientes() from public, anon, authenticated;
revoke all on function public.crear_hold(uuid, timestamptz, text, text, text, text) from public, anon, authenticated;
revoke all on function public.confirmar_hold(uuid) from public, anon, authenticated;
revoke all on function public.registrar_pago_mercadopago(text, text, uuid, text, bigint, jsonb) from public, anon, authenticated;
revoke all on function public.guardar_extra(uuid, uuid, text, bigint, boolean) from public, anon, authenticated;
revoke all on function public.agregar_extra_reserva(uuid, uuid, integer) from public, anon, authenticated;

grant execute on function public.crear_hold(uuid, timestamptz, text, text, text, text) to anon, authenticated;
grant execute on function public.confirmar_hold(uuid) to anon, authenticated;
grant execute on function public.registrar_pago_mercadopago(text, text, uuid, text, bigint, jsonb) to service_role;
grant execute on function public.guardar_extra(uuid, uuid, text, bigint, boolean) to authenticated;
grant execute on function public.agregar_extra_reserva(uuid, uuid, integer) to authenticated;
