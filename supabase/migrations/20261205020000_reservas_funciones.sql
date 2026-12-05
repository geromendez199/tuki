-- Tuki · turnos y reservas · funciones RPC.
-- Toda escritura de cliente pasa por acá. Son security definer con search_path vacío y nombres calificados.
-- El cliente nunca manda precio, monto, estado inicial ni permisos: todo se calcula en el servidor.
-- Errores de negocio: códigos en snake_case (turno_ocupado, fuera_de_horario, ...) que la app traduce.

-- ---------------------------------------------------------------------------------------------
-- Catálogo inicial de categorías (idempotente).
-- ---------------------------------------------------------------------------------------------
insert into public.categories (slug, nombre, descripcion, icono, orden) values
  ('futbol-5', 'Fútbol 5', 'Canchas de césped sintético para partidos de cinco.', 'futbol', 10),
  ('futbol-7', 'Fútbol 7', 'Canchas para partidos de siete, con o sin iluminación.', 'futbol', 20),
  ('padel', 'Pádel', 'Canchas de cristal y muro para dobles.', 'padel', 30),
  ('tenis', 'Tenis', 'Canchas de polvo de ladrillo, cemento o sintético.', 'tenis', 40),
  ('basquet', 'Básquet', 'Canchas cubiertas y al aire libre.', 'basquet', 50),
  ('lavadero-autos', 'Lavadero de autos', 'Turnos por box para lavado y detallado.', 'auto', 60),
  ('servicio-por-horario', 'Servicio por horario', 'Otros servicios que se agendan por franja horaria.', 'servicio', 90)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------------------------
-- Internos: sólo los llaman otras funciones security definer (no tienen grant a anon ni authenticated).
-- ---------------------------------------------------------------------------------------------
create or replace function privado.puede_administrar(p_venue_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select privado.es_miembro(p_venue_id) or privado.es_super_admin();
$$;

-- Valida que un turno (inicio) entre en horario, en el futuro, sin bloqueo y sin pasar de medianoche.
-- Devuelve el instante de fin. Los errores son P0001 con código de negocio en el mensaje.
create or replace function privado.validar_franja(p_resource_id uuid, p_inicia_en timestamptz)
returns timestamptz language plpgsql stable security definer set search_path = '' as $$
declare
  r public.resources;
  v public.venues;
  v_loc timestamp;
  v_dow integer;
  v_ini integer;
  v_fin timestamptz;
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

  v_loc := p_inicia_en at time zone v.zona_horaria;
  v_dow := extract(dow from v_loc)::integer;
  v_ini := extract(hour from v_loc)::integer * 60 + extract(minute from v_loc)::integer;

  if v_ini + r.duracion_minutos > 1440 then
    raise exception 'fuera_de_horario' using errcode = 'P0001';
  end if;

  -- El turno debe caer dentro de un tramo de apertura y alinearse con la grilla de duración desde su apertura.
  if not exists (
    select 1 from public.operating_hours oh
     where oh.venue_id = v.id
       and oh.dia_semana = v_dow
       and oh.abre_min <= v_ini
       and oh.cierra_min >= v_ini + r.duracion_minutos
       and ((v_ini - oh.abre_min) % r.duracion_minutos) = 0
  ) then
    raise exception 'fuera_de_horario' using errcode = 'P0001';
  end if;

  v_fin := p_inicia_en + make_interval(mins => r.duracion_minutos);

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

-- Precio de un turno: regla de mayor prioridad aplicable (día, franja y vigencia), o precio base del recurso.
create or replace function public.precio_turno(p_resource_id uuid, p_inicia_en timestamptz)
returns bigint language plpgsql stable security definer set search_path = '' as $$
declare
  v public.venues;
  r public.resources;
  v_loc timestamp;
  v_dow integer;
  v_min integer;
  v_precio bigint;
begin
  select * into r from public.resources where id = p_resource_id;
  if not found then
    return null;
  end if;
  select * into v from public.venues where id = r.venue_id;

  v_loc := p_inicia_en at time zone v.zona_horaria;
  v_dow := extract(dow from v_loc)::integer;
  v_min := extract(hour from v_loc)::integer * 60 + extract(minute from v_loc)::integer;

  select pr.precio_centavos into v_precio
    from public.pricing_rules pr
   where pr.venue_id = v.id
     and pr.activa
     and (pr.resource_id is null or pr.resource_id = r.id)
     and (pr.dias_semana is null or v_dow = any (pr.dias_semana))
     and v_min >= pr.desde_min
     and v_min < pr.hasta_min
     and (pr.vigente_desde is null or v_loc::date >= pr.vigente_desde)
     and (pr.vigente_hasta is null or v_loc::date <= pr.vigente_hasta)
   order by pr.prioridad desc, (pr.resource_id is not null) desc, pr.creado_en desc
   limit 1;

  return coalesce(v_precio, r.precio_base_centavos);
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Lectura pública: disponibilidad y consulta de reserva por código.
-- ---------------------------------------------------------------------------------------------
create or replace function public.disponibilidad(p_resource_id uuid, p_fecha date)
returns table (
  turno_inicia_en timestamptz,
  turno_termina_en timestamptz,
  precio_centavos bigint,
  disponible boolean
)
language plpgsql stable security definer set search_path = '' as $$
declare
  r public.resources;
  v public.venues;
  oh record;
  v_paso integer;
  v_ini timestamptz;
  v_fin timestamptz;
begin
  select * into r from public.resources where id = p_resource_id and activo;
  if not found then
    return;
  end if;
  select * into v from public.venues where id = r.venue_id and estado = 'activo';
  if not found then
    return;
  end if;

  for oh in
    select h.abre_min, h.cierra_min
      from public.operating_hours h
     where h.venue_id = v.id
       and h.dia_semana = extract(dow from p_fecha)::integer
     order by h.abre_min
  loop
    v_paso := oh.abre_min;
    while v_paso + r.duracion_minutos <= oh.cierra_min loop
      v_ini := (p_fecha::timestamp + make_interval(mins => v_paso)) at time zone v.zona_horaria;
      v_fin := v_ini + make_interval(mins => r.duracion_minutos);

      turno_inicia_en := v_ini;
      turno_termina_en := v_fin;
      precio_centavos := public.precio_turno(r.id, v_ini);
      disponible := v_ini > now()
        and not exists (
          select 1 from public.bookings b
           where b.resource_id = r.id
             and tstzrange(b.inicia_en, b.termina_en, '[)') && tstzrange(v_ini, v_fin, '[)')
             and (b.estado in ('confirmed', 'completed') or (b.estado = 'pending_payment' and b.expires_at > now()))
        )
        and not exists (
          select 1 from public.venue_blocks bl
           where bl.venue_id = v.id
             and (bl.resource_id is null or bl.resource_id = r.id)
             and tstzrange(bl.inicia_en, bl.termina_en, '[)') && tstzrange(v_ini, v_fin, '[)')
        );
      return next;
      v_paso := v_paso + r.duracion_minutos;
    end loop;
  end loop;
end;
$$;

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
    'recurso', r.nombre
  )
  from public.bookings b
  join public.venues v on v.id = b.venue_id
  join public.resources r on r.id = b.resource_id
  where b.codigo = upper(btrim(p_codigo));
$$;

create or replace function public.puntaje_local(p_venue_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select case when privado.local_visible(p_venue_id) then
    jsonb_build_object(
      'promedio', round(coalesce(avg(rv.puntaje), 0)::numeric, 1),
      'cantidad', count(rv.id)
    )
  end
  from (select 1) as ancla
  left join public.reviews rv on rv.venue_id = p_venue_id;
$$;

-- ---------------------------------------------------------------------------------------------
-- Reservas de clientes (registrados o invitados).
-- ---------------------------------------------------------------------------------------------
create or replace function public.crear_reserva(
  p_resource_id uuid,
  p_inicia_en timestamptz,
  p_nombre text default null,
  p_telefono text default null,
  p_email text default null,
  p_notas text default null
)
returns public.bookings
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v public.venues;
  r public.resources;
  v_fin timestamptz;
  v_precio bigint;
  v_sena bigint;
  v_estado text;
  v_expira timestamptz;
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

  v_fin := privado.validar_franja(p_resource_id, p_inicia_en);
  v_precio := public.precio_turno(p_resource_id, p_inicia_en);
  v_sena := (v_precio * v.sena_porcentaje) / 100;

  -- Con seña, el turno queda bloqueado 15 minutos esperando el pago. Sin seña se confirma directo.
  if v_sena > 0 then
    v_estado := 'pending_payment';
    v_expira := now() + interval '15 minutes';
  else
    v_estado := 'confirmed';
    v_expira := null;
  end if;

  -- Libera las reservas con seña vencida de este recurso antes de validar el solapamiento.
  update public.bookings
     set estado = 'cancelled', cancelado_en = now(), expires_at = null, motivo_cancelacion = 'reserva_vencida'
   where resource_id = p_resource_id and estado = 'pending_payment' and expires_at <= now();

  begin
    insert into public.bookings (
      venue_id, resource_id, customer_id, contacto_nombre, contacto_telefono, contacto_email,
      inicia_en, termina_en, estado, monto_total_centavos, monto_sena_centavos, expires_at, notas
    ) values (
      v.id, r.id, v_uid,
      nullif(btrim(coalesce(p_nombre, '')), ''),
      nullif(btrim(coalesce(p_telefono, '')), ''),
      nullif(btrim(coalesce(p_email, '')), ''),
      p_inicia_en, v_fin, v_estado, v_precio, v_sena, v_expira,
      nullif(btrim(coalesce(p_notas, '')), '')
    )
    returning * into b;
  exception when exclusion_violation then
    raise exception 'turno_ocupado' using errcode = 'P0001';
  end;

  return b;
end;
$$;

-- Cancela una reserva. El cliente (registrado o con código) puede hasta cancelacion_horas antes del inicio.
-- El equipo del local puede cancelar siempre.
create or replace function public.cancelar_reserva(
  p_booking_id uuid default null,
  p_codigo text default null,
  p_motivo text default null
)
returns public.bookings
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  b public.bookings;
  v public.venues;
  v_staff boolean;
  v_con_codigo boolean := false;
begin
  if p_booking_id is not null then
    select * into b from public.bookings where id = p_booking_id for update;
  elsif p_codigo is not null then
    select * into b from public.bookings where codigo = upper(btrim(p_codigo)) for update;
    v_con_codigo := true;
  end if;
  if b.id is null then
    raise exception 'reserva_no_encontrada' using errcode = 'P0001';
  end if;

  v_staff := privado.puede_administrar(b.venue_id);
  if not v_staff then
    -- Invitado: sólo con el código. Cliente registrado: sólo si la reserva es suya.
    if not ((b.customer_id is null and v_con_codigo) or (v_uid is not null and b.customer_id = v_uid)) then
      raise exception 'sin_permiso' using errcode = '42501';
    end if;
  end if;

  if b.estado not in ('pending_payment', 'confirmed') then
    raise exception 'estado_no_cancelable' using errcode = 'P0001';
  end if;

  select * into v from public.venues where id = b.venue_id;
  if not v_staff and now() > b.inicia_en - make_interval(hours => v.cancelacion_horas) then
    raise exception 'fuera_de_plazo_cancelacion' using errcode = 'P0001';
  end if;

  update public.bookings
     set estado = 'cancelled',
         cancelado_en = now(),
         expires_at = null,
         motivo_cancelacion = coalesce(nullif(btrim(coalesce(p_motivo, '')), ''), case when v_staff then 'local' else 'cliente' end)
   where id = b.id
  returning * into b;

  return b;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Operación del local (equipo y titulares).
-- ---------------------------------------------------------------------------------------------
-- El equipo confirma una seña cobrada (pending_payment -> confirmed).
create or replace function public.registrar_sena(p_booking_id uuid, p_metodo text)
returns public.bookings
language plpgsql security definer set search_path = '' as $$
declare
  b public.bookings;
begin
  select * into b from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'reserva_no_encontrada' using errcode = 'P0001';
  end if;
  if not privado.puede_administrar(b.venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  if b.estado <> 'pending_payment' then
    raise exception 'estado_no_valido' using errcode = 'P0001';
  end if;
  if b.expires_at <= now() then
    raise exception 'reserva_vencida' using errcode = 'P0001';
  end if;

  update public.bookings
     set estado = 'confirmed', sena_cobrada_en = now(), metodo_pago = p_metodo, expires_at = null
   where id = b.id
  returning * into b;
  return b;
end;
$$;

-- Transiciones permitidas:
--   pending_payment -> confirmed | cancelled
--   confirmed       -> completed (después del fin) | no_show (después del inicio) | cancelled
create or replace function public.cambiar_estado_reserva(
  p_booking_id uuid,
  p_estado text,
  p_motivo text default null
)
returns public.bookings
language plpgsql security definer set search_path = '' as $$
declare
  b public.bookings;
begin
  select * into b from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'reserva_no_encontrada' using errcode = 'P0001';
  end if;
  if not privado.puede_administrar(b.venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;

  if not (
    (b.estado = 'pending_payment' and p_estado in ('confirmed', 'cancelled'))
    or (b.estado = 'confirmed' and p_estado in ('completed', 'no_show', 'cancelled'))
  ) then
    raise exception 'transicion_invalida' using errcode = 'P0001';
  end if;

  if p_estado = 'completed' and b.termina_en > now() then
    raise exception 'turno_no_terminado' using errcode = 'P0001';
  end if;
  if p_estado = 'no_show' and b.inicia_en > now() then
    raise exception 'turno_no_comenzado' using errcode = 'P0001';
  end if;

  update public.bookings
     set estado = p_estado,
         expires_at = null,
         cancelado_en = case when p_estado = 'cancelled' then now() else null end,
         motivo_cancelacion = case when p_estado = 'cancelled'
           then coalesce(nullif(btrim(coalesce(p_motivo, '')), ''), 'local') else null end
   where id = b.id
  returning * into b;
  return b;
end;
$$;

-- Caja del local. El cobro de saldo nunca supera lo que falta cobrar de la reserva.
create or replace function public.registrar_movimiento_caja(
  p_venue_id uuid,
  p_tipo text,
  p_monto_centavos bigint,
  p_metodo text,
  p_concepto text,
  p_booking_id uuid default null
)
returns public.pos_transactions
language plpgsql security definer set search_path = '' as $$
declare
  b public.bookings;
  v_saldo bigint;
  v_mov public.pos_transactions;
begin
  if not privado.puede_administrar(p_venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;

  if p_tipo = 'cobro_saldo' then
    select * into b from public.bookings
     where id = p_booking_id and venue_id = p_venue_id
     for update;
    if not found then
      raise exception 'reserva_no_encontrada' using errcode = 'P0001';
    end if;
    if b.estado not in ('confirmed', 'completed') then
      raise exception 'estado_no_cobrable' using errcode = 'P0001';
    end if;

    v_saldo := b.monto_total_centavos
      - case when b.sena_cobrada_en is not null then b.monto_sena_centavos else 0 end
      - coalesce((
          select sum(t.monto_centavos) from public.pos_transactions t
           where t.booking_id = b.id and t.tipo = 'cobro_saldo'
        ), 0);

    if p_monto_centavos > v_saldo then
      raise exception 'supera_saldo' using errcode = 'P0001';
    end if;
  end if;

  insert into public.pos_transactions (venue_id, booking_id, tipo, concepto, monto_centavos, metodo_pago, registrado_por)
  values (p_venue_id, p_booking_id, p_tipo, btrim(p_concepto), p_monto_centavos, p_metodo, (select auth.uid()))
  returning * into v_mov;

  return v_mov;
end;
$$;

-- Bloquea un horario (lluvia, mantenimiento, torneo). No cancela reservas existentes:
-- las devuelve en reservas_afectadas para que el equipo decida.
create or replace function public.crear_bloqueo(
  p_venue_id uuid,
  p_resource_id uuid,
  p_motivo text,
  p_detalle text,
  p_inicia_en timestamptz,
  p_termina_en timestamptz
)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_afectadas jsonb;
begin
  if not privado.puede_administrar(p_venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;

  insert into public.venue_blocks (venue_id, resource_id, motivo, detalle, inicia_en, termina_en, creado_por)
  values (p_venue_id, p_resource_id, p_motivo, coalesce(p_detalle, ''), p_inicia_en, p_termina_en, (select auth.uid()))
  returning id into v_id;

  select coalesce(jsonb_agg(b.id), '[]'::jsonb) into v_afectadas
    from public.bookings b
   where b.venue_id = p_venue_id
     and (p_resource_id is null or b.resource_id = p_resource_id)
     and b.estado in ('pending_payment', 'confirmed')
     and tstzrange(b.inicia_en, b.termina_en, '[)') && tstzrange(p_inicia_en, p_termina_en, '[)');

  return jsonb_build_object('bloqueo_id', v_id, 'reservas_afectadas', v_afectadas);
end;
$$;

-- Reemplaza el horario semanal completo. p_horarios: [{"dia_semana":1,"abre_min":1080,"cierra_min":1440}, ...]
create or replace function public.reemplazar_horarios(p_venue_id uuid, p_horarios jsonb)
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  n integer;
begin
  if not privado.puede_administrar(p_venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  if jsonb_typeof(p_horarios) <> 'array' then
    raise exception 'formato_horarios_invalido' using errcode = 'P0001';
  end if;

  delete from public.operating_hours where venue_id = p_venue_id;

  begin
    insert into public.operating_hours (venue_id, dia_semana, abre_min, cierra_min)
    select p_venue_id,
           (h ->> 'dia_semana')::integer,
           (h ->> 'abre_min')::integer,
           (h ->> 'cierra_min')::integer
      from jsonb_array_elements(p_horarios) as h;
  exception when exclusion_violation then
    raise exception 'horarios_superpuestos' using errcode = 'P0001';
  end;

  get diagnostics n = row_count;
  return n;
end;
$$;

create or replace function public.guardar_recurso(
  p_venue_id uuid,
  p_id uuid,
  p_category_id uuid,
  p_nombre text,
  p_precio_base_centavos bigint,
  p_duracion_minutos integer,
  p_techada boolean default false,
  p_superficie text default null,
  p_activo boolean default true
)
returns public.resources
language plpgsql security definer set search_path = '' as $$
declare
  r public.resources;
begin
  if not privado.puede_administrar(p_venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;

  if p_id is null then
    insert into public.resources (venue_id, category_id, nombre, precio_base_centavos, duracion_minutos, techada, superficie, activo)
    values (p_venue_id, p_category_id, btrim(p_nombre), p_precio_base_centavos, p_duracion_minutos,
            coalesce(p_techada, false), p_superficie, coalesce(p_activo, true))
    returning * into r;
  else
    update public.resources
       set category_id = p_category_id,
           nombre = btrim(p_nombre),
           precio_base_centavos = p_precio_base_centavos,
           duracion_minutos = p_duracion_minutos,
           techada = coalesce(p_techada, false),
           superficie = p_superficie,
           activo = coalesce(p_activo, true)
     where id = p_id and venue_id = p_venue_id
    returning * into r;
    if not found then
      raise exception 'recurso_no_encontrado' using errcode = 'P0001';
    end if;
  end if;
  return r;
end;
$$;

create or replace function public.guardar_tarifa(
  p_venue_id uuid,
  p_id uuid,
  p_resource_id uuid,
  p_etiqueta text,
  p_dias_semana smallint[],
  p_desde_min integer,
  p_hasta_min integer,
  p_precio_centavos bigint,
  p_prioridad integer default 0,
  p_vigente_desde date default null,
  p_vigente_hasta date default null,
  p_activa boolean default true
)
returns public.pricing_rules
language plpgsql security definer set search_path = '' as $$
declare
  t public.pricing_rules;
begin
  if not privado.puede_administrar(p_venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;

  if p_id is null then
    insert into public.pricing_rules (
      venue_id, resource_id, etiqueta, dias_semana, desde_min, hasta_min, precio_centavos,
      prioridad, vigente_desde, vigente_hasta, activa
    ) values (
      p_venue_id, p_resource_id, btrim(p_etiqueta), p_dias_semana, p_desde_min, p_hasta_min, p_precio_centavos,
      coalesce(p_prioridad, 0), p_vigente_desde, p_vigente_hasta, coalesce(p_activa, true)
    ) returning * into t;
  else
    update public.pricing_rules
       set resource_id = p_resource_id,
           etiqueta = btrim(p_etiqueta),
           dias_semana = p_dias_semana,
           desde_min = p_desde_min,
           hasta_min = p_hasta_min,
           precio_centavos = p_precio_centavos,
           prioridad = coalesce(p_prioridad, 0),
           vigente_desde = p_vigente_desde,
           vigente_hasta = p_vigente_hasta,
           activa = coalesce(p_activa, true)
     where id = p_id and venue_id = p_venue_id
    returning * into t;
    if not found then
      raise exception 'tarifa_no_encontrada' using errcode = 'P0001';
    end if;
  end if;
  return t;
end;
$$;

-- Turnos fijos: crea una ocurrencia por semana, todas confirmadas. Si una sola choca, no se crea ninguna.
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
  v_rec uuid;
  v_fecha date;
  v_ini timestamptz;
  v_fin timestamptz;
  v_precio bigint;
  n integer := 0;
  i integer;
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
  select * into v from public.venues where id = r.venue_id;

  v_fecha := coalesce(p_fecha_inicio, (now() at time zone v.zona_horaria)::date);
  v_fecha := v_fecha + ((p_dia_semana - extract(dow from v_fecha)::integer + 7) % 7);

  insert into public.recurring_bookings (
    venue_id, resource_id, dia_semana, inicio_min, fin_min, nombre_cliente, telefono, fecha_inicio
  ) values (
    v.id, r.id, p_dia_semana, p_inicio_min, p_inicio_min + r.duracion_minutos,
    btrim(p_nombre), btrim(p_telefono), v_fecha
  ) returning id into v_rec;

  for i in 0 .. p_semanas - 1 loop
    v_ini := ((v_fecha + i * 7)::timestamp + make_interval(mins => p_inicio_min)) at time zone v.zona_horaria;
    begin
      v_fin := privado.validar_franja(r.id, v_ini);
      v_precio := public.precio_turno(r.id, v_ini);
      insert into public.bookings (
        venue_id, resource_id, contacto_nombre, contacto_telefono, inicia_en, termina_en,
        estado, monto_total_centavos, monto_sena_centavos, recurring_booking_id
      ) values (
        v.id, r.id, btrim(p_nombre), btrim(p_telefono), v_ini, v_fin,
        'confirmed', v_precio, 0, v_rec
      );
    exception
      when exclusion_violation then
        raise exception 'turno_ocupado' using errcode = 'P0001',
          detail = to_char(v_ini at time zone v.zona_horaria, 'DD/MM/YYYY HH24:MI');
      when sqlstate 'P0001' then
        raise exception '%', sqlerrm using errcode = 'P0001',
          detail = to_char(v_ini at time zone v.zona_horaria, 'DD/MM/YYYY HH24:MI');
    end;
    n := n + 1;
  end loop;

  return jsonb_build_object('turno_fijo_id', v_rec, 'turnos_creados', n);
end;
$$;

create or replace function public.cancelar_reserva_recurrente(p_recurrente_id uuid)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  t public.recurring_bookings;
  n integer;
begin
  select * into t from public.recurring_bookings where id = p_recurrente_id;
  if not found then
    raise exception 'turno_fijo_no_encontrado' using errcode = 'P0001';
  end if;
  if not privado.puede_administrar(t.venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;

  update public.recurring_bookings set estado = 'cancelada' where id = t.id;

  with x as (
    update public.bookings
       set estado = 'cancelled', cancelado_en = now(), expires_at = null, motivo_cancelacion = 'turno_fijo_cancelado'
     where recurring_booking_id = t.id
       and estado in ('pending_payment', 'confirmed')
       and inicia_en > now()
    returning 1
  )
  select count(*) into n from x;

  return jsonb_build_object('turno_fijo_id', t.id, 'turnos_cancelados', n);
end;
$$;

-- Calificación verificada: sólo el cliente de una reserva completada, una vez.
create or replace function public.calificar_reserva(
  p_booking_id uuid,
  p_puntaje integer,
  p_comentario text default null
)
returns public.reviews
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  b public.bookings;
  rv public.reviews;
begin
  if v_uid is null then
    raise exception 'sesion_requerida' using errcode = '42501';
  end if;
  select * into b from public.bookings where id = p_booking_id;
  if not found or b.customer_id is distinct from v_uid then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  if b.estado <> 'completed' then
    raise exception 'turno_no_completado' using errcode = 'P0001';
  end if;

  begin
    insert into public.reviews (booking_id, venue_id, customer_id, puntaje, comentario)
    values (b.id, b.venue_id, v_uid, p_puntaje, nullif(btrim(coalesce(p_comentario, '')), ''))
    returning * into rv;
  exception when unique_violation then
    raise exception 'ya_calificada' using errcode = 'P0001';
  end;

  return rv;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Alta y administración de locales.
-- ---------------------------------------------------------------------------------------------
-- Cualquier usuario registrado puede dar de alta un local. Queda 'pendiente' hasta que lo active la administración.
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
  v public.venues;
begin
  if v_uid is null then
    raise exception 'sesion_requerida' using errcode = '42501';
  end if;
  if not exists (select 1 from pg_timezone_names where name = p_zona_horaria) then
    raise exception 'zona_horaria_invalida' using errcode = 'P0001';
  end if;

  begin
    insert into public.venues (nombre, slug, direccion, ciudad, whatsapp, zona_horaria, estado)
    values (btrim(p_nombre), lower(btrim(p_slug)), btrim(p_direccion), btrim(p_ciudad),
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

-- Activar, suspender o archivar un local: sólo administración de la plataforma.
create or replace function public.cambiar_estado_local(p_venue_id uuid, p_estado text)
returns public.venues
language plpgsql security definer set search_path = '' as $$
declare
  v public.venues;
begin
  if not privado.es_super_admin() then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  update public.venues set estado = p_estado where id = p_venue_id returning * into v;
  if not found then
    raise exception 'local_no_encontrado' using errcode = 'P0001';
  end if;
  return v;
end;
$$;

-- Datos y políticas del local. La seña y la cancelación son decisiones de dinero: sólo el titular o la administración.
create or replace function public.actualizar_local(
  p_venue_id uuid,
  p_descripcion text,
  p_sena_porcentaje integer,
  p_cancelacion_horas integer,
  p_politica_cancelacion text,
  p_amenities jsonb,
  p_fotos text[]
)
returns public.venues
language plpgsql security definer set search_path = '' as $$
declare
  v public.venues;
begin
  if not (privado.es_titular(p_venue_id) or privado.es_super_admin()) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;

  update public.venues
     set descripcion = coalesce(p_descripcion, ''),
         sena_porcentaje = p_sena_porcentaje,
         cancelacion_horas = p_cancelacion_horas,
         politica_cancelacion = coalesce(p_politica_cancelacion, ''),
         amenities = coalesce(p_amenities, '{}'::jsonb),
         fotos = coalesce(p_fotos, '{}'::text[])
   where id = p_venue_id
  returning * into v;
  if not found then
    raise exception 'local_no_encontrado' using errcode = 'P0001';
  end if;
  return v;
end;
$$;

-- Cuenta de cobro: sólo la referencia pública de la cuenta conectada. Nunca un token.
create or replace function public.guardar_cuenta_cobro(
  p_venue_id uuid,
  p_proveedor text,
  p_cuenta_referencia text default null
)
returns public.venue_payment_accounts
language plpgsql security definer set search_path = '' as $$
declare
  c public.venue_payment_accounts;
begin
  if not (privado.es_titular(p_venue_id) or privado.es_super_admin()) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;

  insert into public.venue_payment_accounts (venue_id, proveedor, cuenta_referencia)
  values (p_venue_id, p_proveedor, nullif(btrim(coalesce(p_cuenta_referencia, '')), ''))
  on conflict (venue_id) do update
     set proveedor = excluded.proveedor,
         cuenta_referencia = excluded.cuenta_referencia,
         actualizado_en = now()
  returning * into c;
  return c;
end;
$$;

-- Expira las reservas con seña vencida. Lo corre pg_cron; no lo llama ningún cliente.
create or replace function public.expirar_reservas_pendientes()
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  n integer;
begin
  with x as (
    update public.bookings
       set estado = 'cancelled', cancelado_en = now(), expires_at = null, motivo_cancelacion = 'reserva_vencida'
     where estado = 'pending_payment' and expires_at <= now()
    returning 1
  )
  select count(*) into n from x;
  return n;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Permisos de ejecución. Se parte de cero y se abre lo que cada cliente necesita.
-- ---------------------------------------------------------------------------------------------
revoke all on function privado.puede_administrar(uuid) from public, anon, authenticated;
revoke all on function privado.validar_franja(uuid, timestamptz) from public, anon, authenticated;
revoke all on function public.precio_turno(uuid, timestamptz) from public, anon, authenticated;
revoke all on function public.expirar_reservas_pendientes() from public, anon, authenticated;

revoke all on function public.disponibilidad(uuid, date) from public, anon, authenticated;
revoke all on function public.consultar_reserva(text) from public, anon, authenticated;
revoke all on function public.puntaje_local(uuid) from public, anon, authenticated;
revoke all on function public.crear_reserva(uuid, timestamptz, text, text, text, text) from public, anon, authenticated;
revoke all on function public.cancelar_reserva(uuid, text, text) from public, anon, authenticated;
revoke all on function public.registrar_sena(uuid, text) from public, anon, authenticated;
revoke all on function public.cambiar_estado_reserva(uuid, text, text) from public, anon, authenticated;
revoke all on function public.registrar_movimiento_caja(uuid, text, bigint, text, text, uuid) from public, anon, authenticated;
revoke all on function public.crear_bloqueo(uuid, uuid, text, text, timestamptz, timestamptz) from public, anon, authenticated;
revoke all on function public.reemplazar_horarios(uuid, jsonb) from public, anon, authenticated;
revoke all on function public.guardar_recurso(uuid, uuid, uuid, text, bigint, integer, boolean, text, boolean) from public, anon, authenticated;
revoke all on function public.guardar_tarifa(uuid, uuid, uuid, text, smallint[], integer, integer, bigint, integer, date, date, boolean) from public, anon, authenticated;
revoke all on function public.crear_reserva_recurrente(uuid, integer, integer, text, text, integer, date) from public, anon, authenticated;
revoke all on function public.cancelar_reserva_recurrente(uuid) from public, anon, authenticated;
revoke all on function public.calificar_reserva(uuid, integer, text) from public, anon, authenticated;
revoke all on function public.crear_local(text, text, text, text, text, text) from public, anon, authenticated;
revoke all on function public.cambiar_estado_local(uuid, text) from public, anon, authenticated;
revoke all on function public.actualizar_local(uuid, text, integer, integer, text, jsonb, text[]) from public, anon, authenticated;
revoke all on function public.guardar_cuenta_cobro(uuid, text, text) from public, anon, authenticated;

grant execute on function public.actualizar_local(uuid, text, integer, integer, text, jsonb, text[]) to authenticated;
grant execute on function public.guardar_cuenta_cobro(uuid, text, text) to authenticated;
grant execute on function public.disponibilidad(uuid, date) to anon, authenticated;
grant execute on function public.consultar_reserva(text) to anon, authenticated;
grant execute on function public.puntaje_local(uuid) to anon, authenticated;
grant execute on function public.crear_reserva(uuid, timestamptz, text, text, text, text) to anon, authenticated;
grant execute on function public.cancelar_reserva(uuid, text, text) to anon, authenticated;

grant execute on function public.registrar_sena(uuid, text) to authenticated;
grant execute on function public.cambiar_estado_reserva(uuid, text, text) to authenticated;
grant execute on function public.registrar_movimiento_caja(uuid, text, bigint, text, text, uuid) to authenticated;
grant execute on function public.crear_bloqueo(uuid, uuid, text, text, timestamptz, timestamptz) to authenticated;
grant execute on function public.reemplazar_horarios(uuid, jsonb) to authenticated;
grant execute on function public.guardar_recurso(uuid, uuid, uuid, text, bigint, integer, boolean, text, boolean) to authenticated;
grant execute on function public.guardar_tarifa(uuid, uuid, uuid, text, smallint[], integer, integer, bigint, integer, date, date, boolean) to authenticated;
grant execute on function public.crear_reserva_recurrente(uuid, integer, integer, text, text, integer, date) to authenticated;
grant execute on function public.cancelar_reserva_recurrente(uuid) to authenticated;
grant execute on function public.calificar_reserva(uuid, integer, text) to authenticated;
grant execute on function public.crear_local(text, text, text, text, text, text) to authenticated;
grant execute on function public.cambiar_estado_local(uuid, text) to authenticated;

-- Job de expiración de señas cada minuto (si pg_cron está disponible en el proyecto).
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(j.jobname) from cron.job j where j.jobname = 'tuki-expirar-reservas';
    perform cron.schedule('tuki-expirar-reservas', '* * * * *', 'select public.expirar_reservas_pendientes()');
  end if;
end $$;
