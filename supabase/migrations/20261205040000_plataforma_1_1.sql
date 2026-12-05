-- Fase 1.1 · ciudades, planes, auditoría, notificaciones, CRM y búsqueda por amenities.
-- Requiere 20261205030000_hold_pagos_extras.sql.

-- ---------------------------------------------------------------------------------------------
-- 1. Ciudades (reemplazan el texto libre de venues.ciudad / provincia)
-- ---------------------------------------------------------------------------------------------
create table public.cities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nombre text not null check (char_length(nombre) between 2 and 80),
  provincia text not null default 'Santa Fe' check (char_length(provincia) between 2 and 80),
  activa boolean not null default true,
  creado_en timestamptz not null default now()
);
alter table public.cities enable row level security;
revoke all on public.cities from public, anon, authenticated;
grant select on public.cities to anon, authenticated;
create policy "ciudades activas visibles" on public.cities for select to anon, authenticated using (activa);

insert into public.cities (slug, nombre, provincia) values ('rafaela', 'Rafaela', 'Santa Fe')
on conflict (slug) do nothing;

alter table public.venues add column ciudad_id uuid references public.cities (id);
update public.venues v
   set ciudad_id = c.id
  from public.cities c
 where lower(c.nombre) = lower(v.ciudad);
update public.venues set ciudad_id = (select id from public.cities where slug = 'rafaela') where ciudad_id is null;
alter table public.venues alter column ciudad_id set not null;
alter table public.venues drop column ciudad;
alter table public.venues drop column provincia;
create index venues_ciudad_idx on public.venues (ciudad_id);

-- Búsqueda por amenities (jsonb objeto, p. ej. {"vestuarios": true, "estacionamiento": true}).
create index venues_amenities_gin on public.venues using gin (amenities jsonb_path_ops);

-- crear_local recibe el nombre de la ciudad y la resuelve contra el catálogo.
drop function if exists public.crear_local(text, text, text, text, text, text);
create or replace function public.crear_local(
  p_nombre text,
  p_slug text,
  p_direccion text,
  p_whatsapp text default null,
  p_ciudad text default 'Rafaela',
  p_zona_horaria text default 'America/Argentina/Buenos_Aires'
)
returns public.venues
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_ciudad uuid;
  v public.venues;
begin
  if v_uid is null then
    raise exception 'sesion_requerida' using errcode = '42501';
  end if;
  if not exists (select 1 from pg_timezone_names where name = p_zona_horaria) then
    raise exception 'zona_horaria_invalida' using errcode = 'P0001';
  end if;
  select c.id into v_ciudad from public.cities c
   where lower(c.nombre) = lower(btrim(coalesce(p_ciudad, ''))) and c.activa;
  if not found then
    raise exception 'ciudad_no_disponible' using errcode = 'P0001';
  end if;

  begin
    insert into public.venues (nombre, slug, direccion, ciudad_id, whatsapp, zona_horaria, estado)
    values (btrim(p_nombre), lower(btrim(p_slug)), btrim(p_direccion), v_ciudad,
            nullif(btrim(coalesce(p_whatsapp, '')), ''), p_zona_horaria, 'pendiente')
    returning * into v;
  exception when unique_violation then
    raise exception 'slug_en_uso' using errcode = 'P0001';
  end;

  insert into public.venue_members (venue_id, user_id, rol) values (v.id, v_uid, 'owner');
  update public.profiles set rol = 'merchant_owner' where id = v_uid and rol = 'customer';
  return v;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 2. Categorías administrables por super_admin
-- ---------------------------------------------------------------------------------------------
create or replace function public.guardar_categoria(
  p_id uuid,
  p_slug text,
  p_nombre text,
  p_descripcion text default '',
  p_icono text default 'servicio',
  p_orden smallint default 0,
  p_activa boolean default true
)
returns public.categories
language plpgsql security definer set search_path = '' as $$
declare
  c public.categories;
begin
  if not privado.es_super_admin() then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  if p_id is null then
    insert into public.categories (slug, nombre, descripcion, icono, orden, activa)
    values (lower(btrim(p_slug)), btrim(p_nombre), coalesce(p_descripcion, ''), coalesce(p_icono, 'servicio'),
            coalesce(p_orden, 0), coalesce(p_activa, true))
    returning * into c;
  else
    update public.categories
       set slug = lower(btrim(p_slug)), nombre = btrim(p_nombre), descripcion = coalesce(p_descripcion, ''),
           icono = coalesce(p_icono, 'servicio'), orden = coalesce(p_orden, 0), activa = coalesce(p_activa, true)
     where id = p_id
    returning * into c;
    if not found then
      raise exception 'categoria_no_encontrada' using errcode = 'P0002';
    end if;
  end if;
  return c;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 3. Planes, suscripciones y comisiones (solo super_admin escribe)
-- ---------------------------------------------------------------------------------------------
create table public.plans (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique check (codigo ~ '^[a-z0-9_]{2,30}$'),
  nombre text not null check (char_length(nombre) between 2 and 60),
  precio_mensual_centavos bigint not null check (precio_mensual_centavos >= 0),
  max_recursos integer not null check (max_recursos > 0),
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);

create table public.venue_subscriptions (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues (id) on delete cascade,
  plan_id uuid not null references public.plans (id) on delete restrict,
  estado text not null default 'activa' check (estado in ('activa', 'pausada', 'cancelada')),
  inicia_en timestamptz not null default now(),
  fin_en timestamptz,
  creado_en timestamptz not null default now(),
  check (fin_en is null or fin_en > inicia_en)
);
create unique index venue_subscriptions_una_activa on public.venue_subscriptions (venue_id) where estado = 'activa';

create table public.commission_rules (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans (id) on delete cascade,
  porcentaje smallint not null check (porcentaje between 0 and 100),
  vigente_desde timestamptz not null default now(),
  creado_por uuid references public.profiles (id) on delete set null,
  creado_en timestamptz not null default now()
);
create index commission_rules_plan_idx on public.commission_rules (plan_id, vigente_desde desc);

alter table public.plans enable row level security;
alter table public.venue_subscriptions enable row level security;
alter table public.commission_rules enable row level security;
revoke all on public.plans from public, anon, authenticated;
revoke all on public.venue_subscriptions from public, anon, authenticated;
revoke all on public.commission_rules from public, anon, authenticated;
grant select on public.plans to authenticated;
grant select on public.venue_subscriptions to authenticated;
grant select on public.commission_rules to authenticated;
create policy "planes activos visibles" on public.plans for select to authenticated using (activo or privado.es_super_admin());
create policy "suscripcion visible al equipo" on public.venue_subscriptions for select to authenticated
  using (privado.es_miembro(venue_id) or privado.es_super_admin());
create policy "comisiones solo plataforma" on public.commission_rules for select to authenticated
  using (privado.es_super_admin());

create or replace function public.guardar_plan(
  p_codigo text,
  p_nombre text,
  p_precio_mensual_centavos bigint,
  p_max_recursos integer,
  p_activo boolean default true
)
returns public.plans
language plpgsql security definer set search_path = '' as $$
declare
  p public.plans;
begin
  if not privado.es_super_admin() then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  insert into public.plans (codigo, nombre, precio_mensual_centavos, max_recursos, activo)
  values (lower(btrim(p_codigo)), btrim(p_nombre), p_precio_mensual_centavos, p_max_recursos, coalesce(p_activo, true))
  on conflict (codigo) do update
    set nombre = excluded.nombre, precio_mensual_centavos = excluded.precio_mensual_centavos,
        max_recursos = excluded.max_recursos, activo = excluded.activo
  returning * into p;
  return p;
end;
$$;

-- Cambia el plan vigente del local: cierra la suscripción activa y abre una nueva.
create or replace function public.cambiar_suscripcion(p_venue_id uuid, p_plan_codigo text)
returns public.venue_subscriptions
language plpgsql security definer set search_path = '' as $$
declare
  p public.plans;
  s public.venue_subscriptions;
begin
  if not privado.es_super_admin() then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  select * into p from public.plans where codigo = lower(btrim(p_plan_codigo)) and activo;
  if not found then
    raise exception 'plan_no_disponible' using errcode = 'P0001';
  end if;
  update public.venue_subscriptions
     set estado = 'cancelada', fin_en = now()
   where venue_id = p_venue_id and estado = 'activa';
  insert into public.venue_subscriptions (venue_id, plan_id)
  values (p_venue_id, p.id)
  returning * into s;
  return s;
end;
$$;

create or replace function public.guardar_comision(p_plan_codigo text, p_porcentaje smallint)
returns public.commission_rules
language plpgsql security definer set search_path = '' as $$
declare
  p public.plans;
  r public.commission_rules;
begin
  if not privado.es_super_admin() then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  select * into p from public.plans where codigo = lower(btrim(p_plan_codigo));
  if not found then
    raise exception 'plan_no_disponible' using errcode = 'P0001';
  end if;
  insert into public.commission_rules (plan_id, porcentaje, creado_por)
  values (p.id, p_porcentaje, (select auth.uid()))
  returning * into r;
  return r;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 4. Auditoría global. Se alimenta desde triggers sobre las tablas sensibles: cualquier escritura,
--    venga de una RPC o de service_role, queda registrada con quién, qué, cuándo y sobre qué.
-- ---------------------------------------------------------------------------------------------
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor uuid,
  venue_id uuid references public.venues (id) on delete set null,
  accion text not null check (char_length(accion) between 1 and 40),
  tabla text not null check (char_length(tabla) between 1 and 60),
  registro_id text not null,
  detalle jsonb not null default '{}'::jsonb check (jsonb_typeof(detalle) = 'object'),
  creado_en timestamptz not null default now()
);
create index audit_log_venue_idx on public.audit_log (venue_id, creado_en desc);
alter table public.audit_log enable row level security;
revoke all on public.audit_log from public, anon, authenticated;
grant select on public.audit_log to authenticated;
create policy "auditoria: plataforma y titular del local" on public.audit_log for select to authenticated
  using (privado.es_super_admin() or (venue_id is not null and privado.es_titular(venue_id)));

create or replace function privado.auditar()
returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_venue uuid;
  v_id text;
  v_accion text;
  v_detalle jsonb;
  v_estado_nuevo text;
begin
  if tg_table_name = 'bookings' then
    if tg_op = 'UPDATE' and old.estado is not distinct from new.estado then
      return new;
    end if;
    v_venue := new.venue_id; v_id := new.id::text;
    v_accion := case when tg_op = 'INSERT' then 'crear' else 'cambiar_estado' end;
    v_detalle := jsonb_build_object('estado', new.estado, 'monto_total_centavos', new.monto_total_centavos);
    if tg_op = 'UPDATE' then v_detalle := v_detalle || jsonb_build_object('estado_anterior', old.estado); end if;
  elsif tg_table_name = 'venues' then
    if tg_op = 'UPDATE' and old.estado is not distinct from new.estado then
      return new;
    end if;
    v_venue := new.id; v_id := new.id::text;
    v_accion := 'cambiar_estado';
    v_detalle := jsonb_build_object('estado', new.estado);
  elsif tg_table_name = 'venue_extras' then
    v_venue := new.venue_id; v_id := new.id::text;
    v_accion := case when tg_op = 'INSERT' then 'crear' else 'editar' end;
    v_detalle := jsonb_build_object('precio_centavos', new.precio_centavos, 'activo', new.activo);
  elsif tg_table_name = 'payments' then
    select b.venue_id into v_venue from public.bookings b where b.id = new.booking_id;
    v_id := new.id::text;
    v_accion := case when tg_op = 'INSERT' then 'registrar_pago' else 'actualizar_pago' end;
    v_estado_nuevo := new.estado;
    v_detalle := jsonb_build_object('estado', v_estado_nuevo, 'monto_centavos', new.monto_centavos);
  end if;

  insert into public.audit_log (actor, venue_id, accion, tabla, registro_id, detalle)
  values ((select auth.uid()), v_venue, v_accion, tg_table_name, v_id, v_detalle);
  return new;
end;
$$;

create trigger auditar_reservas after insert or update on public.bookings
  for each row execute function privado.auditar();
create trigger auditar_locales after update on public.venues
  for each row execute function privado.auditar();
create trigger auditar_extras after insert or update on public.venue_extras
  for each row execute function privado.auditar();
create trigger auditar_pagos after insert or update on public.payments
  for each row execute function privado.auditar();

-- ---------------------------------------------------------------------------------------------
-- 5. Outbox de notificaciones. Guarda la intención de avisar; el envío (email/WhatsApp) lo hace un
--    worker con service_role que reclama filas con reclamar_notificaciones().
-- ---------------------------------------------------------------------------------------------
create table public.notification_outbox (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  tipo text not null check (tipo in ('confirmacion', 'cancelacion', 'recordatorio_3h')),
  enviar_en timestamptz not null,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'en_proceso', 'enviado', 'error')),
  intentos integer not null default 0 check (intentos >= 0),
  reclamado_en timestamptz,
  creado_en timestamptz not null default now(),
  unique (booking_id, tipo)
);
create index notification_outbox_pendientes_idx on public.notification_outbox (enviar_en) where estado = 'pendiente';

alter table public.notification_outbox enable row level security;
revoke all on public.notification_outbox from public, anon, authenticated;
grant select on public.notification_outbox to authenticated;
create policy "avisos visibles al equipo del local" on public.notification_outbox for select to authenticated
  using (exists (select 1 from public.bookings b where b.id = notification_outbox.booking_id and privado.es_miembro(b.venue_id)));

create or replace function privado.encolar_notificaciones()
returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.estado = 'confirmed' and (tg_op = 'INSERT' or old.estado <> 'confirmed') then
    insert into public.notification_outbox (booking_id, tipo, enviar_en)
    values (new.id, 'confirmacion', now())
    on conflict (booking_id, tipo) do nothing;
    if new.inicia_en - interval '3 hours' > now() then
      insert into public.notification_outbox (booking_id, tipo, enviar_en)
      values (new.id, 'recordatorio_3h', new.inicia_en - interval '3 hours')
      on conflict (booking_id, tipo) do nothing;
    end if;
  -- Un hold que vence sin confirmar no avisa: el cliente nunca recibió confirmación.
  elsif new.estado = 'cancelled' and tg_op = 'UPDATE' and old.estado in ('confirmed', 'pending_payment') then
    insert into public.notification_outbox (booking_id, tipo, enviar_en)
    values (new.id, 'cancelacion', now())
    on conflict (booking_id, tipo) do nothing;
  end if;
  return new;
end;
$$;

create trigger encolar_avisos after insert or update of estado on public.bookings
  for each row execute function privado.encolar_notificaciones();

create or replace function public.reclamar_notificaciones(p_lote integer default 20)
returns setof public.notification_outbox
language sql security definer set search_path = '' as $$
  update public.notification_outbox o
     set estado = 'en_proceso', intentos = o.intentos + 1, reclamado_en = now()
   where o.id in (
     select n.id from public.notification_outbox n
      where n.estado = 'pendiente' and n.enviar_en <= now()
      order by n.enviar_en
      limit greatest(1, least(coalesce(p_lote, 20), 100))
      for update skip locked
   )
  returning o.*;
$$;

create or replace function public.marcar_notificacion(p_id uuid, p_estado text)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_estado not in ('enviado', 'error') then
    raise exception 'estado_invalido' using errcode = 'P0001';
  end if;
  update public.notification_outbox set estado = p_estado where id = p_id;
end;
$$;

-- Un worker que murió con un aviso en_proceso no lo deja trabado: vuelve a pendiente tras 10 minutos.
create or replace function privado.liberar_notificaciones_colgadas()
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  n integer;
begin
  with x as (
    update public.notification_outbox
       set estado = 'pendiente'
     where estado = 'en_proceso' and reclamado_en < now() - interval '10 minutes'
    returning 1
  )
  select count(*) into n from x;
  return n;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 6. CRM de clientes por local. Solo el equipo del local (o la plataforma).
-- ---------------------------------------------------------------------------------------------
create or replace function public.crm_clientes_local(p_venue_id uuid, p_umbral_no_show integer default 2)
returns table (
  clave text,
  nombre text,
  reservas integer,
  no_shows integer,
  ultima_reserva timestamptz,
  alerta boolean
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.puede_administrar(p_venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  return query
    select coalesce(b.customer_id::text, b.contacto_telefono),
           max(b.contacto_nombre),
           count(*)::integer,
           (count(*) filter (where b.estado = 'no_show'))::integer,
           max(b.inicia_en),
           count(*) filter (where b.estado = 'no_show') >= greatest(coalesce(p_umbral_no_show, 2), 1)
      from public.bookings b
     where b.venue_id = p_venue_id
       and b.estado not in ('hold', 'cancelled')
     group by 1
     order by 4 desc, 3 desc, 5 desc;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 7. Permisos de las funciones nuevas
-- ---------------------------------------------------------------------------------------------
revoke all on function public.guardar_categoria(uuid, text, text, text, text, smallint, boolean) from public, anon, authenticated;
revoke all on function public.guardar_plan(text, text, bigint, integer, boolean) from public, anon, authenticated;
revoke all on function public.cambiar_suscripcion(uuid, text) from public, anon, authenticated;
revoke all on function public.guardar_comision(text, smallint) from public, anon, authenticated;
revoke all on function public.reclamar_notificaciones(integer) from public, anon, authenticated;
revoke all on function public.marcar_notificacion(uuid, text) from public, anon, authenticated;
revoke all on function privado.liberar_notificaciones_colgadas() from public, anon, authenticated;
revoke all on function public.crm_clientes_local(uuid, integer) from public, anon, authenticated;
revoke all on function public.crear_local(text, text, text, text, text, text) from public, anon, authenticated;

grant execute on function public.guardar_categoria(uuid, text, text, text, text, smallint, boolean) to authenticated;
grant execute on function public.guardar_plan(text, text, bigint, integer, boolean) to authenticated;
grant execute on function public.cambiar_suscripcion(uuid, text) to authenticated;
grant execute on function public.guardar_comision(text, smallint) to authenticated;
grant execute on function public.reclamar_notificaciones(integer) to service_role;
grant execute on function public.marcar_notificacion(uuid, text) to service_role;
grant execute on function public.crm_clientes_local(uuid, integer) to authenticated;
grant execute on function public.crear_local(text, text, text, text, text, text) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 8. Jobs de pg_cron (solo si la extensión existe en el proyecto)
-- ---------------------------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(j.jobname) from cron.job j where j.jobname = 'tuki-outbox-colgadas';
    perform cron.schedule('tuki-outbox-colgadas', '*/5 * * * *', 'select privado.liberar_notificaciones_colgadas()');
  end if;
end $$;
