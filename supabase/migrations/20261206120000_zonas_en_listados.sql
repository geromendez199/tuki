-- Zona horaria y moneda por local en las respuestas públicas. Los listados se filtran por ciudad.
-- Las funciones que cambian la forma de su respuesta se reemplazan (drop + create) y se vuelven a conceder.

-- 1. Reserva: moneda y zona del local.
create or replace function public.consultar_reserva(p_codigo text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'codigo', b.codigo,
    'estado', b.estado,
    'inicia_en', b.inicia_en,
    'termina_en', b.termina_en,
    'monto_total_centavos', b.monto_total_centavos,
    'monto_sena_centavos', b.monto_sena_centavos,
    'sena_cobrada', b.sena_cobrada_en is not null,
    'expires_at', b.expires_at,
    'local', v.nombre,
    'direccion', v.direccion,
    'whatsapp', v.whatsapp,
    'recurso', r.nombre,
    'zona_horaria', c.zona_horaria,
    'moneda', c.moneda
  )
  from public.bookings b
  join public.venues v on v.id = b.venue_id
  join public.cities c on c.id = v.ciudad_id
  join public.resources r on r.id = b.resource_id
  where b.codigo = upper(btrim(p_codigo));
$$;

-- 2. Enlace de turno compartido: zona para mostrar la hora.
drop function if exists public.enlace_turno_publico(text);
create function public.enlace_turno_publico(p_token text)
returns table (
  complejo text,
  cancha text,
  deporte text,
  inicia_en timestamptz,
  termina_en timestamptz,
  estado_publico text,
  zona_horaria text
)
language sql stable security definer set search_path = '' as $$
  select v.nombre, r.nombre, cat.nombre, b.inicia_en, b.termina_en,
         case when b.estado = 'confirmed' then 'confirmado' else 'en_proceso' end,
         ci.zona_horaria
  from public.turno_enlaces e
  join public.bookings b on b.id = e.booking_id
  join public.venues v on v.id = b.venue_id
  join public.cities ci on ci.id = v.ciudad_id
  join public.resources r on r.id = b.resource_id
  join public.categories cat on cat.id = r.category_id
  where e.token_hash = sha256(convert_to(p_token, 'UTF8'))
    and e.revocado_en is null
    and e.expira_en > now()
    and b.estado in ('pending_payment', 'confirmed');
$$;

-- 3. Torneos: filtro por ciudad y fechas en la zona de la ciudad del local.
drop function if exists public.listar_torneos(uuid, text, date, date);
create function public.listar_torneos(
  p_category_id uuid default null,
  p_nivel text default null,
  p_desde date default null,
  p_hasta date default null,
  p_ciudad_slug text default null
)
returns table (
  id uuid,
  nombre text,
  deporte text,
  category_id uuid,
  complejo text,
  nivel text,
  inicio timestamptz,
  fin timestamptz,
  cierre_inscripcion timestamptz,
  cupos smallint,
  cupos_libres integer,
  precio_inscripcion_centavos bigint,
  estado text,
  ciudad_slug text,
  zona_horaria text,
  moneda text
)
language sql stable security definer set search_path = '' as $$
  select t.id, t.nombre, c.nombre, t.category_id, v.nombre, t.nivel, t.inicio, t.fin,
         t.cierre_inscripcion, t.cupos,
         (t.cupos - (select count(*)::int from public.torneo_inscripciones i
                     where i.torneo_id = t.id and i.estado in ('pendiente', 'confirmada')))::int,
         t.precio_inscripcion_centavos, t.estado,
         ci.slug, ci.zona_horaria, ci.moneda
  from public.torneos t
  join public.categories c on c.id = t.category_id
  join public.venues v on v.id = t.venue_id
  join public.cities ci on ci.id = v.ciudad_id
  where t.estado in ('publicado', 'inscripciones_abiertas', 'cerrado', 'en_curso')
    and (p_category_id is null or t.category_id = p_category_id)
    and (p_nivel is null or t.nivel = p_nivel)
    and (p_ciudad_slug is null or ci.slug = p_ciudad_slug)
    and (p_desde is null or (t.inicio at time zone ci.zona_horaria)::date >= p_desde)
    and (p_hasta is null or (t.inicio at time zone ci.zona_horaria)::date <= p_hasta)
  order by t.inicio
  limit 200;
$$;

-- 4. Buscadores: ciudad del local (o de la búsqueda) y zona para mostrar fecha y hora.
drop function if exists public.listar_busquedas(uuid, text, text);
create function public.listar_busquedas(
  p_category_id uuid default null,
  p_tipo text default null,
  p_franja text default null,
  p_ciudad_slug text default null
)
returns table (
  id uuid,
  tipo text,
  deporte text,
  category_id uuid,
  fecha date,
  franja text,
  nivel text,
  cupos smallint,
  texto text,
  complejo text,
  autor text,
  expira_en timestamptz,
  ciudad_slug text,
  zona_horaria text,
  moneda text
)
language sql stable security definer set search_path = '' as $$
  select b.id, b.tipo, c.nombre, b.category_id, b.fecha, b.franja, b.nivel, b.cupos, b.texto,
         v.nombre,
         p.nombre || ' ' || left(p.apellido, 1) || '.',
         b.expira_en,
         coalesce(vc.slug, bc.slug),
         coalesce(vc.zona_horaria, bc.zona_horaria),
         coalesce(vc.moneda, bc.moneda)
  from public.busquedas b
  join public.categories c on c.id = b.category_id
  join public.profiles p on p.id = b.usuario_id
  left join public.venues v on v.id = b.venue_id
  left join public.cities vc on vc.id = v.ciudad_id
  left join public.cities bc on bc.id = b.ciudad_id
  where b.estado = 'activa'
    and b.expira_en > now()
    and (p_category_id is null or b.category_id = p_category_id)
    and (p_tipo is null or b.tipo = p_tipo)
    and (p_franja is null or b.franja = p_franja)
    and (p_ciudad_slug is null or coalesce(vc.slug, bc.slug) = p_ciudad_slug)
  order by b.fecha, b.creado_en desc
  limit 200;
$$;

revoke all on function public.consultar_reserva(text) from public, anon, authenticated;
grant execute on function public.consultar_reserva(text) to anon, authenticated;
revoke all on function public.enlace_turno_publico(text) from public, anon, authenticated;
grant execute on function public.enlace_turno_publico(text) to anon, authenticated;
revoke all on function public.listar_torneos(uuid, text, date, date, text) from public, anon, authenticated;
grant execute on function public.listar_torneos(uuid, text, date, date, text) to anon, authenticated;
revoke all on function public.listar_busquedas(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.listar_busquedas(uuid, text, text, text) to anon, authenticated;
