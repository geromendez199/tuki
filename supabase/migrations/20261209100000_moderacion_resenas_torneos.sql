-- Moderación de reseñas (mínimo viable) y cierre de hallazgos de torneos.
-- 1. Reseñas: columna `oculta` (no se borra), reporte de reseñas, moderación del titular y de la plataforma.
-- 2. Torneos: un equipo rechazado o cancelado puede volver a anotarse con el mismo nombre; cancelar una
--    inscripción (local o jugador) libera el cupo bajo el mismo bloqueo del torneo; WhatsApp +549 o +34.

-- ---------------------------------------------------------------------------------------------
-- 1. Reseñas ocultas. El promedio y la cuenta públicos las excluyen. oculta_por no tiene clave foránea a propósito:
--    el registro de quién y cuándo queda también en audit_log.
-- ---------------------------------------------------------------------------------------------
alter table public.reviews
  add column oculta boolean not null default false,
  add column oculta_en timestamptz,
  add column oculta_por uuid,
  add column restaurada_en timestamptz;

create index reviews_venue_visibles_idx on public.reviews (venue_id, creado_en desc) where not oculta;

-- Reportes de reseñas.
alter table public.reportes drop constraint reportes_tipo_check;
alter table public.reportes add constraint reportes_tipo_check
  check (tipo in ('busqueda', 'torneo', 'foto', 'logo', 'venue', 'resena'));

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
  if p_tipo not in ('busqueda', 'torneo', 'foto', 'logo', 'venue', 'resena') then
    raise exception 'tipo_invalido' using errcode = 'P0001';
  end if;
  if char_length(btrim(coalesce(p_motivo, ''))) not between 5 and 300 then
    raise exception 'motivo_invalido' using errcode = 'P0001';
  end if;

  v_existe := case p_tipo
    when 'busqueda' then exists (select 1 from public.busquedas where id = p_objeto_id)
    when 'torneo' then exists (select 1 from public.torneos where id = p_objeto_id)
    when 'foto' then exists (select 1 from public.venue_fotos where id = p_objeto_id)
    when 'logo' then exists (select 1 from public.venues where id = p_objeto_id and logo_path is not null)
    when 'venue' then exists (select 1 from public.venues where id = p_objeto_id)
    when 'resena' then exists (select 1 from public.reviews where id = p_objeto_id and not oculta)
  end;
  if not coalesce(v_existe, false) then
    raise exception 'no_encontrado' using errcode = 'P0001';
  end if;
  if p_tipo = 'resena' and exists (select 1 from public.reviews where id = p_objeto_id and customer_id = v_uid) then
    raise exception 'resena_propia' using errcode = 'P0001';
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

-- Reseñas públicas: igual que antes, sin las ocultas, y con el id para poder reportarlas.
create or replace function public.resenas_local(p_venue_id uuid, p_limite integer default 10)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_limite integer := least(greatest(coalesce(p_limite, 10), 1), 50);
  v_promedio numeric;
  v_cantidad integer;
  v_ultimas jsonb;
begin
  if not privado.local_visible(p_venue_id) then
    return null;
  end if;
  select round(coalesce(avg(rv.puntaje), 0)::numeric, 1), count(*)::integer
    into v_promedio, v_cantidad
    from public.reviews rv where rv.venue_id = p_venue_id and not rv.oculta;
  select coalesce(jsonb_agg(x.fila order by x.creado_en desc), '[]'::jsonb) into v_ultimas
    from (
      select rv.creado_en,
             jsonb_build_object(
               'id', rv.id,
               'puntaje', rv.puntaje,
               'comentario', rv.comentario,
               'creado_en', rv.creado_en,
               'autor', coalesce(
                 nullif(btrim(split_part(btrim(p.nombre), ' ', 1) || ' ' || left(btrim(p.apellido), 1) || case when btrim(p.apellido) <> '' then '.' else '' end), ''),
                 'Jugador')
             ) as fila
        from public.reviews rv
        left join public.profiles p on p.id = rv.customer_id
       where rv.venue_id = p_venue_id and not rv.oculta
       order by rv.creado_en desc
       limit v_limite
    ) x;
  return jsonb_build_object('promedio', v_promedio, 'cantidad', v_cantidad, 'ultimas', v_ultimas);
end;
$$;

-- Ocultar o restaurar una reseña. El titular del local sólo puede ocultar (y no una que la plataforma restauró);
-- la plataforma puede ocultar o restaurar cualquiera. Al ocultar se resuelven los reportes abiertos de esa reseña.
create or replace function public.moderar_resena(p_resena_id uuid, p_oculta boolean)
returns public.reviews
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  r public.reviews;
  v_admin boolean;
begin
  if v_uid is null then
    raise exception 'no_autenticado' using errcode = 'P0001';
  end if;
  if p_oculta is null then
    raise exception 'estado_invalido' using errcode = 'P0001';
  end if;
  select * into r from public.reviews where id = p_resena_id for update;
  if not found then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  v_admin := privado.es_super_admin();
  if not v_admin then
    if not privado.es_titular(r.venue_id) then
      raise exception 'permiso_denegado' using errcode = 'P0001';
    end if;
    if not p_oculta then
      raise exception 'permiso_denegado' using errcode = 'P0001';
    end if;
    if r.restaurada_en is not null then
      raise exception 'resena_restaurada_por_plataforma' using errcode = 'P0001';
    end if;
  end if;

  if p_oculta then
    update public.reviews set oculta = true, oculta_en = now(), oculta_por = v_uid
     where id = p_resena_id returning * into r;
    update public.reportes set estado = 'resuelto'
     where tipo = 'resena' and objeto_id = p_resena_id and estado = 'abierto';
  else
    update public.reviews set oculta = false, restaurada_en = now()
     where id = p_resena_id returning * into r;
  end if;
  perform privado.registrar_auditoria(r.venue_id, case when p_oculta then 'ocultar_resena' else 'restaurar_resena' end,
    'reviews', p_resena_id::text, jsonb_build_object('por_plataforma', v_admin));
  return r;
end;
$$;

-- Reseñas del local para el panel del titular (incluye las ocultas y cuántos reportes abiertos tiene cada una).
create or replace function public.listar_resenas_panel(p_venue_id uuid)
returns table (id uuid, puntaje smallint, comentario text, autor text, creado_en timestamptz,
               oculta boolean, restaurada boolean, reportes_abiertos integer)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.puede_administrar(p_venue_id) then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  return query
    select rv.id, rv.puntaje, rv.comentario,
           coalesce(nullif(btrim(split_part(btrim(p.nombre), ' ', 1) || ' ' || left(btrim(p.apellido), 1) || case when btrim(p.apellido) <> '' then '.' else '' end), ''), 'Jugador'),
           rv.creado_en, rv.oculta, rv.restaurada_en is not null,
           (select count(*)::integer from public.reportes r where r.tipo = 'resena' and r.objeto_id = rv.id and r.estado = 'abierto')
      from public.reviews rv
      left join public.profiles p on p.id = rv.customer_id
     where rv.venue_id = p_venue_id
     order by rv.creado_en desc
     limit 100;
end;
$$;

-- Cola de moderación de la plataforma: reportes de reseñas con el contenido a la vista.
create or replace function public.listar_resenas_reportadas(p_estado text default 'abierto')
returns table (reporte_id uuid, reporte_estado text, motivo text, reportado_en timestamptz,
               resena_id uuid, venue_id uuid, local text, puntaje smallint, comentario text, autor text,
               oculta boolean, total_reportes integer)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.exigir_admin_general();
  if p_estado is not null and p_estado not in ('abierto', 'resuelto', 'descartado') then
    raise exception 'estado_invalido' using errcode = 'P0001';
  end if;
  return query
    select r.id, r.estado, r.motivo, r.creado_en,
           rv.id, rv.venue_id, v.nombre, rv.puntaje, rv.comentario,
           coalesce(nullif(btrim(p.nombre || ' ' || p.apellido), ''), 'Jugador'),
           rv.oculta,
           (select count(*)::integer from public.reportes x where x.tipo = 'resena' and x.objeto_id = rv.id)
      from public.reportes r
      join public.reviews rv on rv.id = r.objeto_id
      join public.venues v on v.id = rv.venue_id
      left join public.profiles p on p.id = rv.customer_id
     where r.tipo = 'resena' and (p_estado is null or r.estado = p_estado)
     order by r.creado_en desc
     limit 200;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 2. Torneos
-- ---------------------------------------------------------------------------------------------
-- 2a. El nombre sólo es único entre las inscripciones vigentes (pendiente o confirmada), sin distinguir mayúsculas.
alter table public.torneo_inscripciones drop constraint torneo_inscripciones_torneo_id_equipo_nombre_key;
create unique index torneo_inscripciones_equipo_vigente_uq
  on public.torneo_inscripciones (torneo_id, lower(equipo_nombre))
  where estado <> 'cancelada';

-- 2b. WhatsApp: +549 (Argentina) o +34 (España), el mismo criterio que venues.whatsapp.
alter table public.torneo_inscripciones drop constraint torneo_inscripciones_contacto_whatsapp_check;
alter table public.torneo_inscripciones add constraint torneo_inscripciones_contacto_whatsapp_check
  check (contacto_whatsapp ~ '^\+549[0-9]{10,11}$' or contacto_whatsapp ~ '^\+34[0-9]{9}$');

-- 2c. inscribir_equipo: limpia espacios y guiones del WhatsApp y devuelve códigos claros.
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
  if v_wa !~ '^\+549[0-9]{10,11}$' and v_wa !~ '^\+34[0-9]{9}$' then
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

-- 2d. Cancelar una inscripción vigente (pendiente o confirmada) y liberar el cupo.
--     Quién: quien administra el local del torneo, o la persona que inscribió al equipo (hasta que empieza el torneo).
--     Toma el mismo bloqueo de la fila del torneo que inscribir_equipo, así que el cupo liberado y una inscripción
--     nueva no se pisan.
create or replace function public.cancelar_inscripcion(p_inscripcion_id uuid)
returns public.torneo_inscripciones
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_torneo_id uuid;
  t public.torneos;
  i public.torneo_inscripciones;
  v_local boolean;
begin
  if v_uid is null then
    raise exception 'no_autenticado' using errcode = 'P0001';
  end if;
  select x.torneo_id into v_torneo_id from public.torneo_inscripciones x where x.id = p_inscripcion_id;
  if not found then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  select * into t from public.torneos where id = v_torneo_id for update;
  select * into i from public.torneo_inscripciones where id = p_inscripcion_id for update;
  v_local := privado.puede_administrar(t.venue_id);
  if not v_local and i.usuario_id is distinct from v_uid then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  if i.estado not in ('pendiente', 'confirmada') then
    raise exception 'inscripcion_no_cancelable' using errcode = 'P0001';
  end if;
  if t.estado not in ('publicado', 'inscripciones_abiertas', 'cerrado', 'en_curso') then
    raise exception 'torneo_no_cancelable' using errcode = 'P0001';
  end if;
  if not v_local and now() >= t.inicio then
    raise exception 'torneo_iniciado' using errcode = 'P0001';
  end if;
  update public.torneo_inscripciones set estado = 'cancelada' where id = p_inscripcion_id returning * into i;
  perform privado.registrar_auditoria(t.venue_id, 'cancelar_inscripcion', 'torneo_inscripciones',
    p_inscripcion_id::text, jsonb_build_object('por_local', v_local));
  return i;
end;
$$;

-- 2e. Las inscripciones vigentes de la persona en un torneo (para que pueda ver y cancelar la suya).
create or replace function public.mis_inscripciones_torneo(p_torneo_id uuid)
returns table (id uuid, equipo_nombre text, estado text, creado_en timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'no_autenticado' using errcode = 'P0001';
  end if;
  return query
    select i.id, i.equipo_nombre, i.estado, i.creado_en
      from public.torneo_inscripciones i
     where i.torneo_id = p_torneo_id and i.usuario_id = v_uid and i.estado in ('pendiente', 'confirmada')
     order by i.creado_en;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Permisos de ejecución
-- ---------------------------------------------------------------------------------------------
revoke all on function public.reportar(text, uuid, text) from public, anon, authenticated;
grant execute on function public.reportar(text, uuid, text) to authenticated;

revoke all on function public.resenas_local(uuid, integer) from public, anon, authenticated;
grant execute on function public.resenas_local(uuid, integer) to anon, authenticated;

revoke all on function public.moderar_resena(uuid, boolean) from public, anon, authenticated;
grant execute on function public.moderar_resena(uuid, boolean) to authenticated;

revoke all on function public.listar_resenas_panel(uuid) from public, anon, authenticated;
grant execute on function public.listar_resenas_panel(uuid) to authenticated;

revoke all on function public.listar_resenas_reportadas(text) from public, anon, authenticated;
grant execute on function public.listar_resenas_reportadas(text) to authenticated;

revoke all on function public.inscribir_equipo(uuid, text, text) from public, anon, authenticated;
grant execute on function public.inscribir_equipo(uuid, text, text) to authenticated;

revoke all on function public.cancelar_inscripcion(uuid) from public, anon, authenticated;
grant execute on function public.cancelar_inscripcion(uuid) to authenticated;

revoke all on function public.mis_inscripciones_torneo(uuid) from public, anon, authenticated;
grant execute on function public.mis_inscripciones_torneo(uuid) to authenticated;
