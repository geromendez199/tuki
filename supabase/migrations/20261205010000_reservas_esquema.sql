-- Tuki · turnos y reservas · esquema relacional.
--
-- Convenciones:
--   * Nombres de tablas en inglés (contrato del producto); columnas en español sin tildes.
--   * Dinero en centavos (bigint). Nunca flotantes.
--   * Horarios de apertura y franjas en minutos desde medianoche (0..1440). Así los solapamientos se
--     resuelven con rangos enteros (int4range) y no depende de la zona horaria.
--   * Instantes reales en timestamptz (bookings, venue_blocks).
--   * RLS activado en todas las tablas. Los clientes NO escriben directamente: las escrituras pasan por
--     funciones RPC security definer (ver 20261205020000_reservas_funciones.sql).
--   * Sin solapamientos por restricción de exclusión (EXCLUDE USING gist), no por lógica de aplicación.

create extension if not exists btree_gist with schema extensions;

-- ---------------------------------------------------------------------------------------------
-- Helpers de permisos. Viven en un esquema no expuesto por la API REST.
-- ---------------------------------------------------------------------------------------------
create schema if not exists privado;
revoke all on schema privado from public;
grant usage on schema privado to anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------------------------------

-- Usuarios. Una fila por cuenta de auth. El rol global nunca lo cambia el propio usuario.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  rol text not null default 'customer'
    check (rol in ('customer', 'merchant_owner', 'merchant_staff', 'super_admin')),
  nombre text not null default '' check (char_length(nombre) <= 80),
  apellido text not null default '' check (char_length(apellido) <= 80),
  telefono text check (telefono is null or telefono ~ '^\+?[0-9]{8,15}$'),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

-- Familias de turno: Fútbol 5, Fútbol 7, Pádel, Tenis, Lavadero de autos, etc.
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nombre text not null check (char_length(nombre) between 2 and 60),
  descripcion text not null default '' check (char_length(descripcion) <= 300),
  icono text not null default 'servicio' check (char_length(icono) between 1 and 40),
  orden smallint not null default 0,
  activa boolean not null default true,
  creado_en timestamptz not null default now()
);

-- Complejos y locales. Nacen 'pendiente' y los activa la administración.
create table public.venues (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (char_length(slug) between 3 and 60 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nombre text not null check (char_length(nombre) between 2 and 80),
  descripcion text not null default '' check (char_length(descripcion) <= 1000),
  direccion text not null check (char_length(direccion) between 3 and 160),
  ciudad text not null default 'Rafaela' check (char_length(ciudad) between 2 and 80),
  provincia text not null default 'Santa Fe' check (char_length(provincia) between 2 and 80),
  latitud numeric(9, 6) check (latitud between -90 and 90),
  longitud numeric(9, 6) check (longitud between -180 and 180),
  check ((latitud is null) = (longitud is null)),
  whatsapp text check (whatsapp is null or whatsapp ~ '^\+[1-9][0-9]{7,14}$'),
  fotos text[] not null default '{}' check (cardinality(fotos) <= 12),
  amenities jsonb not null default '{}'::jsonb check (jsonb_typeof(amenities) = 'object'),
  sena_porcentaje smallint not null default 0 check (sena_porcentaje between 0 and 100),
  cancelacion_horas smallint not null default 24 check (cancelacion_horas between 0 and 720),
  politica_cancelacion text not null default '' check (char_length(politica_cancelacion) <= 500),
  zona_horaria text not null default 'America/Argentina/Buenos_Aires'
    check (char_length(zona_horaria) between 3 and 64),
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'activo', 'suspendido', 'archivado')),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

-- Quién administra cada local. Un local tiene al menos un titular (lo garantiza crear_local).
create table public.venue_members (
  venue_id uuid not null references public.venues (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  rol text not null check (rol in ('owner', 'staff')),
  creado_en timestamptz not null default now(),
  primary key (venue_id, user_id)
);
create index venue_members_user_idx on public.venue_members (user_id);

-- Datos de cobro del local. Sólo referencias públicas de la cuenta conectada.
-- Los tokens de proveedor NO se guardan acá (ver docs/ESTADO.md, pendiente de Vault o de una Edge Function).
create table public.venue_payment_accounts (
  venue_id uuid primary key references public.venues (id) on delete cascade,
  proveedor text not null check (proveedor in ('mercado_pago', 'transferencia', 'efectivo')),
  cuenta_referencia text check (cuenta_referencia is null or char_length(cuenta_referencia) <= 120),
  actualizado_en timestamptz not null default now()
);

-- Canchas, boxes o puestos dentro de un local.
create table public.resources (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues (id) on delete cascade,
  category_id uuid not null references public.categories (id),
  nombre text not null check (char_length(nombre) between 1 and 60),
  precio_base_centavos bigint not null check (precio_base_centavos >= 0),
  duracion_minutos smallint not null
    check (duracion_minutos between 30 and 240 and duracion_minutos % 15 = 0),
  techada boolean not null default false,
  superficie text check (superficie in (
    'cesped_sintetico', 'cesped_natural', 'cemento', 'arcilla', 'polvo_ladrillo', 'parquet', 'cristal', 'otra'
  )),
  caracteristicas jsonb not null default '{}'::jsonb check (jsonb_typeof(caracteristicas) = 'object'),
  orden smallint not null default 0,
  activo boolean not null default true,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  unique (venue_id, nombre),
  unique (id, venue_id)
);
create index resources_venue_idx on public.resources (venue_id);
create index resources_category_idx on public.resources (category_id);

-- Horario de apertura por día. dia_semana sigue extract(dow): 0 = domingo ... 6 = sábado.
-- Un día puede tener varios tramos (horario cortado), pero no pueden superponerse.
create table public.operating_hours (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues (id) on delete cascade,
  dia_semana smallint not null check (dia_semana between 0 and 6),
  abre_min smallint not null check (abre_min between 0 and 1439),
  cierra_min smallint not null check (cierra_min between 1 and 1440),
  check (cierra_min > abre_min),
  constraint horarios_sin_solapar
    exclude using gist (venue_id with =, dia_semana with =, int4range(abre_min, cierra_min) with &&)
);

-- Tarifas dinámicas. Se elige la regla de mayor prioridad que cumpla día, franja y vigencia.
-- Sin regla aplicable, rige resources.precio_base_centavos.
create table public.pricing_rules (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues (id) on delete cascade,
  resource_id uuid,
  etiqueta text not null check (char_length(etiqueta) between 2 and 60),
  dias_semana smallint[] check (
    dias_semana is null
    or (cardinality(dias_semana) between 1 and 7 and dias_semana <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[])
  ),
  desde_min smallint not null check (desde_min between 0 and 1439),
  hasta_min smallint not null check (hasta_min between 1 and 1440),
  check (hasta_min > desde_min),
  precio_centavos bigint not null check (precio_centavos >= 0),
  prioridad smallint not null default 0,
  vigente_desde date,
  vigente_hasta date,
  check (vigente_hasta is null or vigente_desde is null or vigente_hasta >= vigente_desde),
  activa boolean not null default true,
  creado_en timestamptz not null default now(),
  foreign key (resource_id, venue_id) references public.resources (id, venue_id) on delete cascade
);
create index pricing_rules_venue_idx on public.pricing_rules (venue_id);

-- Bloqueos: lluvia, mantenimiento, torneo. resource_id nulo bloquea todo el local.
create table public.venue_blocks (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues (id) on delete cascade,
  resource_id uuid,
  motivo text not null check (motivo in ('lluvia', 'mantenimiento', 'torneo', 'cierre_temporal', 'otro')),
  detalle text not null default '' check (char_length(detalle) <= 300),
  inicia_en timestamptz not null,
  termina_en timestamptz not null,
  creado_por uuid references public.profiles (id) on delete set null,
  creado_en timestamptz not null default now(),
  check (termina_en > inicia_en),
  foreign key (resource_id, venue_id) references public.resources (id, venue_id) on delete cascade
);
create index venue_blocks_venue_rango_idx
  on public.venue_blocks using gist (venue_id, tstzrange(inicia_en, termina_en, '[)'));

-- Turnos fijos semanales. Cada ocurrencia se materializa como una fila de bookings,
-- así el solapamiento se valida en un único lugar.
create table public.recurring_bookings (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues (id) on delete cascade,
  resource_id uuid not null,
  customer_id uuid references public.profiles (id) on delete set null,
  dia_semana smallint not null check (dia_semana between 0 and 6),
  inicio_min smallint not null check (inicio_min between 0 and 1439),
  fin_min smallint not null check (fin_min between 1 and 1440),
  check (fin_min > inicio_min),
  nombre_cliente text not null check (char_length(nombre_cliente) between 1 and 80),
  telefono text not null check (telefono ~ '^\+?[0-9]{8,15}$'),
  fecha_inicio date not null,
  fecha_fin date,
  estado text not null default 'activa' check (estado in ('activa', 'pausada', 'cancelada')),
  creado_en timestamptz not null default now(),
  check (fecha_fin is null or fecha_fin >= fecha_inicio),
  foreign key (resource_id, venue_id) references public.resources (id, venue_id) on delete cascade,
  constraint turnos_fijos_sin_solapar
    exclude using gist (resource_id with =, dia_semana with =, int4range(inicio_min, fin_min) with &&)
    where (estado = 'activa')
);

-- Reservas. Un turno ocupado no puede repetirse en el mismo recurso: lo impide la restricción de exclusión.
-- 'pending_payment' bloquea el turno hasta expires_at (bloqueo temporal). Las reservas vencidas se liberan
-- al crear otra en el mismo recurso y por el job de pg_cron (expirar_reservas_pendientes).
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  venue_id uuid not null references public.venues (id) on delete cascade,
  resource_id uuid not null,
  customer_id uuid references public.profiles (id) on delete set null,
  contacto_nombre text check (contacto_nombre is null or char_length(contacto_nombre) <= 80),
  contacto_telefono text check (contacto_telefono is null or contacto_telefono ~ '^\+?[0-9]{8,15}$'),
  contacto_email text check (contacto_email is null or contacto_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  inicia_en timestamptz not null,
  termina_en timestamptz not null,
  estado text not null default 'confirmed'
    check (estado in ('pending_payment', 'confirmed', 'completed', 'cancelled', 'no_show')),
  monto_total_centavos bigint not null check (monto_total_centavos >= 0),
  monto_sena_centavos bigint not null default 0,
  sena_cobrada_en timestamptz,
  metodo_pago text check (metodo_pago in ('efectivo', 'transferencia', 'mercado_pago', 'tarjeta')),
  notas text check (notas is null or char_length(notas) <= 500),
  expires_at timestamptz,
  recurring_booking_id uuid references public.recurring_bookings (id) on delete set null,
  motivo_cancelacion text check (motivo_cancelacion is null or char_length(motivo_cancelacion) <= 200),
  cancelado_en timestamptz,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  check (termina_en > inicia_en),
  check (monto_sena_centavos >= 0 and monto_sena_centavos <= monto_total_centavos),
  check (customer_id is not null or contacto_telefono is not null),
  check (estado <> 'pending_payment' or expires_at is not null),
  check ((estado = 'cancelled') = (cancelado_en is not null)),
  foreign key (resource_id, venue_id) references public.resources (id, venue_id),
  unique (id, venue_id),
  constraint reservas_sin_solapar
    exclude using gist (resource_id with =, tstzrange(inicia_en, termina_en, '[)') with &&)
    where (estado in ('pending_payment', 'confirmed', 'completed'))
);
create index bookings_venue_inicio_idx on public.bookings (venue_id, inicia_en);
create index bookings_customer_idx on public.bookings (customer_id, inicia_en);
create index bookings_recurring_idx on public.bookings (recurring_booking_id);

-- Movimientos de caja del local: cobro del saldo de una reserva y venta de extras o buffet.
create table public.pos_transactions (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues (id) on delete cascade,
  booking_id uuid,
  tipo text not null check (tipo in ('cobro_saldo', 'venta_extra')),
  concepto text not null check (char_length(concepto) between 1 and 120),
  monto_centavos bigint not null check (monto_centavos > 0),
  metodo_pago text not null check (metodo_pago in ('efectivo', 'transferencia', 'mercado_pago', 'tarjeta')),
  registrado_por uuid references public.profiles (id) on delete set null,
  creado_en timestamptz not null default now(),
  check (tipo <> 'cobro_saldo' or booking_id is not null),
  foreign key (booking_id, venue_id) references public.bookings (id, venue_id)
);
create index pos_transactions_venue_idx on public.pos_transactions (venue_id, creado_en);
create index pos_transactions_booking_idx on public.pos_transactions (booking_id);

-- Calificaciones. Sólo se crean sobre una reserva 'completed' del propio cliente (lo valida calificar_reserva).
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null,
  venue_id uuid not null references public.venues (id) on delete cascade,
  customer_id uuid not null references public.profiles (id) on delete cascade,
  puntaje smallint not null check (puntaje between 1 and 5),
  comentario text check (comentario is null or char_length(comentario) <= 500),
  creado_en timestamptz not null default now(),
  unique (booking_id),
  foreign key (booking_id, venue_id) references public.bookings (id, venue_id)
);
create index reviews_venue_idx on public.reviews (venue_id);

-- ---------------------------------------------------------------------------------------------
-- Funciones de permisos (en privado). Se usan en las políticas RLS y en las RPC.
-- ---------------------------------------------------------------------------------------------
create or replace function privado.es_super_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.rol = 'super_admin'
  );
$$;

create or replace function privado.es_miembro(p_venue_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.venue_members m
    where m.venue_id = p_venue_id and m.user_id = (select auth.uid())
  );
$$;

create or replace function privado.es_titular(p_venue_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.venue_members m
    where m.venue_id = p_venue_id and m.user_id = (select auth.uid()) and m.rol = 'owner'
  );
$$;

-- Un local es visible para cualquiera si está activo; para su equipo y la administración, siempre.
create or replace function privado.local_visible(p_venue_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.venues v
    where v.id = p_venue_id
      and (v.estado = 'activo' or privado.es_miembro(v.id) or privado.es_super_admin())
  );
$$;

-- Perfil nuevo al registrarse. Corre como dueño de la función; nunca lo invoca un cliente.
create or replace function privado.crear_perfil_nuevo_usuario()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, nombre)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'nombre', ''), 80))
  on conflict (id) do nothing;
  return new;
end;
$$;

create or replace function privado.tocar_actualizado()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.actualizado_en := now();
  return new;
end;
$$;

create trigger al_registrarse_usuario
  after insert on auth.users
  for each row execute function privado.crear_perfil_nuevo_usuario();

create trigger tocar_profiles before update on public.profiles
  for each row execute function privado.tocar_actualizado();
create trigger tocar_venues before update on public.venues
  for each row execute function privado.tocar_actualizado();
create trigger tocar_resources before update on public.resources
  for each row execute function privado.tocar_actualizado();
create trigger tocar_bookings before update on public.bookings
  for each row execute function privado.tocar_actualizado();

-- ---------------------------------------------------------------------------------------------
-- Permisos de tabla: se parte de cero y se abre sólo lo que cada rol necesita leer.
-- Las escrituras no tienen grant: sólo pasan por RPC.
-- ---------------------------------------------------------------------------------------------
revoke all on public.profiles, public.categories, public.venues, public.venue_members,
  public.venue_payment_accounts, public.resources, public.operating_hours, public.pricing_rules,
  public.venue_blocks, public.recurring_bookings, public.bookings, public.pos_transactions,
  public.reviews from public, anon, authenticated;

grant select on public.profiles to authenticated;
grant update (nombre, apellido, telefono) on public.profiles to authenticated;
grant select on public.categories to anon, authenticated;
grant select on public.venues to anon, authenticated;
grant select on public.venue_members to authenticated;
grant select on public.venue_payment_accounts to authenticated;
grant select on public.resources to anon, authenticated;
grant select on public.operating_hours to anon, authenticated;
grant select on public.pricing_rules to anon, authenticated;
grant select on public.venue_blocks to anon, authenticated;
grant select on public.recurring_bookings to authenticated;
grant select on public.bookings to authenticated;
grant select on public.pos_transactions to authenticated;
grant select on public.reviews to authenticated;

-- ---------------------------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.venues enable row level security;
alter table public.venue_members enable row level security;
alter table public.venue_payment_accounts enable row level security;
alter table public.resources enable row level security;
alter table public.operating_hours enable row level security;
alter table public.pricing_rules enable row level security;
alter table public.venue_blocks enable row level security;
alter table public.recurring_bookings enable row level security;
alter table public.bookings enable row level security;
alter table public.pos_transactions enable row level security;
alter table public.reviews enable row level security;

create policy "perfil propio o administración" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or privado.es_super_admin());
create policy "editar perfil propio" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "categorias activas" on public.categories for select to anon, authenticated
  using (activa or privado.es_super_admin());

create policy "locales visibles" on public.venues for select to anon, authenticated
  using (privado.local_visible(id));

create policy "equipo visible" on public.venue_members for select to authenticated
  using (user_id = (select auth.uid()) or privado.es_miembro(venue_id) or privado.es_super_admin());

create policy "cuenta de cobro solo titular" on public.venue_payment_accounts for select to authenticated
  using (privado.es_titular(venue_id) or privado.es_super_admin());

create policy "recursos visibles" on public.resources for select to anon, authenticated
  using (privado.local_visible(venue_id) and (activo or privado.es_miembro(venue_id) or privado.es_super_admin()));

create policy "horarios visibles" on public.operating_hours for select to anon, authenticated
  using (privado.local_visible(venue_id));

create policy "tarifas visibles" on public.pricing_rules for select to anon, authenticated
  using (privado.local_visible(venue_id));

create policy "bloqueos visibles" on public.venue_blocks for select to anon, authenticated
  using (privado.local_visible(venue_id));

create policy "turnos fijos propios o del local" on public.recurring_bookings for select to authenticated
  using (customer_id = (select auth.uid()) or privado.es_miembro(venue_id) or privado.es_super_admin());

create policy "reservas propias o del local" on public.bookings for select to authenticated
  using (customer_id = (select auth.uid()) or privado.es_miembro(venue_id) or privado.es_super_admin());

create policy "caja solo equipo del local" on public.pos_transactions for select to authenticated
  using (privado.es_miembro(venue_id) or privado.es_super_admin());

create policy "reseñas propias o del local" on public.reviews for select to authenticated
  using (customer_id = (select auth.uid()) or privado.es_miembro(venue_id) or privado.es_super_admin());

-- Los helpers de privado se ejecutan como el rol que consulta (políticas y RPC), así que necesitan EXECUTE.
revoke all on all functions in schema privado from public;
grant execute on all functions in schema privado to anon, authenticated;
