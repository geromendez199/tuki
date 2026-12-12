-- Tuki opera solo en Argentina. Se quita España/Madrid y las ciudades pasan a nacer de la dirección de cada local.
--
-- 1. Aborta si queda algún local en una ciudad de España (no se borra nada que tenga datos colgando).
-- 2. Elimina las ciudades de España y deja país AR / moneda ARS como únicos valores válidos.
-- 3. WhatsApp: solo +549 (Argentina). Las filas viejas con +34 se toleran (NOT VALID); las nuevas no pasan.
-- 4. crear_local: recibe ciudad, provincia y coordenadas de la dirección elegida y crea la ciudad si todavía no existe.
-- 5. admin_guardar_ciudad, guardar_ficha_local e inscribir_equipo: mismas funciones, sin España.
--
-- Requiere 20261209110000_advisors_indices_politicas.sql.

-- ---------------------------------------------------------------------------------------------
-- 1 y 2. Fuera España
-- ---------------------------------------------------------------------------------------------
do $$
begin
  if exists (
    select 1 from public.venues v join public.cities c on c.id = v.ciudad_id where c.pais <> 'AR'
  ) then
    raise exception 'Hay locales en ciudades fuera de Argentina: movelos o archivalos antes de aplicar esta migración.';
  end if;
end $$;

delete from public.cities where pais <> 'AR';

alter table public.cities drop constraint if exists cities_pais_moneda;
alter table public.cities drop constraint if exists cities_pais_check;
alter table public.cities drop constraint if exists cities_moneda_check;
alter table public.cities add constraint cities_pais_check check (pais = 'AR');
alter table public.cities add constraint cities_moneda_check check (moneda = 'ARS');

-- Una ciudad por nombre y provincia: dos locales de la misma ciudad comparten la fila.
create unique index cities_nombre_provincia_uq on public.cities (lower(nombre), lower(provincia));

-- ---------------------------------------------------------------------------------------------
-- 3. WhatsApp solo +549
-- ---------------------------------------------------------------------------------------------
alter table public.venues drop constraint venues_whatsapp_check;
alter table public.venues add constraint venues_whatsapp_check
  check (whatsapp is null or whatsapp ~ '^\+549[0-9]{10,11}$') not valid;

alter table public.torneo_inscripciones drop constraint torneo_inscripciones_contacto_whatsapp_check;
alter table public.torneo_inscripciones add constraint torneo_inscripciones_contacto_whatsapp_check
  check (contacto_whatsapp ~ '^\+549[0-9]{10,11}$') not valid;

create or replace function public.guardar_ficha_local(p_venue_id uuid, p_barrio text, p_direccion text, p_referencia text, p_whatsapp text, p_pausado_whatsapp boolean, p_latitud numeric, p_longitud numeric, p_amenities jsonb, p_descripcion text)
returns public.venues
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v public.venues;
  v_wa text := nullif(btrim(coalesce(p_whatsapp, '')), '');
begin
  if not privado.puede_administrar(p_venue_id) then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  if v_wa is not null and v_wa !~ '^\+549[0-9]{10,11}$' then
    raise exception 'whatsapp_invalido' using errcode = 'P0001';
  end if;
  if p_amenities is not null and not privado.amenities_validas(p_amenities) then
    raise exception 'amenities_invalidas' using errcode = 'P0001';
  end if;

  update public.venues
     set barrio = nullif(btrim(coalesce(p_barrio, '')), ''),
         direccion = coalesce(nullif(btrim(coalesce(p_direccion, '')), ''), direccion),
         referencia_acceso = nullif(btrim(coalesce(p_referencia, '')), ''),
         whatsapp = v_wa,
         pausado_whatsapp = coalesce(p_pausado_whatsapp, false),
         latitud = p_latitud,
         longitud = p_longitud,
         amenities = coalesce(p_amenities, amenities),
         descripcion = coalesce(p_descripcion, descripcion)
   where id = p_venue_id
   returning * into v;

  perform privado.registrar_auditoria(p_venue_id, 'editar_ficha', 'venues', p_venue_id::text,
    jsonb_build_object('barrio', v.barrio, 'whatsapp_cargado', v.whatsapp is not null,
                       'pausado_whatsapp', v.pausado_whatsapp));
  return v;
end;
$function$;

create or replace function public.inscribir_equipo(p_torneo_id uuid, p_equipo text, p_whatsapp text)
returns public.torneo_inscripciones
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  t public.torneos;
  v_ocupados integer;
  v_equipo text := btrim(coalesce(p_equipo, ''));
  v_wa text := regexp_replace(coalesce(p_whatsapp, ''), '[\s().-]', '', 'g');
  i public.torneo_inscripciones;
begin
  if v_uid is null then
    raise exception 'no_autenticado' using errcode = 'P0001';
  end if;
  if char_length(v_equipo) not between 2 and 60 then
    raise exception 'equipo_invalido' using errcode = 'P0001';
  end if;
  if v_wa !~ '^\+549[0-9]{10,11}$' then
    raise exception 'whatsapp_invalido' using errcode = 'P0001';
  end if;

  select * into t from public.torneos where id = p_torneo_id for update;
  if not found or t.estado <> 'inscripciones_abiertas' then
    raise exception 'torneo_no_disponible' using errcode = 'P0001';
  end if;
  if now() >= t.cierre_inscripcion then
    raise exception 'inscripciones_cerradas' using errcode = 'P0001';
  end if;

  select count(*)::integer into v_ocupados from public.torneo_inscripciones
   where torneo_id = p_torneo_id and estado in ('pendiente', 'confirmada');
  if v_ocupados >= t.cupos then
    raise exception 'torneo_completo' using errcode = 'P0001';
  end if;

  begin
    insert into public.torneo_inscripciones (torneo_id, usuario_id, equipo_nombre, contacto_whatsapp)
    values (p_torneo_id, v_uid, v_equipo, v_wa)
    returning * into i;
  exception when unique_violation then
    raise exception 'equipo_repetido' using errcode = 'P0001';
  end;
  return i;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 4. Provincias argentinas y alta de local con ciudad creada desde la dirección
-- ---------------------------------------------------------------------------------------------
create or replace function privado.provincias_argentina()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array[
    'Buenos Aires', 'Catamarca', 'Chaco', 'Chubut', 'Ciudad Autónoma de Buenos Aires', 'Córdoba', 'Corrientes',
    'Entre Ríos', 'Formosa', 'Jujuy', 'La Pampa', 'La Rioja', 'Mendoza', 'Misiones', 'Neuquén', 'Río Negro',
    'Salta', 'San Juan', 'San Luis', 'Santa Cruz', 'Santa Fe', 'Santiago del Estero', 'Tierra del Fuego', 'Tucumán'
  ]::text[];
$$;
revoke all on function privado.provincias_argentina() from public, anon, authenticated;

-- Slug de ciudad: minúsculas, sin acentos, guiones.
create or replace function privado.slug_texto(p_texto text)
returns text
language sql
immutable
set search_path = ''
as $$
  select trim(both '-' from regexp_replace(
    translate(lower(coalesce(p_texto, '')), 'áàäâéèëêíìïîóòöôúùüûñ', 'aaaaeeeeiiiioooouuuun'),
    '[^a-z0-9]+', '-', 'g'));
$$;
revoke all on function privado.slug_texto(text) from public, anon, authenticated;

drop function if exists public.crear_local(text, text, text, text, text, text);
create or replace function public.crear_local(
  p_nombre text,
  p_slug text,
  p_direccion text,
  p_whatsapp text default null,
  p_ciudad text default 'Rafaela',
  p_provincia text default 'Santa Fe',
  p_latitud numeric default null,
  p_longitud numeric default null
)
returns public.venues
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_ciudad_nombre text := btrim(coalesce(p_ciudad, ''));
  v_provincia text := btrim(coalesce(p_provincia, ''));
  v_ciudad public.cities;
  v_base text;
  v_wa text := nullif(btrim(coalesce(p_whatsapp, '')), '');
  v public.venues;
begin
  if v_uid is null then
    raise exception 'sesion_requerida' using errcode = '42501';
  end if;
  if char_length(v_ciudad_nombre) not between 2 and 80 or v_ciudad_nombre ~ '[[:cntrl:]<>]'
     or privado.slug_texto(v_ciudad_nombre) = '' then
    raise exception 'ciudad_invalida' using errcode = 'P0001';
  end if;
  if not (v_provincia = any (privado.provincias_argentina())) then
    raise exception 'provincia_invalida' using errcode = 'P0001';
  end if;
  if (p_latitud is null) <> (p_longitud is null)
     or (p_latitud is not null and (p_latitud not between -55.2 and -21.7 or p_longitud not between -73.7 and -53.5)) then
    raise exception 'ubicacion_invalida' using errcode = 'P0001';
  end if;
  if v_wa is not null and v_wa !~ '^\+549[0-9]{10,11}$' then
    raise exception 'whatsapp_invalido' using errcode = 'P0001';
  end if;

  -- La ciudad se reutiliza si ya existe (mismo nombre y provincia); si no, se crea. Una ciudad que la administración
  -- desactivó a propósito no se reactiva desde acá.
  select * into v_ciudad from public.cities c
   where lower(c.nombre) = lower(v_ciudad_nombre) and lower(c.provincia) = lower(v_provincia);
  if found and not v_ciudad.activa then
    raise exception 'ciudad_no_disponible' using errcode = 'P0001';
  end if;
  if not found then
    v_base := left(privado.slug_texto(v_ciudad_nombre), 50);
    begin
      insert into public.cities (slug, nombre, provincia, pais, moneda, zona_horaria)
      values (v_base, v_ciudad_nombre, v_provincia, 'AR', 'ARS', 'America/Argentina/Buenos_Aires')
      returning * into v_ciudad;
    exception when unique_violation then
      -- Otro local la creó en el mismo instante, o el slug lo usa otra ciudad homónima de otra provincia.
      select * into v_ciudad from public.cities c
       where lower(c.nombre) = lower(v_ciudad_nombre) and lower(c.provincia) = lower(v_provincia);
      if not found then
        insert into public.cities (slug, nombre, provincia, pais, moneda, zona_horaria)
        values (left(v_base || '-' || privado.slug_texto(v_provincia), 70), v_ciudad_nombre, v_provincia, 'AR', 'ARS', 'America/Argentina/Buenos_Aires')
        returning * into v_ciudad;
      end if;
    end;
  end if;

  begin
    insert into public.venues (nombre, slug, direccion, ciudad_id, whatsapp, zona_horaria, latitud, longitud, estado)
    values (btrim(p_nombre), lower(btrim(p_slug)), btrim(p_direccion), v_ciudad.id, v_wa, v_ciudad.zona_horaria,
            p_latitud, p_longitud, 'pendiente')
    returning * into v;
  exception when unique_violation then
    raise exception 'slug_en_uso' using errcode = 'P0001';
  end;

  insert into public.venue_members (venue_id, user_id, rol) values (v.id, v_uid, 'owner');
  update public.profiles set rol = 'merchant_owner' where id = v_uid and rol = 'customer';
  return v;
end;
$$;

revoke all on function public.crear_local(text, text, text, text, text, text, numeric, numeric) from public, anon, authenticated;
grant execute on function public.crear_local(text, text, text, text, text, text, numeric, numeric) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 5. admin_guardar_ciudad: solo Argentina
-- ---------------------------------------------------------------------------------------------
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
begin
  perform privado.exigir_admin_general();

  if p_slug is null or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(p_slug) > 70 then
    raise exception 'slug_invalido' using errcode = 'P0001';
  end if;
  if char_length(v_nombre) < 2 or char_length(v_nombre) > 80 then
    raise exception 'nombre_invalido' using errcode = 'P0001';
  end if;
  if char_length(v_provincia) < 2 or char_length(v_provincia) > 80 then
    raise exception 'provincia_invalida' using errcode = 'P0001';
  end if;
  if p_pais is distinct from 'AR' then
    raise exception 'pais_invalido' using errcode = 'P0001';
  end if;
  if p_moneda is distinct from 'ARS' then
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
