-- Pruebas del modelo de turnos. Cada bloque corre con el rol real (postgres, anon, authenticated)
-- y falla con un mensaje claro si una regla no se cumple. Requiere entorno_local.sql y las tres migraciones.
--
-- psql -v ON_ERROR_STOP=1 -f supabase/tests/reservas.sql

\set ON_ERROR_STOP 1
set search_path = public, extensions;

-- Contexto compartido entre bloques (códigos, ids). Se borra al cerrar la sesión.
create temp table ctx (k text primary key, v text);
grant all on ctx to public;

-- Espera que la sentencia falle con un código de error que contenga p_codigo.
create or replace function pg_temp.espera_error(p_sql text, p_codigo text)
returns void language plpgsql as $$
declare
  ok boolean := false;
begin
  begin
    execute p_sql;
  exception when others then
    if sqlerrm like '%' || p_codigo || '%' then
      ok := true;
    else
      raise exception 'FALLO: se esperaba el error "%" y llegó: %', p_codigo, sqlerrm;
    end if;
  end;
  if not ok then
    raise exception 'FALLO: no ocurrió el error esperado "%"', p_codigo;
  end if;
end;
$$;

-- Hora local de Rafaela (America/Argentina/Buenos_Aires) como timestamptz.
create or replace function pg_temp.instante(p_fecha date, p_minutos integer)
returns timestamptz language sql immutable as $$
  select (p_fecha::timestamp + make_interval(mins => p_minutos)) at time zone 'America/Argentina/Buenos_Aires';
$$;

create or replace function pg_temp.afirma(p_cond boolean, p_mensaje text)
returns void language plpgsql as $$
begin
  if not coalesce(p_cond, false) then
    raise exception 'FALLO: %', p_mensaje;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 0. Usuarios. Los perfiles se crean por trigger al registrarse.
-- ---------------------------------------------------------------------------------------------
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000000a', 'dueno@test.local', '{"nombre":"Dueño"}'),
  ('00000000-0000-4000-8000-00000000000b', 'cliente@test.local', '{"nombre":"Cliente"}'),
  ('00000000-0000-4000-8000-00000000000c', 'otro@test.local', '{}'),
  ('00000000-0000-4000-8000-00000000000d', 'admin@test.local', '{}');

insert into public.plataforma_roles (user_id, rol) values ('00000000-0000-4000-8000-00000000000d', 'admin_general');

do $$
begin
  perform pg_temp.afirma((select count(*) from public.profiles) = 4, 'deben existir 4 perfiles por trigger');
  perform pg_temp.afirma((select nombre from public.profiles where id = '00000000-0000-4000-8000-00000000000b') = 'Cliente',
    'el nombre del perfil debe tomarse de raw_user_meta_data');
  perform pg_temp.afirma((select rol from public.profiles where id = '00000000-0000-4000-8000-00000000000b') = 'customer',
    'el rol por defecto es customer');
end $$;

-- ---------------------------------------------------------------------------------------------
-- 1. Permisos de perfil: el usuario no puede subir su propio rol.
-- ---------------------------------------------------------------------------------------------
do $$
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000b"}', true);
  perform pg_temp.espera_error(
    $q$update public.profiles set rol = 'super_admin' where id = '00000000-0000-4000-8000-00000000000b'$q$,
    'permission denied');
end $$;

-- ---------------------------------------------------------------------------------------------
-- 2. Alta de local: queda pendiente, es invisible al público y el titular lo ve.
-- ---------------------------------------------------------------------------------------------
do $$
declare
  v public.venues;
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a"}', true);
  v := public.crear_local('Complejo Central', 'complejo-central', 'Av. Test 1234', '+5493491000000');
  perform pg_temp.afirma(v.estado = 'pendiente', 'un local nuevo nace pendiente');
  perform pg_temp.afirma(v.zona_horaria = 'America/Argentina/Buenos_Aires', 'zona horaria por defecto Rafaela');
  insert into ctx values ('venue', v.id::text);
  perform pg_temp.espera_error(
    $q$select public.crear_local('Otro', 'complejo-central', 'Calle 2')$q$, 'slug_en_uso');
  perform pg_temp.espera_error(
    $q$select public.crear_local('Mayúsculas', 'Slug Malo', 'Calle 3')$q$, 'violates check constraint');
  perform pg_temp.espera_error(
    $q$select public.crear_local('Zona', 'zona-mala', 'Calle 4', null, 'Rafaela', 'Marte/Olympus')$q$, 'zona_horaria_invalida');
end $$;

do $$
begin
  set local role anon;
  perform set_config('request.jwt.claims', '{}', true);
  perform pg_temp.afirma((select count(*) from public.venues) = 0, 'un local pendiente no es visible para el público');
end $$;

-- Una persona que no es del equipo no puede publicar el local (cambiar_estado_local(uuid, boolean), la firma que usa la app).
do $$
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000c"}', true);
  perform pg_temp.espera_error(
    $q$select public.cambiar_estado_local((select v::uuid from ctx where k = 'venue'), true)$q$, 'permiso_denegado');
end $$;

-- Un local sin canchas ni horarios no se puede publicar, ni siquiera por quien lo administra (la plataforma incluida).
do $$
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000d"}', true);
  perform pg_temp.espera_error(
    $q$select public.cambiar_estado_local((select v::uuid from ctx where k = 'venue'), true)$q$, 'sin_canchas');
end $$;

-- Para seguir con las pruebas el local se deja activo (las canchas y los horarios se cargan en la sección 3).
update public.venues set estado = 'activo' where id = (select v::uuid from ctx where k = 'venue');

-- ---------------------------------------------------------------------------------------------
-- 3. Recursos, horarios y tarifas (titular).
-- ---------------------------------------------------------------------------------------------
do $$
declare
  cat_f5 uuid;
  r1 public.resources;
  r2 public.resources;
  n integer;
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a"}', true);
  select id into cat_f5 from public.categories where slug = 'futbol-5';
  r1 := public.guardar_recurso((select v::uuid from ctx where k = 'venue'), null, cat_f5,
          'Cancha 1', 1000000, 60, false, 'cesped_sintetico', true);
  r2 := public.guardar_recurso((select v::uuid from ctx where k = 'venue'), null, cat_f5,
          'Cancha 2', 1000000, 60, true, 'cesped_sintetico', true);
  insert into ctx values ('r1', r1.id::text), ('r2', r2.id::text);

  -- Horarios: lunes a domingo de 10:00 a 23:00. Un día con tramos superpuestos debe rechazarse.
  perform pg_temp.espera_error(
    $q$select public.reemplazar_horarios((select v::uuid from ctx where k = 'venue'),
         '[{"dia_semana":1,"abre_min":600,"cierra_min":900},{"dia_semana":1,"abre_min":800,"cierra_min":1000}]'::jsonb)$q$,
    'horarios_superpuestos');

  n := public.reemplazar_horarios((select v::uuid from ctx where k = 'venue'),
    (select jsonb_agg(jsonb_build_object('dia_semana', d, 'abre_min', 600, 'cierra_min', 1380))
       from generate_series(0, 6) as d));
  perform pg_temp.afirma(n = 7, 'deben guardarse 7 tramos de horario');

  -- Tarifa nocturna con luz: de 18:00 a 23:00, prioridad mayor que el precio base.
  perform public.guardar_tarifa((select v::uuid from ctx where k = 'venue'), null, null,
    'Tarifa nocturna con luz', null, 1080, 1380, 1500000, 10, null, null, true);
end $$;

-- Un recurso con duración que no es múltiplo de 15 no entra.
do $$
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a"}', true);
  perform pg_temp.espera_error(
    $q$select public.guardar_recurso((select v::uuid from ctx where k = 'venue'), null,
         (select id from public.categories where slug = 'padel'), 'Pádel raro', 100, 50, false, null, true)$q$,
    'violates check constraint');
end $$;

-- ---------------------------------------------------------------------------------------------
-- 4. Disponibilidad pública y precios por franja.
-- ---------------------------------------------------------------------------------------------
do $$
declare
  f date := (now() at time zone 'America/Argentina/Buenos_Aires')::date + 7;
  total integer;
  precio_19 bigint;
  precio_10 bigint;
begin
  set local role anon;
  perform set_config('request.jwt.claims', '{}', true);
  select count(*) into total from public.disponibilidad((select v::uuid from ctx where k = 'r1'), f);
  perform pg_temp.afirma(total = 13, 'de 10 a 23 con turnos de 60 min hay 13 franjas, hay ' || total);

  select d.precio_centavos into precio_19 from public.disponibilidad((select v::uuid from ctx where k = 'r1'), f) d
   where (d.turno_inicia_en at time zone 'America/Argentina/Buenos_Aires')::time = time '19:00';
  select d.precio_centavos into precio_10 from public.disponibilidad((select v::uuid from ctx where k = 'r1'), f) d
   where (d.turno_inicia_en at time zone 'America/Argentina/Buenos_Aires')::time = time '10:00';
  perform pg_temp.afirma(precio_19 = 1500000, 'el turno de 19:00 usa la tarifa nocturna, hay ' || precio_19);
  perform pg_temp.afirma(precio_10 = 1000000, 'el turno de 10:00 usa el precio base, hay ' || precio_10);
end $$;

-- ---------------------------------------------------------------------------------------------
-- 5. Reservas de invitados: contacto obligatorio, horario, solapamiento y bloqueos.
-- ---------------------------------------------------------------------------------------------
do $$
declare
  f date := (now() at time zone 'America/Argentina/Buenos_Aires')::date + 7;
  r1 uuid := (select v::uuid from ctx where k = 'r1');
  b public.bookings;
begin
  set local role anon;
  perform set_config('request.jwt.claims', '{}', true);

  perform pg_temp.espera_error(
    format($q$select public.crear_reserva('%s'::uuid, pg_temp.instante('%s'::date, 600))$q$, r1, f),
    'contacto_requerido');

  perform pg_temp.espera_error(
    format($q$select public.crear_reserva('%s'::uuid, pg_temp.instante('%s'::date, 540), 'X', '+5493490000001')$q$, r1, f),
    'fuera_de_horario');

  perform pg_temp.espera_error(
    format($q$select public.crear_reserva('%s'::uuid, pg_temp.instante('%s'::date, 630), 'X', '+5493490000001')$q$, r1, f),
    'fuera_de_horario');

  b := public.crear_reserva(r1, pg_temp.instante(f, 600), 'Juan Pérez', '+5493491111111');
  perform pg_temp.afirma(b.estado = 'confirmed', 'sin seña la reserva se confirma directo');
  perform pg_temp.afirma(b.monto_total_centavos = 1000000, 'el monto sale del servidor');
  insert into ctx values ('codigo_juan', b.codigo);

  perform pg_temp.espera_error(
    format($q$select public.crear_reserva('%s'::uuid, pg_temp.instante('%s'::date, 600), 'Otra', '+5493492222222')$q$, r1, f),
    'turno_ocupado');

  perform pg_temp.afirma(
    (select (public.consultar_reserva(b.codigo) ->> 'estado') = 'confirmed'),
    'consultar por código devuelve el estado');
  perform pg_temp.afirma(
    public.consultar_reserva('CODIGO-INEXISTENTE') is null,
    'un código inexistente no revela nada');
end $$;

-- La restricción de exclusión frena el solapamiento aun si alguien escribe sin pasar por la RPC.
do $$
declare
  f date := (now() at time zone 'America/Argentina/Buenos_Aires')::date + 7;
begin
  perform pg_temp.espera_error(
    format($q$insert into public.bookings (venue_id, resource_id, contacto_telefono, inicia_en, termina_en, estado, monto_total_centavos)
              select venue_id, id, '+5493493333333', pg_temp.instante('%s'::date, 630), pg_temp.instante('%s'::date, 690), 'confirmed', 1
                from public.resources where id = '%s'$q$, f, f, (select v from ctx where k = 'r1')),
    'reservas_sin_solapar');
end $$;

-- Otro recurso del mismo local sí puede reservarse a la misma hora.
do $$
declare
  f date := (now() at time zone 'America/Argentina/Buenos_Aires')::date + 7;
  b public.bookings;
begin
  set local role anon;
  perform set_config('request.jwt.claims', '{}', true);
  b := public.crear_reserva((select v::uuid from ctx where k = 'r2'), pg_temp.instante(f, 600), 'Ana', '+5493494444444');
  perform pg_temp.afirma(b.id is not null, 'cancha 2 libre a la misma hora');
end $$;

-- Bloqueos: lluvia en cancha 1 la semana siguiente. Devuelve las reservas afectadas, no las cancela.
do $$
declare
  f7 date := (now() at time zone 'America/Argentina/Buenos_Aires')::date + 7;
  f8 date := (now() at time zone 'America/Argentina/Buenos_Aires')::date + 8;
  res jsonb;
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a"}', true);
  res := public.crear_bloqueo((select v::uuid from ctx where k = 'venue'), (select v::uuid from ctx where k = 'r1'),
           'lluvia', 'Cancha anegada', pg_temp.instante(f7, 600), pg_temp.instante(f7, 660));
  perform pg_temp.afirma(jsonb_array_length(res -> 'reservas_afectadas') = 1,
    'el bloqueo informa 1 reserva afectada, informa ' || (res -> 'reservas_afectadas')::text);
end $$;

do $$
declare
  f8 date := (now() at time zone 'America/Argentina/Buenos_Aires')::date + 8;
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a"}', true);
  perform public.crear_bloqueo((select v::uuid from ctx where k = 'venue'), (select v::uuid from ctx where k = 'r1'),
    'mantenimiento', '', pg_temp.instante(f8, 600), pg_temp.instante(f8, 720));
  set local role anon;
  perform set_config('request.jwt.claims', '{}', true);
  perform pg_temp.espera_error(
    format($q$select public.crear_reserva('%s'::uuid, pg_temp.instante('%s'::date, 600), 'Bloq', '+5493495555555')$q$,
      (select v from ctx where k = 'r1'), f8),
    'bloqueado');
  perform public.crear_reserva((select v::uuid from ctx where k = 'r1'), pg_temp.instante(f8, 780), 'Bloq', '+5493495555555');
end $$;

-- ---------------------------------------------------------------------------------------------
-- 6. Seña: pending_payment bloquea el turno y vence solo; registrar_sena confirma.
-- ---------------------------------------------------------------------------------------------
do $$
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a"}', true);
  perform public.actualizar_local((select v::uuid from ctx where k = 'venue'), 'Dos canchas techadas y cristal.',
    20, 24, 'Cancelación sin cargo hasta 24 horas antes.', '{"vestuarios": true}'::jsonb, '{}'::text[]);
  perform public.guardar_cuenta_cobro((select v::uuid from ctx where k = 'venue'), 'transferencia', 'CBU terminada en 0042');
end $$;

do $$
declare
  f9 date := (now() at time zone 'America/Argentina/Buenos_Aires')::date + 9;
  b public.bookings;
begin
  set local role anon;
  perform set_config('request.jwt.claims', '{}', true);
  b := public.crear_reserva((select v::uuid from ctx where k = 'r1'), pg_temp.instante(f9, 1140), 'Seña', '+5493496666666');
  perform pg_temp.afirma(b.estado = 'pending_payment', 'con seña la reserva queda pendiente de pago');
  perform pg_temp.afirma(b.monto_sena_centavos = 300000, 'la seña es el 20% del total nocturno, hay ' || b.monto_sena_centavos);
  perform pg_temp.afirma(b.expires_at is not null and b.expires_at > now(), 'la reserva pendiente tiene vencimiento');
  insert into ctx values ('codigo_sena', b.codigo), ('id_sena', b.id::text);
end $$;

do $$
declare
  b public.bookings;
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a"}', true);
  b := public.registrar_sena((select v::uuid from ctx where k = 'id_sena'), 'transferencia');
  perform pg_temp.afirma(b.estado = 'confirmed' and b.sena_cobrada_en is not null, 'registrar seña confirma la reserva');
  perform pg_temp.espera_error(
    format($q$select public.registrar_sena('%s'::uuid, 'efectivo')$q$, b.id), 'estado_no_valido');
end $$;

-- Vencimiento: una seña sin pagar se libera y otro cliente puede tomar el mismo turno.
do $$
declare
  f9 date := (now() at time zone 'America/Argentina/Buenos_Aires')::date + 9;
  b public.bookings;
  liberada integer;
begin
  set local role anon;
  perform set_config('request.jwt.claims', '{}', true);
  b := public.crear_reserva((select v::uuid from ctx where k = 'r2'), pg_temp.instante(f9, 1140), 'Vence', '+5493497777777');
  insert into ctx values ('id_vence', b.id::text);
  reset role;
  update public.bookings set expires_at = now() - interval '1 minute' where id = b.id;
  set local role anon;
  perform set_config('request.jwt.claims', '{}', true);
  b := public.crear_reserva((select v::uuid from ctx where k = 'r2'), pg_temp.instante(f9, 1140), 'Nuevo', '+5493498888888');
  perform pg_temp.afirma(b.estado = 'pending_payment', 'el nuevo cliente toma el turno vencido');
  reset role;
  perform pg_temp.afirma(
    (select estado from public.bookings where id = (select v::uuid from ctx where k = 'id_vence')) = 'cancelled',
    'la seña vencida queda cancelada');
  update public.bookings set expires_at = now() - interval '1 minute' where id = b.id;
  liberada := public.expirar_reservas_pendientes();
  perform pg_temp.afirma(liberada = 1, 'el job de expiración libera 1 reserva, libera ' || liberada);
end $$;

-- ---------------------------------------------------------------------------------------------
-- 7. Cancelación: invitado con código, plazo de cancelación.
-- ---------------------------------------------------------------------------------------------
do $$
declare
  b public.bookings;
begin
  set local role anon;
  perform set_config('request.jwt.claims', '{}', true);
  b := public.cancelar_reserva(null, (select v from ctx where k = 'codigo_juan'), 'Cambié de día');
  perform pg_temp.afirma(b.estado = 'cancelled' and b.cancelado_en is not null, 'el invitado cancela con su código');
  perform pg_temp.afirma(b.motivo_cancelacion = 'Cambié de día', 'el motivo queda guardado');
  perform pg_temp.espera_error(
    format($q$select public.cancelar_reserva(null, '%s')$q$, (select v from ctx where k = 'codigo_juan')),
    'estado_no_cancelable');
end $$;

-- Dentro del plazo de cancelación no se puede cancelar sin el equipo.
do $$
declare
  f10 date := (now() at time zone 'America/Argentina/Buenos_Aires')::date + 10;
  b public.bookings;
begin
  set local role anon;
  perform set_config('request.jwt.claims', '{}', true);
  b := public.crear_reserva((select v::uuid from ctx where k = 'r2'), pg_temp.instante(f10, 600), 'Plazo', '+5493499999999');
  reset role;
  update public.bookings set inicia_en = now() + interval '2 hours', termina_en = now() + interval '3 hours' where id = b.id;
  set local role anon;
  perform set_config('request.jwt.claims', '{}', true);
  perform pg_temp.espera_error(
    format($q$select public.cancelar_reserva(null, '%s')$q$, b.codigo), 'fuera_de_plazo_cancelacion');
end $$;

-- ---------------------------------------------------------------------------------------------
-- 8. Caja del local: cobro de saldo sin superar lo que falta, y venta de buffet.
-- ---------------------------------------------------------------------------------------------
do $$
declare
  f7 date := (now() at time zone 'America/Argentina/Buenos_Aires')::date + 7;
  b_id uuid;
  mov public.pos_transactions;
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a"}', true);
  select id into b_id from public.bookings
   where resource_id = (select v::uuid from ctx where k = 'r2') and inicia_en = pg_temp.instante(f7, 600);
  -- La reserva de Ana (cancha 2) está confirmada a las 10:00 y cuesta 1.000.000.
  mov := public.registrar_movimiento_caja((select v::uuid from ctx where k = 'venue'), 'cobro_saldo', 600000, 'efectivo', 'Saldo', b_id);
  perform pg_temp.afirma(mov.monto_centavos = 600000, 'el cobro de saldo se registra');
  perform pg_temp.espera_error(
    format($q$select public.registrar_movimiento_caja('%s'::uuid, 'cobro_saldo', 500000, 'efectivo', 'Demasiado', '%s'::uuid)$q$,
      (select v from ctx where k = 'venue'), b_id), 'supera_saldo');
  mov := public.registrar_movimiento_caja((select v::uuid from ctx where k = 'venue'), 'venta_extra', 25000, 'tarjeta', 'Gaseosa', null);
  perform pg_temp.afirma(mov.tipo = 'venta_extra', 'venta de buffet sin reserva');
end $$;

-- ---------------------------------------------------------------------------------------------
-- 8b. Caja combinada: caja_movimientos() suma la seña cobrada a mano a los movimientos de pos_transactions.
-- ---------------------------------------------------------------------------------------------
do $$
declare
  f11 date := (now() at time zone 'America/Argentina/Buenos_Aires')::date + 11;
  vid uuid := (select v::uuid from ctx where k = 'venue');
  b public.bookings;
  n_pos integer;
  n_sena integer;
  saldo_antes bigint;
  saldo_despues bigint;
  mov public.pos_transactions;
  fila record;
begin
  -- Una reserva nueva con seña pendiente (invitado), que el titular cobra a mano.
  set local role anon;
  perform set_config('request.jwt.claims', '{}', true);
  b := public.crear_reserva((select v::uuid from ctx where k = 'r1'), pg_temp.instante(f11, 1140), 'Caja Seña', '+5493496000111');
  perform pg_temp.afirma(b.estado = 'pending_payment' and b.monto_sena_centavos > 0, 'la reserva de prueba pide seña');
  insert into ctx values ('id_caja_sena', b.id::text);

  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a"}', true);
  select count(*) into n_sena from public.caja_movimientos(vid, now() - interval '1 day', now() + interval '1 day') where tipo = 'sena';
  b := public.registrar_sena(b.id, 'transferencia');
  perform pg_temp.afirma(b.sena_registrada_por = '00000000-0000-4000-8000-00000000000a', 'registrar_sena guarda quién la registró');

  -- La seña aparece una sola vez, con su medio, concepto, monto y reserva.
  select count(*) into n_pos from public.caja_movimientos(vid, now() - interval '1 day', now() + interval '1 day') where booking_id = b.id;
  perform pg_temp.afirma(n_pos = 1, 'la seña aparece una vez en Caja, hay ' || n_pos);
  select * into fila from public.caja_movimientos(vid, now() - interval '1 day', now() + interval '1 day') where booking_id = b.id;
  perform pg_temp.afirma(fila.tipo = 'sena' and fila.concepto = 'Seña del turno' and fila.metodo_pago = 'transferencia'
    and fila.monto_centavos = b.monto_sena_centavos and fila.contacto_nombre = 'Caja Seña' and fila.turno_cancelado = false,
    'la fila de seña trae tipo, concepto, medio, monto y cliente');
  perform pg_temp.afirma(
    (select count(*) from public.caja_movimientos(vid, now() - interval '1 day', now() + interval '1 day') where tipo = 'sena') = n_sena + 1,
    'hay exactamente una seña más');

  -- El saldo no cambia por la seña (la fórmula sigue siendo total - seña cobrada - cobros de saldo).
  -- Un cobro de saldo posterior no duplica la seña ni la reemplaza.
  mov := public.registrar_movimiento_caja(vid, 'cobro_saldo', b.monto_total_centavos - b.monto_sena_centavos, 'efectivo', 'Saldo', b.id);
  perform pg_temp.afirma(mov.monto_centavos = b.monto_total_centavos - b.monto_sena_centavos, 'el saldo cobrable es total menos seña');
  perform pg_temp.espera_error(
    format($q$select public.registrar_movimiento_caja('%s'::uuid, 'cobro_saldo', 1, 'efectivo', 'Extra', '%s'::uuid)$q$, vid, b.id), 'supera_saldo');
  perform pg_temp.afirma(
    (select count(*) from public.caja_movimientos(vid, now() - interval '1 day', now() + interval '1 day') where booking_id = b.id and tipo = 'sena') = 1,
    'tras el cobro de saldo la seña sigue apareciendo una sola vez');
  perform pg_temp.afirma(
    (select count(*) from public.caja_movimientos(vid, now() - interval '1 day', now() + interval '1 day') where booking_id = b.id) = 2,
    'la reserva suma dos movimientos: la seña y el saldo');

  -- Fuera del rango no aparece.
  perform pg_temp.afirma(
    (select count(*) from public.caja_movimientos(vid, now() - interval '3 days', now() - interval '2 days') where booking_id = b.id) = 0,
    'una seña de hoy no aparece en un rango anterior');

  -- Un turno cancelado con la seña cobrada sigue apareciendo, marcado.
  perform public.cambiar_estado_reserva(b.id, 'cancelled', 'Prueba de caja');
  select * into fila from public.caja_movimientos(vid, now() - interval '1 day', now() + interval '1 day') where booking_id = b.id and tipo = 'sena';
  perform pg_temp.afirma(fila.turno_cancelado = true and fila.monto_centavos = b.monto_sena_centavos,
    'la seña de un turno cancelado aparece marcada como turno cancelado');

  -- Las señas anteriores a esta migración (sin autor) también figuran.
  reset role;
  update public.bookings set sena_registrada_por = null where id = b.id;
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a"}', true);
  perform pg_temp.afirma(
    (select count(*) from public.caja_movimientos(vid, now() - interval '1 day', now() + interval '1 day') where booking_id = b.id and tipo = 'sena') = 1,
    'una seña sin autor sigue apareciendo');

  -- Una seña sin medio de pago registrado figura "sin dato" (metodo_pago nulo), no como efectivo.
  reset role;
  update public.bookings set metodo_pago = null where id = b.id;
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a"}', true);
  select * into fila from public.caja_movimientos(vid, now() - interval '1 day', now() + interval '1 day') where booking_id = b.id and tipo = 'sena';
  perform pg_temp.afirma(fila.metodo_pago is null and fila.monto_centavos = b.monto_sena_centavos,
    'una seña sin medio registrado se informa sin dato, no como efectivo');

  -- Rango inválido.
  perform pg_temp.espera_error(
    format($q$select * from public.caja_movimientos('%s'::uuid, now(), now() - interval '1 day')$q$, vid), 'rango_invalido');
end $$;

-- Permisos: quien no es del equipo recibe sin_permiso; anon y el público no pueden ejecutarla.
do $$
declare
  vid uuid := (select v::uuid from ctx where k = 'venue');
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000c"}', true);
  perform pg_temp.espera_error(
    format($q$select * from public.caja_movimientos('%s'::uuid, now() - interval '1 day', now() + interval '1 day')$q$, vid), 'sin_permiso');
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000b"}', true);
  perform pg_temp.espera_error(
    format($q$select * from public.caja_movimientos('%s'::uuid, now() - interval '1 day', now() + interval '1 day')$q$, vid), 'sin_permiso');
  set local role anon;
  perform set_config('request.jwt.claims', '{}', true);
  perform pg_temp.espera_error(
    format($q$select * from public.caja_movimientos('%s'::uuid, now() - interval '1 day', now() + interval '1 day')$q$, vid), 'permission denied');
  reset role;
  perform pg_temp.afirma(
    not has_function_privilege('anon', 'public.caja_movimientos(uuid, timestamptz, timestamptz)', 'execute')
    and has_function_privilege('authenticated', 'public.caja_movimientos(uuid, timestamptz, timestamptz)', 'execute'),
    'caja_movimientos: sin EXECUTE para anon, con EXECUTE para authenticated');
  perform pg_temp.afirma(
    (select p.prosecdef and p.proconfig @> array['search_path=""'] from pg_proc p where p.oid = 'public.caja_movimientos(uuid, timestamptz, timestamptz)'::regprocedure),
    'caja_movimientos es security definer con search_path vacío');
end $$;

-- ---------------------------------------------------------------------------------------------
-- 9. Estados del turno y calificaciones verificadas.
-- ---------------------------------------------------------------------------------------------
do $$
declare
  f11 date := (now() at time zone 'America/Argentina/Buenos_Aires')::date + 11;
  b public.bookings;
  rv public.reviews;
begin
  -- Un cliente registrado reserva para pasado mañana... simulado como completado.
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000b"}', true);
  b := public.crear_reserva((select v::uuid from ctx where k = 'r1'), pg_temp.instante(f11, 600));
  perform pg_temp.afirma(b.customer_id = '00000000-0000-4000-8000-00000000000b', 'la reserva queda a nombre del cliente logueado');
  insert into ctx values ('id_cliente', b.id::text);

  perform pg_temp.espera_error(
    format($q$select public.calificar_reserva('%s'::uuid, 5, 'Antes de jugar')$q$, b.id), 'turno_no_completado');

  -- Con seña del 20%, la reserva nace pendiente de pago: no puede pasar directo a completada.
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a"}', true);
  perform pg_temp.afirma(b.estado = 'pending_payment', 'con seña activa el turno nace pendiente de pago');
  perform pg_temp.espera_error(
    format($q$select public.cambiar_estado_reserva('%s'::uuid, 'completed')$q$, b.id), 'transicion_invalida');
  perform public.registrar_sena(b.id, 'transferencia');
  perform pg_temp.espera_error(
    format($q$select public.cambiar_estado_reserva('%s'::uuid, 'completed')$q$, b.id), 'turno_no_terminado');

  reset role;
  update public.bookings set inicia_en = now() - interval '2 hours', termina_en = now() - interval '1 hour' where id = b.id;
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a"}', true);
  perform public.cambiar_estado_reserva(b.id, 'completed');

  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000c"}', true);
  perform pg_temp.espera_error(
    format($q$select public.calificar_reserva('%s'::uuid, 5, 'Ajena')$q$, b.id), 'sin_permiso');

  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000b"}', true);
  rv := public.calificar_reserva(b.id, 4, '  Muy buena la cancha  ');
  perform pg_temp.afirma(rv.puntaje = 4 and rv.comentario = 'Muy buena la cancha', 'la calificación se guarda y se recorta');
  perform pg_temp.espera_error(
    format($q$select public.calificar_reserva('%s'::uuid, 3)$q$, b.id), 'ya_calificada');

  perform set_config('request.jwt.claims', '{}', true);
  set local role anon;
  perform pg_temp.afirma((select (public.resenas_local((select v::uuid from ctx where k = 'venue')) ->> 'cantidad')::int) = 1,
    'el público ve la cantidad de calificaciones');
  perform pg_temp.afirma((select (public.resenas_local((select v::uuid from ctx where k = 'venue')) ->> 'promedio')::numeric) = 4.0,
    'el promedio público es 4.0');
  -- puntaje_local ya no es ejecutable (migración 39): la ficha usa resenas_local.
  perform pg_temp.espera_error($q$select public.puntaje_local(gen_random_uuid())$q$, 'permission denied');
end $$;

-- ---------------------------------------------------------------------------------------------
-- 9b. Reseñas públicas: resenas_local() muestra promedio, cantidad y últimas, sin apellido completo.
-- ---------------------------------------------------------------------------------------------
do $$
declare
  r jsonb;
  v uuid := (select c.v::uuid from ctx c where c.k = 'venue');
begin
  reset role;
  update public.profiles set nombre = 'Lucía María', apellido = 'Fernández' where id = '00000000-0000-4000-8000-00000000000b';
  set local role anon;
  perform set_config('request.jwt.claims', '{}', true);
  r := public.resenas_local(v, 10);
  perform pg_temp.afirma((r ->> 'cantidad')::int = 1 and (r ->> 'promedio')::numeric = 4.0, 'reseñas: promedio 4.0 y una reseña');
  perform pg_temp.afirma(jsonb_array_length(r -> 'ultimas') = 1, 'reseñas: una reseña en la lista');
  perform pg_temp.afirma(r -> 'ultimas' -> 0 ->> 'comentario' = 'Muy buena la cancha' and (r -> 'ultimas' -> 0 ->> 'puntaje')::int = 4,
    'reseñas: comentario y puntaje visibles al público');
  perform pg_temp.afirma(r -> 'ultimas' -> 0 ->> 'autor' = 'Lucía F.', 'reseñas: del autor sólo nombre de pila e inicial del apellido');
  perform pg_temp.afirma(not (r -> 'ultimas' -> 0) ? 'customer_id' and not (r -> 'ultimas' -> 0) ? 'booking_id',
    'reseñas: no se expone la cuenta ni la reserva');
  perform pg_temp.afirma(public.resenas_local(v, 0) -> 'ultimas' is not null, 'reseñas: el límite se acota (0 se trata como 1)');
  perform pg_temp.afirma(public.resenas_local(gen_random_uuid(), 5) is null, 'reseñas: un local que no existe devuelve null');
  perform pg_temp.afirma(has_function_privilege('anon', 'public.resenas_local(uuid, integer)', 'execute'), 'reseñas: anon puede ejecutarla');
  perform pg_temp.espera_error($q$select * from public.reviews$q$, 'permission denied');
end $$;

-- ---------------------------------------------------------------------------------------------
-- 9c. Moderación de reseñas: reportar, ocultar (titular), ocultar y restaurar (plataforma). Ocultar no borra.
-- ---------------------------------------------------------------------------------------------
do $$
declare
  v uuid := (select c.v::uuid from ctx c where c.k = 'venue');
  rid uuid;
  r jsonb;
  n integer;
begin
  reset role;
  rid := (select id from public.reviews where venue_id = v limit 1);

  -- Reportar: sólo con sesión, no la propia, una vez por persona, con motivo.
  set local role anon;
  perform set_config('request.jwt.claims', '{}', true);
  perform pg_temp.espera_error(format($q$select public.reportar('resena', '%s'::uuid, 'Contenido ofensivo')$q$, rid), 'permission denied');
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000b"}', true);
  perform pg_temp.espera_error(format($q$select public.reportar('resena', '%s'::uuid, 'Contenido ofensivo')$q$, rid), 'resena_propia');
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000c"}', true);
  perform pg_temp.espera_error(format($q$select public.reportar('resena', '%s'::uuid, 'no')$q$, rid), 'motivo_invalido');
  perform pg_temp.espera_error($q$select public.reportar('resena', gen_random_uuid(), 'Contenido ofensivo')$q$, 'no_encontrado');
  perform public.reportar('resena', rid, 'Contenido ofensivo');
  perform pg_temp.espera_error(format($q$select public.reportar('resena', '%s'::uuid, 'Contenido ofensivo')$q$, rid), 'ya_reportado');

  -- Cola de la plataforma: sólo el admin general; el titular y otra persona no la ven.
  perform pg_temp.espera_error($q$select * from public.listar_resenas_reportadas()$q$, 'permiso_denegado');
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a"}', true);
  perform pg_temp.espera_error($q$select * from public.listar_resenas_reportadas()$q$, 'permiso_denegado');
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000d"}', true);
  perform pg_temp.afirma((select count(*) from public.listar_resenas_reportadas()) = 1
    and (select comentario from public.listar_resenas_reportadas()) = 'Muy buena la cancha'
    and (select total_reportes from public.listar_resenas_reportadas()) = 1, 'moderación: la cola muestra la reseña reportada');

  -- Panel del local: el equipo ve la reseña con sus reportes abiertos; otra persona no.
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a"}', true);
  perform pg_temp.afirma((select count(*) from public.listar_resenas_panel(v)) = 1
    and (select reportes_abiertos from public.listar_resenas_panel(v)) = 1, 'moderación: el panel muestra 1 reseña con 1 reporte abierto');
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000c"}', true);
  perform pg_temp.espera_error(format($q$select * from public.listar_resenas_panel('%s'::uuid)$q$, v), 'permiso_denegado');

  -- Ocultar: no lo hace cualquiera; el titular sí, y los reportes abiertos quedan resueltos.
  perform pg_temp.espera_error(format($q$select public.moderar_resena('%s'::uuid, true)$q$, rid), 'permiso_denegado');
  set local role anon;
  perform set_config('request.jwt.claims', '{}', true);
  perform pg_temp.espera_error(format($q$select public.moderar_resena('%s'::uuid, true)$q$, rid), 'permission denied');
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a"}', true);
  perform pg_temp.afirma((public.moderar_resena(rid, true)).oculta, 'moderación: el titular oculta la reseña');
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000d"}', true);
  perform pg_temp.afirma((select count(*) from public.listar_resenas_reportadas('resuelto')) = 1, 'moderación: ocultar resuelve el reporte');
  reset role;
  perform pg_temp.afirma((select count(*) from public.reviews where id = rid) = 1, 'moderación: ocultar no borra la reseña');
  set local role anon;
  perform set_config('request.jwt.claims', '{}', true);
  r := public.resenas_local(v, 10);
  perform pg_temp.afirma((r ->> 'cantidad')::int = 0 and (r ->> 'promedio')::numeric = 0 and jsonb_array_length(r -> 'ultimas') = 0,
    'moderación: la reseña oculta no cuenta en el promedio ni se lista');

  -- Una reseña oculta ya no se reporta. El titular no la restaura; la plataforma sí, y entonces el titular no la vuelve a ocultar.
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000c"}', true);
  perform pg_temp.espera_error(format($q$select public.reportar('resena', '%s'::uuid, 'Otra vez')$q$, rid), 'no_encontrado');
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a"}', true);
  perform pg_temp.espera_error(format($q$select public.moderar_resena('%s'::uuid, false)$q$, rid), 'permiso_denegado');
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000d"}', true);
  perform pg_temp.afirma(not (public.moderar_resena(rid, false)).oculta, 'moderación: la plataforma restaura la reseña');
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a"}', true);
  perform pg_temp.espera_error(format($q$select public.moderar_resena('%s'::uuid, true)$q$, rid), 'resena_restaurada_por_plataforma');
  set local role anon;
  perform set_config('request.jwt.claims', '{}', true);
  perform pg_temp.afirma((public.resenas_local(v, 10) ->> 'cantidad')::int = 1, 'moderación: restaurada, vuelve a contar');
  reset role;
  perform pg_temp.afirma((select count(*) from public.audit_log where tabla = 'reviews' and accion in ('ocultar_resena', 'restaurar_resena')) = 2,
    'moderación: ocultar y restaurar quedan en la bitácora');
end $$;

-- ---------------------------------------------------------------------------------------------
-- 9d. Advisors (09/12/2026): ninguna clave foránea sin índice, una sola política de lectura en venue_extras,
--     y las tablas con RLS sin políticas siguen cerradas (sólo se llegan por funciones).
-- ---------------------------------------------------------------------------------------------
do $$
declare
  n integer;
begin
  reset role;
  select count(*) into n
    from pg_constraint c
    join pg_class cl on cl.oid = c.conrelid
    join pg_namespace ns on ns.oid = cl.relnamespace
   where c.contype = 'f' and ns.nspname = 'public'
     and not exists (select 1 from pg_index i where i.indrelid = c.conrelid and i.indisvalid
                      and (i.indkey::int2[])[0:cardinality(c.conkey) - 1] = c.conkey);
  perform pg_temp.afirma(n = 0, 'advisors: hay ' || n || ' claves foráneas sin índice');
  perform pg_temp.afirma((select count(*) from pg_policy where polrelid = 'public.venue_extras'::regclass and polcmd = 'r') = 1,
    'advisors: venue_extras tiene una sola política de lectura');
  perform pg_temp.afirma(
    (select count(*) from pg_class c join pg_namespace ns on ns.oid = c.relnamespace
      where c.relrowsecurity and ns.nspname in ('public', 'privado')
        and not exists (select 1 from pg_policy p where p.polrelid = c.oid)) = 5,
    'advisors: son 5 las tablas con RLS sin políticas (cliente_local, reportes, torneo_inscripciones, turno_enlaces, privado.clave_dni; webhook_events se borró con Mercado Pago)');
  perform pg_temp.afirma(not exists (
    select 1 from pg_class c join pg_namespace ns on ns.oid = c.relnamespace
     where c.relrowsecurity and ns.nspname in ('public', 'privado')
       and not exists (select 1 from pg_policy p where p.polrelid = c.oid)
       and (has_table_privilege('anon', c.oid, 'select,insert,update,delete')
         or has_table_privilege('authenticated', c.oid, 'select,insert,update,delete'))),
    'advisors: las tablas con RLS sin políticas no dan acceso directo a anon ni a authenticated');
  perform pg_temp.afirma(not has_function_privilege('anon', 'public.puntaje_local(uuid)', 'execute')
    and not has_function_privilege('authenticated', 'public.puntaje_local(uuid)', 'execute'), 'advisors: puntaje_local sin EXECUTE');
  perform pg_temp.afirma(to_regprocedure('public.cambiar_estado_local(uuid, text)') is null
    and to_regprocedure('public.cambiar_estado_local(uuid, boolean)') is not null,
    'advisors: la sobrecarga cambiar_estado_local(uuid, text) ya no existe; queda la de publicar (uuid, boolean)');
  -- Toda función SECURITY DEFINER del esquema público tiene search_path vacío.
  perform pg_temp.afirma(not exists (
    select 1 from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
     where ns.nspname in ('public', 'privado') and p.prosecdef and not ('search_path=""' = any(coalesce(p.proconfig, '{}'::text[])))),
    'advisors: toda función SECURITY DEFINER tiene search_path vacío');
end $$;

-- ---------------------------------------------------------------------------------------------
-- 10. Turnos fijos: una ocurrencia por semana; si una choca, no se crea ninguna.
-- ---------------------------------------------------------------------------------------------
do $$
declare
  res jsonb;
  f_base date := (now() at time zone 'America/Argentina/Buenos_Aires')::date + 20;
  dow smallint := extract(dow from ((now() at time zone 'America/Argentina/Buenos_Aires')::date + 20))::smallint;
  antes integer;
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a"}', true);
  res := public.crear_reserva_recurrente((select v::uuid from ctx where k = 'r2'), dow, 1080, 'Liga Martes', '+5493490101010', 4, f_base);
  perform pg_temp.afirma((res ->> 'turnos_creados')::int = 4, 'un turno fijo de 4 semanas crea 4 reservas');
  perform pg_temp.afirma(
    (select count(*) from public.bookings where recurring_booking_id = (res ->> 'turno_fijo_id')::uuid) = 4,
    'las 4 ocurrencias quedan vinculadas al turno fijo');

  -- Choca con la reserva de Ana (cancha 2, 10:00, día +7): ninguna ocurrencia se crea.
  antes := (select count(*) from public.recurring_bookings where resource_id = (select v::uuid from ctx where k = 'r2'));
  perform pg_temp.espera_error(
    format($q$select public.crear_reserva_recurrente('%s'::uuid, %s::smallint, 600, 'Choque', '+5493490202020', 2, '%s'::date)$q$,
      (select v from ctx where k = 'r2'), extract(dow from ((now() at time zone 'America/Argentina/Buenos_Aires')::date + 7))::int,
      (now() at time zone 'America/Argentina/Buenos_Aires')::date + 7), 'turno_ocupado');
  perform pg_temp.afirma(
    (select count(*) from public.recurring_bookings where resource_id = (select v::uuid from ctx where k = 'r2')) = antes,
    'un turno fijo que choca no deja filas a medio crear');
end $$;

-- ---------------------------------------------------------------------------------------------
-- 11. Lectura por rol: el cliente sólo ve lo suyo, el público no ve reservas ni datos de cobro.
-- ---------------------------------------------------------------------------------------------
do $$
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000c"}', true);
  perform pg_temp.afirma((select count(*) from public.bookings) = 0,
    'otro cliente no ve reservas ajenas');
end $$;

do $$
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000b"}', true);
  perform pg_temp.afirma((select count(*) from public.bookings) = 1,
    'el cliente ve sólo su reserva, hay ' || (select count(*) from public.bookings));
  perform pg_temp.afirma((select count(*) from public.venue_payment_accounts) = 0,
    'un cliente sin relación con el local no ve la cuenta de cobro');
end $$;

do $$
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a"}', true);
  perform pg_temp.afirma((select count(*) from public.venue_payment_accounts) = 1,
    'el titular ve su cuenta de cobro');
  perform pg_temp.afirma((select count(*) from public.pos_transactions) >= 2,
    'el equipo ve la caja del local');
end $$;

do $$
begin
  set local role anon;
  perform set_config('request.jwt.claims', '{}', true);
  perform pg_temp.espera_error($q$select count(*) from public.bookings$q$, 'permission denied');
  perform pg_temp.afirma((select count(*) from public.venues) = 1, 'el local activo es público');
  perform pg_temp.espera_error($q$insert into public.venues (slug, nombre, direccion) values ('x-x-x', 'Intruso', 'Nada')$q$, 'permission denied');
  perform pg_temp.espera_error($q$select * from public.venue_members$q$, 'permission denied');
end $$;

-- Ninguna función interna queda expuesta a clientes.
do $$
begin
  perform pg_temp.afirma(
    not has_function_privilege('anon', 'public.precio_turno(uuid, timestamptz)', 'execute')
    and not has_function_privilege('authenticated', 'public.precio_turno(uuid, timestamptz)', 'execute')
    and not has_function_privilege('anon', 'public.expirar_reservas_pendientes()', 'execute')
    and not has_function_privilege('authenticated', 'public.expirar_reservas_pendientes()', 'execute'),
    'las funciones internas no tienen EXECUTE para clientes');
end $$;

reset role;
select 'RESERVAS: todas las pruebas pasaron' as resultado;
