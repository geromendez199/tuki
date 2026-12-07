-- Horarios del local (operating_hours) y publicación del local.
-- guardar_horarios_local reemplaza la semana completa en una sola transacción.
-- Los días sin tramos quedan cerrados. Un solapamiento lo rechaza el EXCLUDE de la tabla
-- y se devuelve como 'horario_solapado'.
-- cambiar_estado_local alterna entre pendiente (oculto) y activo (publicado).
-- Publicar exige al menos una cancha activa y un horario cargado.

create or replace function public.guardar_horarios_local(p_venue_id uuid, p_horarios jsonb)
returns setof public.operating_hours
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if not privado.puede_administrar(p_venue_id) then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  if p_horarios is null or jsonb_typeof(p_horarios) <> 'array' or jsonb_array_length(p_horarios) > 21 then
    raise exception 'horarios_invalidos' using errcode = 'P0001';
  end if;

  if exists (
    select 1
      from jsonb_array_elements(p_horarios) x
     where jsonb_typeof(x) <> 'object'
        or not (x ? 'dia_semana' and x ? 'abre_min' and x ? 'cierra_min')
        or (x->>'dia_semana') !~ '^[0-6]$'
        or (x->>'abre_min') !~ '^[0-9]{1,4}$'
        or (x->>'cierra_min') !~ '^[0-9]{1,4}$'
        or case when (x->>'abre_min') ~ '^[0-9]{1,4}$' and (x->>'cierra_min') ~ '^[0-9]{1,4}$'
             then ((x->>'abre_min')::int > 1439
                   or (x->>'cierra_min')::int < 1
                   or (x->>'cierra_min')::int > 1440
                   or (x->>'cierra_min')::int <= (x->>'abre_min')::int)
             else true end
  ) then
    raise exception 'horarios_invalidos' using errcode = 'P0001';
  end if;

  delete from public.operating_hours where venue_id = p_venue_id;

  begin
    insert into public.operating_hours (venue_id, dia_semana, abre_min, cierra_min)
    select p_venue_id, (x->>'dia_semana')::smallint, (x->>'abre_min')::smallint, (x->>'cierra_min')::smallint
      from jsonb_array_elements(p_horarios) x;
  exception when exclusion_violation then
    raise exception 'horario_solapado' using errcode = 'P0001';
  end;

  perform privado.registrar_auditoria(p_venue_id, 'guardar_horarios', 'operating_hours', p_venue_id::text,
    jsonb_build_object('tramos', jsonb_array_length(p_horarios)));

  return query
    select * from public.operating_hours
     where venue_id = p_venue_id
     order by dia_semana, abre_min;
end;
$function$;

create or replace function public.cambiar_estado_local(p_venue_id uuid, p_activo boolean)
returns public.venues
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v public.venues;
  v_nuevo text;
  v_canchas int;
  v_horarios int;
begin
  if not privado.puede_administrar(p_venue_id) then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;

  select * into v from public.venues where id = p_venue_id for update;
  if not found then
    raise exception 'local_inexistente' using errcode = 'P0001';
  end if;
  if v.estado not in ('pendiente', 'activo') then
    raise exception 'estado_no_editable' using errcode = 'P0001';
  end if;

  v_nuevo := case when p_activo then 'activo' else 'pendiente' end;
  if v_nuevo = v.estado then
    return v;
  end if;

  if p_activo then
    select count(*) into v_canchas from public.resources where venue_id = p_venue_id and activo;
    if v_canchas = 0 then
      raise exception 'sin_canchas' using errcode = 'P0001';
    end if;
    select count(*) into v_horarios from public.operating_hours where venue_id = p_venue_id;
    if v_horarios = 0 then
      raise exception 'sin_horarios' using errcode = 'P0001';
    end if;
  end if;

  update public.venues
     set estado = v_nuevo, actualizado_en = now()
   where id = p_venue_id
   returning * into v;

  perform privado.registrar_auditoria(p_venue_id, 'cambiar_estado', 'venues', p_venue_id::text,
    jsonb_build_object('estado', v_nuevo));
  return v;
end;
$function$;

revoke execute on function public.guardar_horarios_local(uuid, jsonb) from public, anon;
grant execute on function public.guardar_horarios_local(uuid, jsonb) to authenticated;
revoke execute on function public.cambiar_estado_local(uuid, boolean) from public, anon;
grant execute on function public.cambiar_estado_local(uuid, boolean) to authenticated;
