-- Fase 2 · D. Torneos (publicación, inscripciones con cupos bloqueados) y reportes de contenido.
-- Sin pasarela de pago: las inscripciones quedan "pendiente" hasta confirmación por WhatsApp del local.

-- ---------------------------------------------------------------------------------------------
-- Torneos
-- ---------------------------------------------------------------------------------------------
create table public.torneos (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues (id) on delete cascade,
  category_id uuid not null references public.categories (id),
  nombre text not null check (char_length(nombre) between 3 and 80),
  nivel text not null check (nivel in ('principiante', 'intermedio', 'avanzado', 'libre')),
  inicio timestamptz not null,
  fin timestamptz not null,
  cierre_inscripcion timestamptz not null,
  cupos smallint not null check (cupos between 2 and 128),
  precio_inscripcion_centavos bigint check (precio_inscripcion_centavos is null or precio_inscripcion_centavos >= 0),
  bases text not null default '' check (char_length(bases) <= 4000),
  estado text not null default 'borrador' check (estado in (
    'borrador', 'en_revision', 'publicado', 'inscripciones_abiertas', 'cerrado',
    'en_curso', 'finalizado', 'pausado'
  )),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  check (fin > inicio),
  check (cierre_inscripcion <= inicio)
);
create index torneos_listado_idx on public.torneos (estado, inicio);
create index torneos_venue_idx on public.torneos (venue_id);

create table public.torneo_inscripciones (
  id uuid primary key default gen_random_uuid(),
  torneo_id uuid not null references public.torneos (id) on delete cascade,
  usuario_id uuid references public.profiles (id) on delete set null,
  equipo_nombre text not null check (char_length(equipo_nombre) between 2 and 60),
  contacto_whatsapp text not null check (contacto_whatsapp ~ '^\+549[0-9]{10,11}$'),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'confirmada', 'cancelada')),
  creado_en timestamptz not null default now(),
  unique (torneo_id, equipo_nombre)
);
create index torneo_inscripciones_torneo_idx on public.torneo_inscripciones (torneo_id, estado);

alter table public.torneos enable row level security;
alter table public.torneo_inscripciones enable row level security;
revoke all on public.torneos, public.torneo_inscripciones from public, anon, authenticated;
grant select on public.torneos to anon, authenticated;
grant select on public.torneo_inscripciones to authenticated;

create policy "torneos publicados visibles" on public.torneos
  for select to anon, authenticated
  using (estado in ('publicado', 'inscripciones_abiertas', 'cerrado', 'en_curso', 'finalizado')
         or privado.puede_administrar(venue_id));

-- Sin políticas de lectura directa en inscripciones: los contactos sólo salen por listar_inscriptos (equipo del local).
revoke select on public.torneo_inscripciones from authenticated;

-- Transiciones de estado permitidas del torneo (servidor, no cliente).
create or replace function privado.transicion_torneo_valida(p_desde text, p_hasta text)
returns boolean language sql immutable set search_path = '' as $$
  select (p_desde, p_hasta) in (
    ('borrador', 'publicado'), ('borrador', 'en_revision'),
    ('en_revision', 'publicado'), ('en_revision', 'borrador'),
    ('publicado', 'inscripciones_abiertas'), ('publicado', 'pausado'),
    ('inscripciones_abiertas', 'cerrado'), ('inscripciones_abiertas', 'pausado'),
    ('cerrado', 'en_curso'), ('cerrado', 'pausado'),
    ('en_curso', 'finalizado'),
    ('pausado', 'publicado'), ('pausado', 'inscripciones_abiertas')
  );
$$;

-- RPC: crear o editar un torneo del local. Editar sólo en borrador, publicado o en revisión.
create or replace function public.guardar_torneo(
  p_id uuid,
  p_venue_id uuid,
  p_category_id uuid,
  p_nombre text,
  p_nivel text,
  p_inicio timestamptz,
  p_fin timestamptz,
  p_cierre_inscripcion timestamptz,
  p_cupos integer,
  p_precio_centavos bigint,
  p_bases text
)
returns public.torneos
language plpgsql security definer set search_path = '' as $$
declare
  t public.torneos;
  v_actual text;
begin
  if not privado.puede_administrar(p_venue_id) then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.categories c where c.id = p_category_id and c.activa) then
    raise exception 'categoria_invalida' using errcode = 'P0001';
  end if;

  if p_id is null then
    insert into public.torneos (venue_id, category_id, nombre, nivel, inicio, fin, cierre_inscripcion,
                                cupos, precio_inscripcion_centavos, bases)
    values (p_venue_id, p_category_id, btrim(p_nombre), p_nivel, p_inicio, p_fin, p_cierre_inscripcion,
            p_cupos, p_precio_centavos, coalesce(p_bases, ''))
    returning * into t;
    perform privado.registrar_auditoria(p_venue_id, 'crear_torneo', 'torneos', t.id::text, '{}'::jsonb);
  else
    select estado into v_actual from public.torneos where id = p_id and venue_id = p_venue_id;
    if not found then
      raise exception 'permiso_denegado' using errcode = 'P0001';
    end if;
    if v_actual not in ('borrador', 'publicado', 'en_revision') then
      raise exception 'torneo_no_editable' using errcode = 'P0001';
    end if;
    update public.torneos
       set category_id = p_category_id, nombre = btrim(p_nombre), nivel = p_nivel,
           inicio = p_inicio, fin = p_fin, cierre_inscripcion = p_cierre_inscripcion,
           cupos = p_cupos, precio_inscripcion_centavos = p_precio_centavos,
           bases = coalesce(p_bases, ''), actualizado_en = now()
     where id = p_id
     returning * into t;
    perform privado.registrar_auditoria(p_venue_id, 'editar_torneo', 'torneos', p_id::text, '{}'::jsonb);
  end if;
  return t;
end;
$$;

-- RPC: cambiar el estado del torneo. Si la revisión está activa, publicar pasa por "en_revision".
create or replace function public.cambiar_estado_torneo(p_torneo_id uuid, p_estado text)
returns public.torneos
language plpgsql security definer set search_path = '' as $$
declare
  t public.torneos;
  v_desde text;
  v_hasta text := p_estado;
  v_revision boolean;
begin
  select * into t from public.torneos where id = p_torneo_id;
  if not found or not privado.puede_administrar(t.venue_id) then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  v_desde := t.estado;
  select a.moderar_torneos into v_revision from public.plataforma_ajustes a where a.id = 1;
  if v_hasta = 'publicado' and v_desde = 'borrador' and v_revision then
    v_hasta := 'en_revision';
  end if;
  if not privado.transicion_torneo_valida(v_desde, v_hasta) then
    raise exception 'transicion_invalida' using errcode = 'P0001';
  end if;
  update public.torneos set estado = v_hasta, actualizado_en = now()
   where id = p_torneo_id returning * into t;
  perform privado.registrar_auditoria(t.venue_id, 'cambiar_estado_torneo', 'torneos', p_torneo_id::text,
    jsonb_build_object('desde', v_desde, 'hasta', v_hasta));
  return t;
end;
$$;

-- RPC admin general: aprobar la publicación de un torneo en revisión, o pausarlo. Auditada.
create or replace function public.moderar_torneo(p_torneo_id uuid, p_accion text)
returns public.torneos
language plpgsql security definer set search_path = '' as $$
declare
  t public.torneos;
  v_desde text;
  v_hasta text;
begin
  if not privado.es_super_admin() then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  select * into t from public.torneos where id = p_torneo_id;
  if not found then
    raise exception 'no_encontrado' using errcode = 'P0001';
  end if;
  v_desde := t.estado;
  v_hasta := case p_accion when 'aprobar' then 'publicado' when 'pausar' then 'pausado' else null end;
  if v_hasta is null then
    raise exception 'accion_invalida' using errcode = 'P0001';
  end if;
  if not privado.transicion_torneo_valida(v_desde, v_hasta) then
    raise exception 'transicion_invalida' using errcode = 'P0001';
  end if;
  update public.torneos set estado = v_hasta, actualizado_en = now()
   where id = p_torneo_id returning * into t;
  perform privado.registrar_auditoria(t.venue_id, 'moderar_torneo', 'torneos', p_torneo_id::text,
    jsonb_build_object('desde', v_desde, 'hasta', v_hasta));
  return t;
end;
$$;

-- RPC pública: torneos visibles, con cupos libres calculados en el servidor.
create or replace function public.listar_torneos(
  p_category_id uuid default null,
  p_nivel text default null,
  p_desde date default null,
  p_hasta date default null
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
  estado text
)
language sql stable security definer set search_path = '' as $$
  select t.id, t.nombre, c.nombre, t.category_id, v.nombre, t.nivel, t.inicio, t.fin,
         t.cierre_inscripcion, t.cupos,
         (t.cupos - (select count(*)::int from public.torneo_inscripciones i
                     where i.torneo_id = t.id and i.estado in ('pendiente', 'confirmada')))::int,
         t.precio_inscripcion_centavos, t.estado
  from public.torneos t
  join public.categories c on c.id = t.category_id
  join public.venues v on v.id = t.venue_id
  where t.estado in ('publicado', 'inscripciones_abiertas', 'cerrado', 'en_curso')
    and (p_category_id is null or t.category_id = p_category_id)
    and (p_nivel is null or t.nivel = p_nivel)
    and (p_desde is null or (t.inicio at time zone 'America/Argentina/Buenos_Aires')::date >= p_desde)
    and (p_hasta is null or (t.inicio at time zone 'America/Argentina/Buenos_Aires')::date <= p_hasta)
  order by t.inicio
  limit 200;
$$;

-- RPC: inscribir un equipo. Cupos verificados bajo bloqueo del torneo (sin sobreventa).
-- Errores: no_autenticado, torneo_no_disponible, inscripciones_cerradas, torneo_completo, equipo_repetido.
create or replace function public.inscribir_equipo(p_torneo_id uuid, p_equipo text, p_whatsapp text)
returns public.torneo_inscripciones
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  t public.torneos;
  v_ocupados integer;
  i public.torneo_inscripciones;
begin
  if v_uid is null then
    raise exception 'no_autenticado' using errcode = 'P0001';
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
    values (p_torneo_id, v_uid, btrim(p_equipo), p_whatsapp)
    returning * into i;
  exception when unique_violation then
    raise exception 'equipo_repetido' using errcode = 'P0001';
  end;
  return i;
end;
$$;

-- RPC del local: lista de inscriptos con su WhatsApp. Sólo el equipo del local.
create or replace function public.listar_inscriptos(p_torneo_id uuid)
returns table (id uuid, equipo_nombre text, contacto_whatsapp text, estado text, creado_en timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_venue uuid;
begin
  select t.venue_id into v_venue from public.torneos t where t.id = p_torneo_id;
  if not found or not privado.puede_administrar(v_venue) then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  return query
    select i.id, i.equipo_nombre, i.contacto_whatsapp, i.estado, i.creado_en
    from public.torneo_inscripciones i
    where i.torneo_id = p_torneo_id
    order by i.creado_en;
end;
$$;

-- RPC del local: confirmar o cancelar una inscripción pendiente.
create or replace function public.responder_inscripcion(p_inscripcion_id uuid, p_estado text)
returns public.torneo_inscripciones
language plpgsql security definer set search_path = '' as $$
declare
  i public.torneo_inscripciones;
  v_venue uuid;
begin
  if p_estado not in ('confirmada', 'cancelada') then
    raise exception 'estado_invalido' using errcode = 'P0001';
  end if;
  select t.venue_id into v_venue from public.torneo_inscripciones x
    join public.torneos t on t.id = x.torneo_id where x.id = p_inscripcion_id;
  if not found or not privado.puede_administrar(v_venue) then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  update public.torneo_inscripciones set estado = p_estado
   where id = p_inscripcion_id and estado = 'pendiente'
   returning * into i;
  if not found then
    raise exception 'inscripcion_no_pendiente' using errcode = 'P0001';
  end if;
  perform privado.registrar_auditoria(v_venue, 'responder_inscripcion', 'torneo_inscripciones',
    p_inscripcion_id::text, jsonb_build_object('estado', p_estado));
  return i;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Reportes de contenido
-- ---------------------------------------------------------------------------------------------
create table public.reportes (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('busqueda', 'torneo', 'foto', 'logo', 'venue')),
  objeto_id uuid not null,
  motivo text not null check (char_length(motivo) between 5 and 300),
  usuario_id uuid references public.profiles (id) on delete set null,
  estado text not null default 'abierto' check (estado in ('abierto', 'resuelto', 'descartado')),
  creado_en timestamptz not null default now()
);
-- Un usuario no reporta dos veces lo mismo.
create unique index reportes_unico_por_usuario on public.reportes (usuario_id, tipo, objeto_id)
  where usuario_id is not null;
create index reportes_estado_idx on public.reportes (estado, creado_en);

alter table public.reportes enable row level security;
revoke all on public.reportes from public, anon, authenticated;
-- Sin lectura directa: sólo admin general, por RPC.

-- RPC: reportar contenido. Límite: 20 reportes por día.
create or replace function public.reportar(p_tipo text, p_objeto_id uuid, p_motivo text)
returns public.reportes
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  r public.reportes;
  v_existe boolean;
begin
  if v_uid is null then
    raise exception 'no_autenticado' using errcode = 'P0001';
  end if;
  if p_tipo not in ('busqueda', 'torneo', 'foto', 'logo', 'venue') then
    raise exception 'tipo_invalido' using errcode = 'P0001';
  end if;

  v_existe := case p_tipo
    when 'busqueda' then exists (select 1 from public.busquedas where id = p_objeto_id)
    when 'torneo' then exists (select 1 from public.torneos where id = p_objeto_id)
    when 'foto' then exists (select 1 from public.venue_fotos where id = p_objeto_id)
    when 'logo' then exists (select 1 from public.venues where id = p_objeto_id and logo_path is not null)
    when 'venue' then exists (select 1 from public.venues where id = p_objeto_id)
  end;
  if not coalesce(v_existe, false) then
    raise exception 'no_encontrado' using errcode = 'P0001';
  end if;

  if (select count(*) from public.reportes where usuario_id = v_uid and creado_en > now() - interval '24 hours') >= 20 then
    raise exception 'limite_reportes_diarios' using errcode = 'P0001';
  end if;

  begin
    insert into public.reportes (tipo, objeto_id, motivo, usuario_id)
    values (p_tipo, p_objeto_id, btrim(p_motivo), v_uid)
    returning * into r;
  exception when unique_violation then
    raise exception 'ya_reportado' using errcode = 'P0001';
  end;
  return r;
end;
$$;

-- RPC admin general: cola de reportes abiertos.
create or replace function public.listar_reportes(p_estado text default 'abierto')
returns table (id uuid, tipo text, objeto_id uuid, motivo text, estado text, creado_en timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.es_super_admin() then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  return query
    select r.id, r.tipo, r.objeto_id, r.motivo, r.estado, r.creado_en
    from public.reportes r
    where p_estado is null or r.estado = p_estado
    order by r.creado_en desc
    limit 200;
end;
$$;

-- RPC admin general: resolver o descartar un reporte. Auditada.
create or replace function public.resolver_reporte(p_reporte_id uuid, p_estado text)
returns public.reportes
language plpgsql security definer set search_path = '' as $$
declare
  r public.reportes;
begin
  if not privado.es_super_admin() then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  if p_estado not in ('resuelto', 'descartado') then
    raise exception 'estado_invalido' using errcode = 'P0001';
  end if;
  update public.reportes set estado = p_estado where id = p_reporte_id returning * into r;
  if not found then
    raise exception 'no_encontrado' using errcode = 'P0001';
  end if;
  perform privado.registrar_auditoria(null, 'resolver_reporte', 'reportes', p_reporte_id::text,
    jsonb_build_object('estado', p_estado, 'tipo', r.tipo));
  return r;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Permisos de funciones
-- ---------------------------------------------------------------------------------------------
revoke all on function privado.transicion_torneo_valida(text, text) from public, anon, authenticated;
revoke all on function public.guardar_torneo(uuid, uuid, uuid, text, text, timestamptz, timestamptz, timestamptz, integer, bigint, text) from public, anon, authenticated;
revoke all on function public.cambiar_estado_torneo(uuid, text) from public, anon, authenticated;
revoke all on function public.moderar_torneo(uuid, text) from public, anon, authenticated;
revoke all on function public.listar_torneos(uuid, text, date, date) from public, anon, authenticated;
revoke all on function public.inscribir_equipo(uuid, text, text) from public, anon, authenticated;
revoke all on function public.listar_inscriptos(uuid) from public, anon, authenticated;
revoke all on function public.responder_inscripcion(uuid, text) from public, anon, authenticated;
revoke all on function public.reportar(text, uuid, text) from public, anon, authenticated;
revoke all on function public.listar_reportes(text) from public, anon, authenticated;
revoke all on function public.resolver_reporte(uuid, text) from public, anon, authenticated;

grant execute on function public.guardar_torneo(uuid, uuid, uuid, text, text, timestamptz, timestamptz, timestamptz, integer, bigint, text) to authenticated;
grant execute on function public.cambiar_estado_torneo(uuid, text) to authenticated;
grant execute on function public.moderar_torneo(uuid, text) to authenticated;
grant execute on function public.listar_torneos(uuid, text, date, date) to anon, authenticated;
grant execute on function public.inscribir_equipo(uuid, text, text) to authenticated;
grant execute on function public.listar_inscriptos(uuid) to authenticated;
grant execute on function public.responder_inscripcion(uuid, text) to authenticated;
grant execute on function public.reportar(text, uuid, text) to authenticated;
grant execute on function public.listar_reportes(text) to authenticated;
grant execute on function public.resolver_reporte(uuid, text) to authenticated;
