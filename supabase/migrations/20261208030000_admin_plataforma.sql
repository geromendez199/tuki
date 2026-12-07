-- Panel de administración de la plataforma (/admin).
-- Solo admin_general (plataforma_roles). Cada RPC valida privado.es_super_admin() y registra en audit_log.
-- Nada de esto depende del cliente: los errores de negocio salen como código en el mensaje.

-- ---------------------------------------------------------------------------
-- Helper interno: corta si quien llama no es admin_general.
-- ---------------------------------------------------------------------------
create or replace function privado.exigir_admin_general()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not privado.es_super_admin() then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
end;
$$;

revoke all on function privado.exigir_admin_general() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- ¿Soy admin_general? La app lo usa para mostrar el enlace "Admin Tuki". No habilita nada por sí solo.
-- ---------------------------------------------------------------------------
create or replace function public.admin_soy_admin_general()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select privado.es_super_admin();
$$;

revoke all on function public.admin_soy_admin_general() from public, anon;
grant execute on function public.admin_soy_admin_general() to authenticated;

-- ---------------------------------------------------------------------------
-- Resumen: locales por estado, canchas activas, reservas de hoy y del mes, por ciudad.
-- "Hoy" y "mes" se calculan en la zona horaria de cada ciudad.
-- ---------------------------------------------------------------------------
create or replace function public.admin_resumen_plataforma()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  r jsonb;
begin
  perform privado.exigir_admin_general();

  with ciudades as (
    select
      c.id,
      c.nombre,
      c.pais,
      c.zona_horaria,
      (select count(*) from public.venues v where v.ciudad_id = c.id) as locales,
      (select count(*) from public.venues v where v.ciudad_id = c.id and v.estado = 'activo') as locales_activos,
      (select count(*) from public.resources r join public.venues v on v.id = r.venue_id
         where v.ciudad_id = c.id and r.activo) as canchas_activas,
      (select count(*) from public.bookings b join public.venues v on v.id = b.venue_id
         where v.ciudad_id = c.id
           and b.estado in ('pending_payment', 'confirmed', 'completed')
           and (b.inicia_en at time zone c.zona_horaria)::date = (now() at time zone c.zona_horaria)::date) as reservas_hoy,
      (select count(*) from public.bookings b join public.venues v on v.id = b.venue_id
         where v.ciudad_id = c.id
           and b.estado in ('pending_payment', 'confirmed', 'completed')
           and date_trunc('month', b.inicia_en at time zone c.zona_horaria) = date_trunc('month', now() at time zone c.zona_horaria)) as reservas_mes
    from public.cities c
  )
  select jsonb_build_object(
    'locales', coalesce((select jsonb_object_agg(x.estado, x.n) from (select estado, count(*) as n from public.venues group by estado) x), '{}'::jsonb),
    'canchas_activas', (select count(*) from public.resources where activo),
    'reservas_hoy', (select coalesce(sum(reservas_hoy), 0) from ciudades),
    'reservas_mes', (select coalesce(sum(reservas_mes), 0) from ciudades),
    'ciudades', coalesce((select jsonb_agg(to_jsonb(ciudades) order by ciudades.nombre) from ciudades), '[]'::jsonb)
  ) into r;

  return r;
end;
$$;

revoke all on function public.admin_resumen_plataforma() from public, anon;
grant execute on function public.admin_resumen_plataforma() to authenticated;

-- ---------------------------------------------------------------------------
-- Ciudades: lista completa (incluidas las inactivas, que RLS oculta a los demás).
-- ---------------------------------------------------------------------------
create or replace function public.admin_listar_ciudades()
returns table (
  id uuid,
  slug text,
  nombre text,
  provincia text,
  pais text,
  moneda text,
  zona_horaria text,
  activa boolean,
  locales bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform privado.exigir_admin_general();
  return query
    select c.id, c.slug, c.nombre, c.provincia, c.pais, c.moneda, c.zona_horaria, c.activa,
           (select count(*) from public.venues v where v.ciudad_id = c.id)
      from public.cities c
     order by c.nombre;
end;
$$;

revoke all on function public.admin_listar_ciudades() from public, anon;
grant execute on function public.admin_listar_ciudades() to authenticated;

-- ---------------------------------------------------------------------------
-- Alta y edición de ciudad. País, moneda y zona horaria deben ser coherentes.
-- ---------------------------------------------------------------------------
create or replace function public.admin_guardar_ciudad(
  p_id uuid,
  p_slug text,
  p_nombre text,
  p_provincia text,
  p_pais text,
  p_moneda text,
  p_zona_horaria text,
  p_activa boolean
)
returns public.cities
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.cities;
  v_nombre text := btrim(coalesce(p_nombre, ''));
  v_provincia text := btrim(coalesce(p_provincia, ''));
  v_zona text := btrim(coalesce(p_zona_horaria, ''));
  v_moneda_esperada text;
begin
  perform privado.exigir_admin_general();

  if p_slug is null or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(p_slug) > 40 then
    raise exception 'slug_invalido' using errcode = 'P0001';
  end if;
  if char_length(v_nombre) < 2 or char_length(v_nombre) > 80 then
    raise exception 'nombre_invalido' using errcode = 'P0001';
  end if;
  if char_length(v_provincia) < 2 or char_length(v_provincia) > 80 then
    raise exception 'provincia_invalida' using errcode = 'P0001';
  end if;
  v_moneda_esperada := case p_pais when 'AR' then 'ARS' when 'ES' then 'EUR' else null end;
  if v_moneda_esperada is null then
    raise exception 'pais_invalido' using errcode = 'P0001';
  end if;
  if p_moneda is distinct from v_moneda_esperada then
    raise exception 'moneda_invalida' using errcode = 'P0001';
  end if;
  if not exists (select 1 from pg_catalog.pg_timezone_names t where t.name = v_zona) then
    raise exception 'zona_horaria_invalida' using errcode = 'P0001';
  end if;
  if p_activa is null then
    raise exception 'activa_invalida' using errcode = 'P0001';
  end if;

  begin
    if p_id is null then
      insert into public.cities (slug, nombre, provincia, pais, moneda, zona_horaria, activa)
      values (p_slug, v_nombre, v_provincia, p_pais, p_moneda, v_zona, p_activa)
      returning * into c;
    else
      update public.cities
         set slug = p_slug, nombre = v_nombre, provincia = v_provincia, pais = p_pais,
             moneda = p_moneda, zona_horaria = v_zona, activa = p_activa
       where id = p_id
       returning * into c;
      if not found then
        raise exception 'ciudad_inexistente' using errcode = 'P0001';
      end if;
    end if;
  exception when unique_violation then
    raise exception 'slug_en_uso' using errcode = 'P0001';
  end;

  perform privado.registrar_auditoria(null, 'guardar_ciudad', 'cities', c.id::text,
    jsonb_build_object('slug', c.slug, 'pais', c.pais, 'activa', c.activa));
  return c;
end;
$$;

revoke all on function public.admin_guardar_ciudad(uuid, text, text, text, text, text, text, boolean) from public, anon;
grant execute on function public.admin_guardar_ciudad(uuid, text, text, text, text, text, text, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- Locales: listado con filtros. Búsqueda por nombre o slug, estado y ciudad.
-- ---------------------------------------------------------------------------
create or replace function public.admin_listar_locales(
  p_busqueda text default null,
  p_estado text default null,
  p_ciudad_id uuid default null
)
returns table (
  id uuid,
  slug text,
  nombre text,
  estado text,
  ciudad_id uuid,
  ciudad text,
  pais text,
  canchas bigint,
  titulares bigint,
  creado_en timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_busqueda text := btrim(coalesce(p_busqueda, ''));
begin
  perform privado.exigir_admin_general();
  if p_estado is not null and p_estado not in ('pendiente', 'activo', 'suspendido', 'archivado') then
    raise exception 'estado_invalido' using errcode = 'P0001';
  end if;

  return query
    select v.id, v.slug, v.nombre, v.estado, v.ciudad_id, c.nombre, c.pais,
           (select count(*) from public.resources r where r.venue_id = v.id and r.activo),
           (select count(*) from public.venue_members m where m.venue_id = v.id and m.rol = 'owner'),
           v.creado_en
      from public.venues v
      join public.cities c on c.id = v.ciudad_id
     where (p_estado is null or v.estado = p_estado)
       and (p_ciudad_id is null or v.ciudad_id = p_ciudad_id)
       and (v_busqueda = '' or v.nombre ilike '%' || v_busqueda || '%' or v.slug ilike '%' || v_busqueda || '%')
     order by v.nombre
     limit 200;
end;
$$;

revoke all on function public.admin_listar_locales(text, text, uuid) from public, anon;
grant execute on function public.admin_listar_locales(text, text, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Estado del local: activar, pasar a pendiente o suspender (con motivo).
-- "archivado" lo administra Tuki fuera de este panel.
-- ---------------------------------------------------------------------------
create or replace function public.admin_cambiar_estado_local(
  p_venue_id uuid,
  p_estado text,
  p_motivo text default null
)
returns public.venues
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.venues;
  v_estado_anterior text;
  v_canchas int;
  v_horarios int;
  v_motivo text := btrim(coalesce(p_motivo, ''));
begin
  perform privado.exigir_admin_general();

  if p_estado not in ('pendiente', 'activo', 'suspendido') then
    raise exception 'estado_invalido' using errcode = 'P0001';
  end if;

  select * into v from public.venues where id = p_venue_id for update;
  if not found then
    raise exception 'local_inexistente' using errcode = 'P0001';
  end if;
  if v.estado = 'archivado' then
    raise exception 'estado_no_editable' using errcode = 'P0001';
  end if;
  if p_estado = 'suspendido' and char_length(v_motivo) < 5 then
    raise exception 'motivo_requerido' using errcode = 'P0001';
  end if;

  if p_estado = 'activo' then
    select count(*) into v_canchas from public.resources where venue_id = p_venue_id and activo;
    if v_canchas = 0 then
      raise exception 'sin_canchas' using errcode = 'P0001';
    end if;
    select count(*) into v_horarios from public.operating_hours where venue_id = p_venue_id;
    if v_horarios = 0 then
      raise exception 'sin_horarios' using errcode = 'P0001';
    end if;
  end if;

  v_estado_anterior := v.estado;
  update public.venues
     set estado = p_estado, actualizado_en = now()
   where id = p_venue_id
   returning * into v;

  perform privado.registrar_auditoria(p_venue_id, 'admin_cambiar_estado', 'venues', p_venue_id::text,
    jsonb_build_object('antes', v_estado_anterior, 'despues', p_estado, 'motivo', nullif(v_motivo, '')));
  return v;
end;
$$;

revoke all on function public.admin_cambiar_estado_local(uuid, text, text) from public, anon;
grant execute on function public.admin_cambiar_estado_local(uuid, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Datos del local: nombre, slug, ciudad (y su zona horaria) y seña.
-- Las reservas existentes conservan sus horarios; solo cambian los datos del local.
-- ---------------------------------------------------------------------------
create or replace function public.admin_editar_local(
  p_venue_id uuid,
  p_nombre text,
  p_slug text,
  p_ciudad_id uuid,
  p_sena_porcentaje integer
)
returns public.venues
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.venues;
  ciudad public.cities;
  v_nombre text := btrim(coalesce(p_nombre, ''));
  v_anterior jsonb;
begin
  perform privado.exigir_admin_general();

  if char_length(v_nombre) < 2 or char_length(v_nombre) > 80 then
    raise exception 'nombre_invalido' using errcode = 'P0001';
  end if;
  if p_slug is null or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(p_slug) < 3 or char_length(p_slug) > 60 then
    raise exception 'slug_invalido' using errcode = 'P0001';
  end if;
  -- integer (no smallint): PostgREST envía los números como integer y no hay cast implícito.
  if p_sena_porcentaje is null or p_sena_porcentaje < 0 or p_sena_porcentaje > 100 then
    raise exception 'sena_invalida' using errcode = 'P0001';
  end if;

  select * into ciudad from public.cities where id = p_ciudad_id and activa;
  if not found then
    raise exception 'ciudad_no_disponible' using errcode = 'P0001';
  end if;

  select * into v from public.venues where id = p_venue_id for update;
  if not found then
    raise exception 'local_inexistente' using errcode = 'P0001';
  end if;
  v_anterior := jsonb_build_object('nombre', v.nombre, 'slug', v.slug, 'ciudad_id', v.ciudad_id, 'sena', v.sena_porcentaje);

  begin
    update public.venues
       set nombre = v_nombre, slug = p_slug, ciudad_id = ciudad.id, zona_horaria = ciudad.zona_horaria,
           sena_porcentaje = p_sena_porcentaje::smallint, actualizado_en = now()
     where id = p_venue_id
     returning * into v;
  exception when unique_violation then
    raise exception 'slug_en_uso' using errcode = 'P0001';
  end;

  perform privado.registrar_auditoria(p_venue_id, 'admin_editar_local', 'venues', p_venue_id::text,
    jsonb_build_object('antes', v_anterior, 'despues', jsonb_build_object('nombre', v.nombre, 'slug', v.slug, 'ciudad_id', v.ciudad_id, 'sena', v.sena_porcentaje)));
  return v;
end;
$$;

revoke all on function public.admin_editar_local(uuid, text, text, uuid, integer) from public, anon;
grant execute on function public.admin_editar_local(uuid, text, text, uuid, integer) to authenticated;

-- ---------------------------------------------------------------------------
-- Reasigna la titularidad: la persona queda como titular y las demás titulares pasan a encargado.
-- Requiere que la persona ya tenga cuenta (profiles).
-- ---------------------------------------------------------------------------
create or replace function public.admin_reasignar_titular(p_venue_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_anteriores uuid[];
begin
  perform privado.exigir_admin_general();

  if not exists (select 1 from public.venues where id = p_venue_id) then
    raise exception 'local_inexistente' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'persona_sin_cuenta' using errcode = 'P0001';
  end if;

  select coalesce(array_agg(m.user_id), '{}') into v_anteriores
    from public.venue_members m
   where m.venue_id = p_venue_id and m.rol = 'owner' and m.user_id <> p_user_id;

  update public.venue_members
     set rol = 'staff'
   where venue_id = p_venue_id and rol = 'owner' and user_id <> p_user_id;

  insert into public.venue_members (venue_id, user_id, rol)
  values (p_venue_id, p_user_id, 'owner')
  on conflict (venue_id, user_id) do update set rol = 'owner';

  perform privado.registrar_auditoria(p_venue_id, 'admin_reasignar_titular', 'venue_members', p_venue_id::text,
    jsonb_build_object('nuevo_titular', p_user_id, 'titulares_anteriores', v_anteriores));
end;
$$;

revoke all on function public.admin_reasignar_titular(uuid, uuid) from public, anon;
grant execute on function public.admin_reasignar_titular(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Búsqueda por email (auth.users). Solo admin_general. No se guarda el email en la auditoría.
-- ---------------------------------------------------------------------------
create or replace function public.admin_buscar_persona_por_email(p_email text)
returns table (
  id uuid,
  nombre text,
  apellido text,
  dni text,
  creado_en timestamptz,
  es_admin_general boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_id uuid;
begin
  perform privado.exigir_admin_general();
  if char_length(v_email) < 5 then
    raise exception 'email_invalido' using errcode = 'P0001';
  end if;

  select u.id into v_id from auth.users u where lower(u.email) = v_email limit 1;

  perform privado.registrar_auditoria(null, 'admin_buscar_email', 'auth.users',
    coalesce(v_id::text, 'sin_resultado'), jsonb_build_object('resultado', v_id is not null));

  return query
    select p.id, p.nombre, p.apellido, p.dni, p.creado_en,
           exists (select 1 from public.plataforma_roles r where r.user_id = p.id and r.rol = 'admin_general')
      from public.profiles p
     where p.id = v_id;
end;
$$;

revoke all on function public.admin_buscar_persona_por_email(text) from public, anon;
grant execute on function public.admin_buscar_persona_por_email(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Locales que administra una cuenta, con su rol.
-- ---------------------------------------------------------------------------
create or replace function public.admin_locales_de_persona(p_user_id uuid)
returns table (
  venue_id uuid,
  nombre text,
  slug text,
  estado text,
  rol text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform privado.exigir_admin_general();
  return query
    select v.id, v.nombre, v.slug, v.estado, m.rol
      from public.venue_members m
      join public.venues v on v.id = m.venue_id
     where m.user_id = p_user_id
     order by v.nombre;
end;
$$;

revoke all on function public.admin_locales_de_persona(uuid) from public, anon;
grant execute on function public.admin_locales_de_persona(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Registro de la clave temporal. La clave en sí la fija el servidor con service_role
-- (servidor_definir_clave); esta RPC solo deja la auditoría. Nunca guarda la clave.
-- ---------------------------------------------------------------------------
create or replace function public.admin_registrar_clave_temporal(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform privado.exigir_admin_general();
  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'persona_sin_cuenta' using errcode = 'P0001';
  end if;
  perform privado.registrar_auditoria(null, 'admin_clave_temporal', 'clave_dni', p_user_id::text, '{}'::jsonb);
end;
$$;

revoke all on function public.admin_registrar_clave_temporal(uuid) from public, anon;
grant execute on function public.admin_registrar_clave_temporal(uuid) to authenticated;
