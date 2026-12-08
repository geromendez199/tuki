-- Torneos del lado del local y reseñas públicas del local.
-- Permisos: no cambian. privado.puede_administrar (titular y encargado, más administración de la plataforma) ya gobierna
-- guardar_torneo, cambiar_estado_torneo, listar_inscriptos y responder_inscripcion.
-- Esta migración no toca tablas ni políticas: agrega una lectura para el panel, valida mejor guardar_torneo y abre
-- una lectura pública (sin datos personales completos) de las reseñas.

-- ---------------------------------------------------------------------------------------------
-- 1. Torneos del local (todos los estados) con la cuenta de inscriptos.
-- ---------------------------------------------------------------------------------------------
create or replace function public.listar_torneos_local(p_venue_id uuid)
returns table (
  id uuid,
  nombre text,
  category_id uuid,
  deporte text,
  nivel text,
  inicio timestamptz,
  fin timestamptz,
  cierre_inscripcion timestamptz,
  cupos smallint,
  precio_inscripcion_centavos bigint,
  bases text,
  estado text,
  pendientes integer,
  confirmadas integer
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.puede_administrar(p_venue_id) then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  return query
    select t.id, t.nombre, t.category_id, c.nombre, t.nivel, t.inicio, t.fin, t.cierre_inscripcion, t.cupos,
           t.precio_inscripcion_centavos, t.bases, t.estado,
           (select count(*)::integer from public.torneo_inscripciones i where i.torneo_id = t.id and i.estado = 'pendiente'),
           (select count(*)::integer from public.torneo_inscripciones i where i.torneo_id = t.id and i.estado = 'confirmada')
      from public.torneos t
      join public.categories c on c.id = t.category_id
     where t.venue_id = p_venue_id
     order by t.inicio desc
     limit 100;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 2. guardar_torneo: mismos parámetros y permisos, con validaciones que devuelven un código claro
--    (antes la base respondía con el error genérico de una restricción CHECK).
--    Editar no deja bajar los cupos por debajo de los equipos ya inscriptos (pendientes o confirmados).
-- ---------------------------------------------------------------------------------------------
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
  v_activos integer;
begin
  if not privado.puede_administrar(p_venue_id) then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  if char_length(btrim(coalesce(p_nombre, ''))) not between 3 and 80 then
    raise exception 'nombre_invalido' using errcode = 'P0001';
  end if;
  if p_nivel is null or p_nivel not in ('principiante', 'intermedio', 'avanzado', 'libre') then
    raise exception 'nivel_invalido' using errcode = 'P0001';
  end if;
  if p_inicio is null or p_fin is null or p_cierre_inscripcion is null
     or p_fin <= p_inicio or p_cierre_inscripcion > p_inicio then
    raise exception 'fechas_invalidas' using errcode = 'P0001';
  end if;
  if p_cupos is null or p_cupos not between 2 and 128 then
    raise exception 'cupos_invalidos' using errcode = 'P0001';
  end if;
  if p_precio_centavos is not null and p_precio_centavos < 0 then
    raise exception 'precio_invalido' using errcode = 'P0001';
  end if;
  if char_length(coalesce(p_bases, '')) > 4000 then
    raise exception 'bases_muy_largas' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.categories c where c.id = p_category_id and c.activa) then
    raise exception 'categoria_invalida' using errcode = 'P0001';
  end if;

  if p_id is null then
    if p_inicio <= now() then
      raise exception 'inicio_pasado' using errcode = 'P0001';
    end if;
    insert into public.torneos (venue_id, category_id, nombre, nivel, inicio, fin, cierre_inscripcion,
                                cupos, precio_inscripcion_centavos, bases)
    values (p_venue_id, p_category_id, btrim(p_nombre), p_nivel, p_inicio, p_fin, p_cierre_inscripcion,
            p_cupos, p_precio_centavos, coalesce(p_bases, ''))
    returning * into t;
    perform privado.registrar_auditoria(p_venue_id, 'crear_torneo', 'torneos', t.id::text, '{}'::jsonb);
  else
    select estado into v_actual from public.torneos where id = p_id and venue_id = p_venue_id for update;
    if not found then
      raise exception 'permiso_denegado' using errcode = 'P0001';
    end if;
    if v_actual not in ('borrador', 'publicado', 'en_revision') then
      raise exception 'torneo_no_editable' using errcode = 'P0001';
    end if;
    select count(*)::integer into v_activos from public.torneo_inscripciones
     where torneo_id = p_id and estado in ('pendiente', 'confirmada');
    if p_cupos < v_activos then
      raise exception 'cupos_menores_a_inscriptos' using errcode = 'P0001';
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

-- ---------------------------------------------------------------------------------------------
-- 3. Reseñas públicas de un local: promedio, cantidad y las últimas. Sin lectura directa de la tabla para el público.
--    Del autor sólo se muestra el primer nombre y la inicial del apellido.
-- ---------------------------------------------------------------------------------------------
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
    from public.reviews rv where rv.venue_id = p_venue_id;
  select coalesce(jsonb_agg(x.fila order by x.creado_en desc), '[]'::jsonb) into v_ultimas
    from (
      select rv.creado_en,
             jsonb_build_object(
               'puntaje', rv.puntaje,
               'comentario', rv.comentario,
               'creado_en', rv.creado_en,
               'autor', coalesce(
                 nullif(btrim(split_part(btrim(p.nombre), ' ', 1) || ' ' || left(btrim(p.apellido), 1) || case when btrim(p.apellido) <> '' then '.' else '' end), ''),
                 'Jugador')
             ) as fila
        from public.reviews rv
        left join public.profiles p on p.id = rv.customer_id
       where rv.venue_id = p_venue_id
       order by rv.creado_en desc
       limit v_limite
    ) x;
  return jsonb_build_object('promedio', v_promedio, 'cantidad', v_cantidad, 'ultimas', v_ultimas);
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Permisos de ejecución. guardar_torneo conserva sus grants (create or replace); se repiten para no depender de eso.
-- ---------------------------------------------------------------------------------------------
revoke all on function public.listar_torneos_local(uuid) from public, anon, authenticated;
grant execute on function public.listar_torneos_local(uuid) to authenticated;

revoke all on function public.guardar_torneo(uuid, uuid, uuid, text, text, timestamptz, timestamptz, timestamptz, integer, bigint, text) from public, anon, authenticated;
grant execute on function public.guardar_torneo(uuid, uuid, uuid, text, text, timestamptz, timestamptz, timestamptz, integer, bigint, text) to authenticated;

revoke all on function public.resenas_local(uuid, integer) from public, anon, authenticated;
grant execute on function public.resenas_local(uuid, integer) to anon, authenticated;
