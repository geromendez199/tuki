-- Turnos fijos: gestión completa sobre el modelo existente (recurring_bookings + bookings.recurring_booking_id).
-- Aditiva: no edita migraciones aplicadas. Cada semana del abono es una fila de bookings, así que
-- disponibilidad() ya la muestra ocupada sin cambios. Liberar una fecha cancela solo esa fila.

alter table public.recurring_bookings
  add column if not exists notas text check (notas is null or char_length(notas) <= 500);

create or replace function privado.normalizar_telefono(p text)
returns text language sql immutable set search_path = '' as $$
  select regexp_replace(coalesce(p, ''), '[ ()-]', '', 'g');
$$;

-- Genera hasta p_semanas ocurrencias del abono desde p_desde (alineadas a su día de semana).
-- Omite fechas pasadas y respeta fecha_fin. Un choque con otra reserva aborta todo el llamado.
create or replace function privado.generar_ocurrencias_turno_fijo(
  p_turno public.recurring_bookings,
  p_desde date,
  p_semanas integer
)
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v public.venues;
  r public.resources;
  v_fecha date;
  v_ini timestamptz;
  v_fin timestamptz;
  i integer;
  n integer := 0;
begin
  select * into v from public.venues where id = p_turno.venue_id;
  select * into r from public.resources where id = p_turno.resource_id;
  v_fecha := p_desde + ((p_turno.dia_semana - extract(dow from p_desde)::integer + 7) % 7);
  for i in 0 .. p_semanas - 1 loop
    exit when p_turno.fecha_fin is not null and v_fecha + i * 7 > p_turno.fecha_fin;
    v_ini := ((v_fecha + i * 7)::timestamp + make_interval(mins => p_turno.inicio_min)) at time zone v.zona_horaria;
    continue when v_ini <= now();
    v_fin := privado.validar_franja(r.id, v_ini);
    begin
      insert into public.bookings (
        venue_id, resource_id, contacto_nombre, contacto_telefono, inicia_en, termina_en,
        estado, monto_total_centavos, monto_sena_centavos, recurring_booking_id
      ) values (
        v.id, r.id, p_turno.nombre_cliente, p_turno.telefono, v_ini, v_fin,
        'confirmed', public.precio_turno(r.id, v_ini), 0, p_turno.id
      );
    exception when exclusion_violation then
      raise exception 'turno_ocupado' using errcode = 'P0001',
        detail = to_char(v_ini at time zone v.zona_horaria, 'DD/MM/YYYY HH24:MI');
    end;
    n := n + 1;
  end loop;
  return n;
end;
$$;

-- Alta: corrige el error crudo de solapamiento entre abonos (ahora turno_fijo_solapado).
create or replace function public.crear_reserva_recurrente(
  p_resource_id uuid,
  p_dia_semana integer,
  p_inicio_min integer,
  p_nombre text,
  p_telefono text,
  p_semanas integer default 8,
  p_fecha_inicio date default null
)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r public.resources;
  v public.venues;
  t public.recurring_bookings;
  v_fecha date;
  v_nombre text := btrim(p_nombre);
  v_tel text := privado.normalizar_telefono(p_telefono);
  n integer;
begin
  select * into r from public.resources where id = p_resource_id;
  if not found then
    raise exception 'recurso_no_disponible' using errcode = 'P0001';
  end if;
  if not privado.puede_administrar(r.venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  if p_semanas < 1 or p_semanas > 26 then
    raise exception 'semanas_fuera_de_rango' using errcode = 'P0001';
  end if;
  if char_length(v_nombre) not between 1 and 80 then
    raise exception 'nombre_invalido' using errcode = 'P0001';
  end if;
  if v_tel !~ '^\+?[0-9]{8,15}$' then
    raise exception 'telefono_invalido' using errcode = 'P0001';
  end if;
  select * into v from public.venues where id = r.venue_id;

  v_fecha := coalesce(p_fecha_inicio, (now() at time zone v.zona_horaria)::date);
  begin
    insert into public.recurring_bookings (
      venue_id, resource_id, dia_semana, inicio_min, fin_min, nombre_cliente, telefono, fecha_inicio
    ) values (
      v.id, r.id, p_dia_semana, p_inicio_min, p_inicio_min + r.duracion_minutos, v_nombre, v_tel,
      v_fecha + ((p_dia_semana - extract(dow from v_fecha)::integer + 7) % 7)
    ) returning * into t;
  exception when exclusion_violation then
    raise exception 'turno_fijo_solapado' using errcode = 'P0001';
  end;

  n := privado.generar_ocurrencias_turno_fijo(t, t.fecha_inicio, p_semanas);
  return jsonb_build_object('turno_fijo_id', t.id, 'turnos_creados', n);
end;
$$;

-- Liberar una sola fecha: cancela esa ocurrencia y deja el abono activo.
create or replace function public.liberar_fecha_turno_fijo(p_booking_id uuid)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  b public.bookings;
begin
  select * into b from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'reserva_no_encontrada' using errcode = 'P0001';
  end if;
  if b.recurring_booking_id is null then
    raise exception 'no_es_turno_fijo' using errcode = 'P0001';
  end if;
  if not privado.puede_administrar(b.venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  if b.estado not in ('confirmed', 'pending_payment') then
    raise exception 'estado_no_editable' using errcode = 'P0001';
  end if;
  if b.inicia_en <= now() then
    raise exception 'turno_pasado' using errcode = 'P0001';
  end if;
  if b.sena_cobrada_en is not null then
    raise exception 'sena_cobrada' using errcode = 'P0001';
  end if;

  update public.bookings
     set estado = 'cancelled', cancelado_en = now(), expires_at = null, motivo_cancelacion = 'fecha_liberada_abonado'
   where id = b.id;

  return jsonb_build_object('booking_id', b.id, 'fecha_liberada', b.inicia_en);
end;
$$;

-- Pausar: el abono deja de generar turnos y se cancelan las ocurrencias futuras (libera el hueco).
create or replace function public.pausar_turno_fijo(p_recurrente_id uuid)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  t public.recurring_bookings;
  n integer;
begin
  select * into t from public.recurring_bookings where id = p_recurrente_id for update;
  if not found then
    raise exception 'turno_fijo_no_encontrado' using errcode = 'P0001';
  end if;
  if not privado.puede_administrar(t.venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  if t.estado <> 'activa' then
    raise exception 'estado_no_editable' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from public.bookings b
     where b.recurring_booking_id = t.id and b.inicia_en > now()
       and b.estado in ('pending_payment', 'confirmed') and b.sena_cobrada_en is not null
  ) then
    raise exception 'sena_cobrada' using errcode = 'P0001';
  end if;

  update public.recurring_bookings set estado = 'pausada' where id = t.id;

  with x as (
    update public.bookings
       set estado = 'cancelled', cancelado_en = now(), expires_at = null, motivo_cancelacion = 'turno_fijo_pausado'
     where recurring_booking_id = t.id
       and estado in ('pending_payment', 'confirmed')
       and inicia_en > now()
    returning 1
  )
  select count(*)::integer into n from x;

  return jsonb_build_object('turno_fijo_id', t.id, 'turnos_cancelados', n);
end;
$$;

-- Reactivar: vuelve a activa y regenera las semanas futuras. Si alguna choca, no cambia nada.
create or replace function public.reactivar_turno_fijo(p_recurrente_id uuid, p_semanas integer default 8)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  t public.recurring_bookings;
  v public.venues;
  v_hoy date;
  n integer;
begin
  select * into t from public.recurring_bookings where id = p_recurrente_id for update;
  if not found then
    raise exception 'turno_fijo_no_encontrado' using errcode = 'P0001';
  end if;
  if not privado.puede_administrar(t.venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  if t.estado <> 'pausada' then
    raise exception 'estado_no_editable' using errcode = 'P0001';
  end if;
  if p_semanas < 1 or p_semanas > 26 then
    raise exception 'semanas_fuera_de_rango' using errcode = 'P0001';
  end if;
  select * into v from public.venues where id = t.venue_id;
  v_hoy := (now() at time zone v.zona_horaria)::date;
  if t.fecha_fin is not null and t.fecha_fin < v_hoy then
    raise exception 'abono_vencido' using errcode = 'P0001';
  end if;

  begin
    update public.recurring_bookings set estado = 'activa' where id = t.id returning * into t;
  exception when exclusion_violation then
    raise exception 'turno_fijo_solapado' using errcode = 'P0001';
  end;

  n := privado.generar_ocurrencias_turno_fijo(t, greatest(v_hoy, t.fecha_inicio), p_semanas);
  return jsonb_build_object('turno_fijo_id', t.id, 'turnos_creados', n);
end;
$$;

-- Extender (renovar): agrega semanas después de la última ocurrencia existente.
create or replace function public.extender_turno_fijo(p_recurrente_id uuid, p_semanas integer default 8)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  t public.recurring_bookings;
  v public.venues;
  v_hoy date;
  v_ult timestamptz;
  v_desde date;
  n integer;
begin
  select * into t from public.recurring_bookings where id = p_recurrente_id for update;
  if not found then
    raise exception 'turno_fijo_no_encontrado' using errcode = 'P0001';
  end if;
  if not privado.puede_administrar(t.venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  if t.estado <> 'activa' then
    raise exception 'estado_no_editable' using errcode = 'P0001';
  end if;
  if p_semanas < 1 or p_semanas > 26 then
    raise exception 'semanas_fuera_de_rango' using errcode = 'P0001';
  end if;
  select * into v from public.venues where id = t.venue_id;
  v_hoy := (now() at time zone v.zona_horaria)::date;
  select max(inicia_en) into v_ult from public.bookings where recurring_booking_id = t.id;
  v_desde := greatest(v_hoy, case when v_ult is null then v_hoy else (v_ult at time zone v.zona_horaria)::date + 7 end);

  n := privado.generar_ocurrencias_turno_fijo(t, v_desde, p_semanas);
  return jsonb_build_object('turno_fijo_id', t.id, 'turnos_creados', n);
end;
$$;

-- Editar contacto y notas. El horario y la cancha no se editan: se da de baja y se crea otro abono.
create or replace function public.actualizar_turno_fijo(
  p_recurrente_id uuid,
  p_nombre text,
  p_telefono text,
  p_notas text
)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  t public.recurring_bookings;
  v_nombre text := btrim(p_nombre);
  v_tel text := privado.normalizar_telefono(p_telefono);
  v_notas text := nullif(btrim(coalesce(p_notas, '')), '');
  n integer;
begin
  select * into t from public.recurring_bookings where id = p_recurrente_id for update;
  if not found then
    raise exception 'turno_fijo_no_encontrado' using errcode = 'P0001';
  end if;
  if not privado.puede_administrar(t.venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  if char_length(v_nombre) not between 1 and 80 then
    raise exception 'nombre_invalido' using errcode = 'P0001';
  end if;
  if v_tel !~ '^\+?[0-9]{8,15}$' then
    raise exception 'telefono_invalido' using errcode = 'P0001';
  end if;
  if v_notas is not null and char_length(v_notas) > 500 then
    raise exception 'notas_muy_largas' using errcode = 'P0001';
  end if;

  update public.recurring_bookings
     set nombre_cliente = v_nombre, telefono = v_tel, notas = v_notas
   where id = t.id;

  with x as (
    update public.bookings
       set contacto_nombre = v_nombre, contacto_telefono = v_tel
     where recurring_booking_id = t.id and inicia_en > now()
       and estado in ('pending_payment', 'confirmed')
    returning 1
  )
  select count(*)::integer into n from x;

  return jsonb_build_object('turno_fijo_id', t.id, 'ocurrencias_actualizadas', n);
end;
$$;

-- Convertir un turno suelto confirmado en abono: el mismo día y horario, desde esta semana en adelante.
create or replace function public.convertir_reserva_en_turno_fijo(p_booking_id uuid, p_semanas integer default 8)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  b public.bookings;
  r public.resources;
  v public.venues;
  t public.recurring_bookings;
  v_local timestamp;
  v_fecha date;
  v_min integer;
  v_tel text;
  v_nombre text;
  n integer;
begin
  select * into b from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'reserva_no_encontrada' using errcode = 'P0001';
  end if;
  if not privado.puede_administrar(b.venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  if b.recurring_booking_id is not null then
    raise exception 'ya_es_turno_fijo' using errcode = 'P0001';
  end if;
  if b.estado <> 'confirmed' then
    raise exception 'estado_no_editable' using errcode = 'P0001';
  end if;
  if b.inicia_en <= now() then
    raise exception 'turno_pasado' using errcode = 'P0001';
  end if;
  if p_semanas < 1 or p_semanas > 26 then
    raise exception 'semanas_fuera_de_rango' using errcode = 'P0001';
  end if;

  v_tel := privado.normalizar_telefono(b.contacto_telefono);
  if v_tel = '' then
    raise exception 'falta_telefono' using errcode = 'P0001';
  end if;
  if v_tel !~ '^\+?[0-9]{8,15}$' then
    raise exception 'telefono_invalido' using errcode = 'P0001';
  end if;

  select * into r from public.resources where id = b.resource_id;
  select * into v from public.venues where id = b.venue_id;
  v_local := b.inicia_en at time zone v.zona_horaria;
  v_fecha := v_local::date;
  v_min := extract(hour from v_local)::integer * 60 + extract(minute from v_local)::integer;
  if v_min + r.duracion_minutos > 1440 then
    raise exception 'fuera_de_horario' using errcode = 'P0001';
  end if;
  v_nombre := coalesce(nullif(btrim(b.contacto_nombre), ''), 'Cliente');

  begin
    insert into public.recurring_bookings (
      venue_id, resource_id, dia_semana, inicio_min, fin_min, nombre_cliente, telefono, fecha_inicio
    ) values (
      v.id, r.id, extract(dow from v_fecha)::integer, v_min, v_min + r.duracion_minutos, v_nombre, v_tel, v_fecha
    ) returning * into t;
  exception when exclusion_violation then
    raise exception 'turno_fijo_solapado' using errcode = 'P0001';
  end;

  update public.bookings set recurring_booking_id = t.id, contacto_telefono = v_tel where id = b.id;

  n := privado.generar_ocurrencias_turno_fijo(t, v_fecha + 7, p_semanas);
  return jsonb_build_object('turno_fijo_id', t.id, 'turnos_creados', n + 1);
end;
$$;

revoke all on function privado.normalizar_telefono(text) from public, anon, authenticated;
revoke all on function privado.generar_ocurrencias_turno_fijo(public.recurring_bookings, date, integer) from public, anon, authenticated;

revoke all on function public.crear_reserva_recurrente(uuid, integer, integer, text, text, integer, date) from public, anon;
grant execute on function public.crear_reserva_recurrente(uuid, integer, integer, text, text, integer, date) to authenticated;

revoke all on function public.liberar_fecha_turno_fijo(uuid) from public, anon;
revoke all on function public.pausar_turno_fijo(uuid) from public, anon;
revoke all on function public.reactivar_turno_fijo(uuid, integer) from public, anon;
revoke all on function public.extender_turno_fijo(uuid, integer) from public, anon;
revoke all on function public.actualizar_turno_fijo(uuid, text, text, text) from public, anon;
revoke all on function public.convertir_reserva_en_turno_fijo(uuid, integer) from public, anon;

grant execute on function public.liberar_fecha_turno_fijo(uuid) to authenticated;
grant execute on function public.pausar_turno_fijo(uuid) to authenticated;
grant execute on function public.reactivar_turno_fijo(uuid, integer) to authenticated;
grant execute on function public.extender_turno_fijo(uuid, integer) to authenticated;
grant execute on function public.actualizar_turno_fijo(uuid, text, text, text) to authenticated;
grant execute on function public.convertir_reserva_en_turno_fijo(uuid, integer) to authenticated;
