-- Turnos de 60 o 90 minutos por cancha (pádel, tenis).
-- duracion_minutos sigue siendo la duración base. duraciones_permitidas (null = sólo la base) lista las dos opciones.
-- El precio se prorratea en el servidor: precio_turno(inicio) × duración / duración base.

alter table public.resources add column duraciones_permitidas smallint[];
alter table public.resources add constraint resources_duraciones_permitidas_check
  check (duraciones_permitidas is null or (
    cardinality(duraciones_permitidas) between 1 and 4
    and duraciones_permitidas <@ array[30,45,60,75,90,105,120,135,150,165,180,195,210,225,240]::smallint[]
  ));

-- Valida la duración pedida contra la cancha. null = la base. Duración no permitida: error.
create or replace function privado.duracion_del_turno(p_resource_id uuid, p_duracion integer)
returns integer
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  r public.resources;
  v integer;
begin
  select * into r from public.resources where id = p_resource_id;
  if not found then
    raise exception 'recurso_no_disponible' using errcode = 'P0001';
  end if;
  v := coalesce(p_duracion, r.duracion_minutos);
  if v <> r.duracion_minutos and not (r.duraciones_permitidas is not null and v = any (r.duraciones_permitidas)) then
    raise exception 'duracion_no_permitida' using errcode = 'P0001';
  end if;
  return v;
end;
$$;

-- validar_franja gana el parámetro de duración (opcional). Las llamadas de dos argumentos siguen funcionando.
drop function privado.validar_franja(uuid, timestamp with time zone);
create or replace function privado.validar_franja(p_resource_id uuid, p_inicia_en timestamp with time zone, p_duracion integer default null)
returns timestamp with time zone
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  r public.resources;
  v public.venues;
  v_loc timestamp;
  v_dow integer;
  v_ini integer;
  v_fin timestamptz;
  v_dur integer;
begin
  select * into r from public.resources where id = p_resource_id;
  if not found or not r.activo then
    raise exception 'recurso_no_disponible' using errcode = 'P0001';
  end if;

  select * into v from public.venues where id = r.venue_id;
  if v.estado <> 'activo' then
    raise exception 'local_no_disponible' using errcode = 'P0001';
  end if;

  if p_inicia_en <= now() then
    raise exception 'fecha_pasada' using errcode = 'P0001';
  end if;

  v_dur := privado.duracion_del_turno(p_resource_id, p_duracion);

  v_loc := p_inicia_en at time zone v.zona_horaria;
  v_dow := extract(dow from v_loc)::integer;
  v_ini := extract(hour from v_loc)::integer * 60 + extract(minute from v_loc)::integer;

  if v_ini + v_dur > 1440 then
    raise exception 'fuera_de_horario' using errcode = 'P0001';
  end if;

  if not exists (
    select 1 from public.operating_hours oh
     where oh.venue_id = v.id
       and oh.dia_semana = v_dow
       and oh.abre_min <= v_ini
       and oh.cierra_min >= v_ini + v_dur
       and ((v_ini - oh.abre_min) % v_dur) = 0
  ) then
    raise exception 'fuera_de_horario' using errcode = 'P0001';
  end if;

  v_fin := p_inicia_en + make_interval(mins => v_dur);

  if exists (
    select 1 from public.venue_blocks bl
     where bl.venue_id = v.id
       and (bl.resource_id is null or bl.resource_id = r.id)
       and tstzrange(bl.inicia_en, bl.termina_en, '[)') && tstzrange(p_inicia_en, v_fin, '[)')
  ) then
    raise exception 'bloqueado' using errcode = 'P0001';
  end if;

  return v_fin;
end;
$$;

-- Grilla: horarios de un día para una duración (la base si no se indica).
drop function public.disponibilidad(uuid, date);
create or replace function public.disponibilidad(p_resource_id uuid, p_fecha date, p_duracion_minutos integer default null)
returns table (turno_inicia_en timestamp with time zone, turno_termina_en timestamp with time zone, precio_centavos bigint, disponible boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  r public.resources;
  v public.venues;
  oh record;
  v_paso integer;
  v_ini timestamptz;
  v_fin timestamptz;
  v_dur integer;
  v_precio bigint;
begin
  select * into r from public.resources where id = p_resource_id and activo;
  if not found then
    return;
  end if;
  select * into v from public.venues where id = r.venue_id and estado = 'activo';
  if not found then
    return;
  end if;
  if p_duracion_minutos is not null and p_duracion_minutos <> r.duracion_minutos
     and not (r.duraciones_permitidas is not null and p_duracion_minutos = any (r.duraciones_permitidas)) then
    return;
  end if;
  v_dur := coalesce(p_duracion_minutos, r.duracion_minutos);

  for oh in
    select h.abre_min, h.cierra_min
      from public.operating_hours h
     where h.venue_id = v.id
       and h.dia_semana = extract(dow from p_fecha)::integer
     order by h.abre_min
  loop
    v_paso := oh.abre_min;
    while v_paso + v_dur <= oh.cierra_min loop
      v_ini := (p_fecha::timestamp + make_interval(mins => v_paso)) at time zone v.zona_horaria;
      v_fin := v_ini + make_interval(mins => v_dur);

      turno_inicia_en := v_ini;
      turno_termina_en := v_fin;
      v_precio := public.precio_turno(r.id, v_ini);
      precio_centavos := (v_precio * v_dur) / r.duracion_minutos;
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
      v_paso := v_paso + v_dur;
    end loop;
  end loop;
end;
$$;

-- Reserva: crear_hold y crear_reserva aceptan la duración. Precio prorrateado en el servidor.
drop function public.crear_hold(uuid, timestamp with time zone, text, text, text, text);
create or replace function public.crear_hold(p_resource_id uuid, p_inicia_en timestamp with time zone, p_nombre text default null, p_telefono text default null, p_email text default null, p_notas text default null, p_duracion_minutos integer default null)
returns public.bookings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v public.venues;
  r public.resources;
  v_dur integer;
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

  v_dur := privado.duracion_del_turno(p_resource_id, p_duracion_minutos);
  v_fin := privado.validar_franja(p_resource_id, p_inicia_en, v_dur);
  v_precio := (public.precio_turno(p_resource_id, p_inicia_en) * v_dur) / r.duracion_minutos;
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

drop function public.crear_reserva(uuid, timestamp with time zone, text, text, text, text);
create or replace function public.crear_reserva(p_resource_id uuid, p_inicia_en timestamp with time zone, p_nombre text default null, p_telefono text default null, p_email text default null, p_notas text default null, p_duracion_minutos integer default null)
returns public.bookings
language plpgsql
security definer
set search_path = ''
as $$
declare
  h public.bookings;
begin
  h := public.crear_hold(p_resource_id, p_inicia_en, p_nombre, p_telefono, p_email, p_notas, p_duracion_minutos);
  return public.confirmar_hold(h.id);
end;
$$;

-- Canchas: el titular elige 60, 90 o ambos. Con una sola opción, esa es la duración base.
create or replace function public.guardar_duraciones_cancha(p_resource_id uuid, p_duraciones smallint[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.resources;
  v_orden smallint[];
begin
  select * into r from public.resources where id = p_resource_id;
  if not found then
    raise exception 'recurso_no_encontrado' using errcode = 'P0001';
  end if;
  if not (privado.es_titular(r.venue_id) or privado.es_super_admin()) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  if p_duraciones is null or cardinality(p_duraciones) not between 1 and 2 then
    raise exception 'duraciones_invalidas' using errcode = 'P0001';
  end if;
  select array_agg(d order by d) into v_orden from unnest(p_duraciones) as d;
  if cardinality(v_orden) = 2 and v_orden[1] = v_orden[2] then
    raise exception 'duraciones_invalidas' using errcode = 'P0001';
  end if;

  update public.resources
     set duracion_minutos = v_orden[1],
         duraciones_permitidas = case when cardinality(v_orden) = 2 then v_orden else null end
   where id = r.id;
end;
$$;

revoke all on function privado.duracion_del_turno(uuid, integer) from public, anon, authenticated;
revoke all on function privado.validar_franja(uuid, timestamp with time zone, integer) from public, anon, authenticated;
revoke all on function public.disponibilidad(uuid, date, integer) from public, anon, authenticated;
grant execute on function public.disponibilidad(uuid, date, integer) to anon, authenticated;
revoke all on function public.crear_hold(uuid, timestamp with time zone, text, text, text, text, integer) from public, anon, authenticated;
grant execute on function public.crear_hold(uuid, timestamp with time zone, text, text, text, text, integer) to anon, authenticated;
revoke all on function public.crear_reserva(uuid, timestamp with time zone, text, text, text, text, integer) from public, anon, authenticated;
grant execute on function public.crear_reserva(uuid, timestamp with time zone, text, text, text, text, integer) to anon, authenticated;
revoke all on function public.guardar_duraciones_cancha(uuid, smallint[]) from public, anon;
grant execute on function public.guardar_duraciones_cancha(uuid, smallint[]) to authenticated;
