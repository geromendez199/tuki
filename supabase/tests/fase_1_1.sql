-- Pruebas de la Fase 1.1: hold, pagos idempotentes, extras, auditoría, CRM, turnos fijos y outbox.
-- Requiere entorno_local.sql y las cinco migraciones. Usa sus propios usuarios (no depende de reservas.sql).
--
-- psql -v ON_ERROR_STOP=1 -f supabase/tests/fase_1_1.sql
-- La prueba de concurrencia real (dos sesiones) está en supabase/tests/concurrencia_hold.sh.

\set ON_ERROR_STOP 1
set search_path = public, extensions;

create temp table ctx (k text primary key, v text);
grant all on ctx to public;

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

-- Usuarios propios de esta batería.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000000e1', 'dueno-norte@test.local', '{"nombre":"Dueño Norte"}'),
  ('00000000-0000-4000-8000-0000000000e2', 'cliente-f@test.local', '{"nombre":"Clienta F"}'),
  ('00000000-0000-4000-8000-0000000000e3', 'externo@test.local', '{}'),
  ('00000000-0000-4000-8000-0000000000e4', 'plataforma@test.local', '{}'),
  ('00000000-0000-4000-8000-0000000000e5', 'dueno-sur@test.local', '{"nombre":"Dueño Sur"}'),
  ('00000000-0000-4000-8000-0000000000e6', 'cliente-g@test.local', '{"nombre":"Cliente G"}');
insert into public.plataforma_roles (user_id, rol) values ('00000000-0000-4000-8000-0000000000e4', 'admin_general');

-- ---------------------------------------------------------------------------------------------
-- 0. Dos locales creados por sus titulares, activados por la plataforma. Recursos y horarios.
-- ---------------------------------------------------------------------------------------------
do $$
declare
  v_norte public.venues;
  v_sur public.venues;
  cat_f5 uuid;
  r public.resources;
  n integer;
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e1"}', true);
  v_norte := public.crear_local('Complejo Norte', 'complejo-norte', 'Av. Test 100', '+5493491000001', 'Rafaela', 'America/Argentina/Buenos_Aires');
  perform pg_temp.espera_error($q$select public.crear_local('Otro', 'otro-ciudad', 'Calle 1', null, 'Paris', 'America/Argentina/Buenos_Aires')$q$, 'ciudad_no_disponible');

  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e5"}', true);
  v_sur := public.crear_local('Complejo Sur', 'complejo-sur', 'Calle 2 200', null, 'Rafaela', 'America/Argentina/Buenos_Aires');
  insert into ctx values ('norte', v_norte.id::text), ('sur', v_sur.id::text);
  reset role;

  -- Publicación (cambiar_estado_local(uuid, boolean)): quien no es del equipo no puede, y sin canchas ni horarios tampoco el titular.
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e5"}', true);
  perform pg_temp.espera_error(format($q$select public.cambiar_estado_local('%s'::uuid, true)$q$, v_norte.id), 'permiso_denegado');
  perform pg_temp.espera_error(format($q$select public.cambiar_estado_local('%s'::uuid, true)$q$, v_sur.id), 'sin_canchas');
  reset role;
  update public.venues set estado = 'activo' where id in (v_norte.id, v_sur.id);

  -- Recursos y horarios de cada local (titular). Seña del 20 % solo en el Norte.
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e1"}', true);
  select id into cat_f5 from public.categories where slug = 'futbol-5';
  r := public.guardar_recurso(v_norte.id, null, cat_f5, 'Cancha N1', 1000000, 60, false, 'cesped_sintetico', true);
  insert into ctx values ('r_norte', r.id::text);
  n := public.reemplazar_horarios(v_norte.id,
    (select jsonb_agg(jsonb_build_object('dia_semana', d, 'abre_min', 600, 'cierra_min', 1440))
       from generate_series(0, 6) as d));
  perform pg_temp.afirma(n = 7, 'el Norte debe tener 7 tramos de horario');
  reset role;
  update public.venues set sena_porcentaje = 20 where id = v_norte.id;

  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e5"}', true);
  r := public.guardar_recurso(v_sur.id, null, cat_f5, 'Cancha S1', 1000000, 60, false, 'cesped_sintetico', true);
  insert into ctx values ('r_sur', r.id::text);
  n := public.reemplazar_horarios(v_sur.id,
    (select jsonb_agg(jsonb_build_object('dia_semana', d, 'abre_min', 600, 'cierra_min', 1440))
       from generate_series(0, 6) as d));
  reset role;
end $$;

-- ---------------------------------------------------------------------------------------------
-- 1. Hold: ocupa el turno, aparece como ocupado y bloquea a otro cliente.
-- ---------------------------------------------------------------------------------------------
do $$
declare
  h public.bookings;
  disp boolean;
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e2"}', true);
  h := public.crear_hold((select v::uuid from ctx where k = 'r_norte'), pg_temp.instante('2027-03-10', 1200), 'Clienta F', '+5493491000002');
  perform pg_temp.afirma(h.estado = 'hold', 'el hold debe nacer en estado hold');
  perform pg_temp.afirma(h.expires_at > now() + interval '6 minutes' and h.expires_at <= now() + interval '7 minutes',
    'el hold vence a los 7 minutos según el servidor');
  insert into ctx values ('hold_f', h.id::text);

  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e3"}', true);
  perform pg_temp.espera_error(
    format($q$select public.crear_hold('%s'::uuid, pg_temp.instante('2027-03-10', 1200), 'Externo', '+5493491000003')$q$,
      (select v from ctx where k = 'r_norte')),
    'turno_ocupado');
  reset role;

  -- Disponibilidad pública: el turno de las 20:00 aparece ocupado mientras el hold vive.
  set local role anon;
  select d.disponible into disp from public.disponibilidad((select v::uuid from ctx where k = 'r_norte'), date '2027-03-10') d
   where d.turno_inicia_en = pg_temp.instante('2027-03-10', 1200);
  perform pg_temp.afirma(disp = false, 'un hold vigente debe marcar el turno como no disponible');
  reset role;
end $$;

-- ---------------------------------------------------------------------------------------------
-- 2. Hold que vence: deja de bloquear, confirmar falla y otro cliente puede tomar el turno.
-- ---------------------------------------------------------------------------------------------
do $$
declare
  h uuid := (select v::uuid from ctx where k = 'hold_f');
  disp boolean;
  otro public.bookings;
begin
  update public.bookings set expires_at = now() - interval '1 minute' where id = h;

  set local role anon;
  select d.disponible into disp from public.disponibilidad((select v::uuid from ctx where k = 'r_norte'), date '2027-03-10') d
   where d.turno_inicia_en = pg_temp.instante('2027-03-10', 1200);
  perform pg_temp.afirma(disp = true, 'un hold vencido no debe bloquear el turno');
  reset role;

  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e2"}', true);
  perform pg_temp.espera_error(format($q$select public.confirmar_hold('%s'::uuid)$q$, h), 'hold_vencido');
  reset role;

  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e3"}', true);
  otro := public.crear_hold((select v::uuid from ctx where k = 'r_norte'), pg_temp.instante('2027-03-10', 1200), 'Externo', '+5493491000003');
  perform pg_temp.afirma(otro.estado = 'hold', 'el turno liberado debe poder tomarse con otro hold');
  reset role;

  perform pg_temp.afirma((select estado from public.bookings where id = h) = 'cancelled',
    'el hold vencido debe quedar cancelado al liberarse');
  perform pg_temp.afirma((select motivo_cancelacion from public.bookings where id = h) = 'reserva_vencida',
    'el motivo de liberación debe ser reserva_vencida');
  insert into ctx values ('hold_externo', otro.id::text);
end $$;

-- ---------------------------------------------------------------------------------------------
-- 3. Seña: hold -> pending_payment; el equipo del local la registra a mano (una sola vez).
-- ---------------------------------------------------------------------------------------------
do $$
declare
  h public.bookings;
  c public.bookings;
  monto bigint;
  res text;
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e2"}', true);
  h := public.crear_hold((select v::uuid from ctx where k = 'r_norte'), pg_temp.instante('2027-03-10', 1320), 'Clienta F', '+5493491000002');
  c := public.confirmar_hold(h.id);
  perform pg_temp.afirma(c.estado = 'pending_payment', 'con seña, confirmar_hold deja pending_payment');
  perform pg_temp.afirma(c.expires_at > now() + interval '59 minutes', 'la seña tiene 60 minutos');
  monto := c.monto_sena_centavos;
  perform pg_temp.afirma(monto = 200000, 'seña = 20 % de 1.000.000 centavos');
  insert into ctx values ('sena', c.id::text), ('sena_monto', monto::text);
  reset role;

  -- La seña la registra a mano el equipo del local: quien reservó no puede registrarla.
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e2"}', true);
  perform pg_temp.espera_error(format($q$select public.registrar_sena('%s'::uuid, 'transferencia')$q$, c.id), 'sin_permiso');
  reset role;

  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e1"}', true);
  c := public.registrar_sena(c.id, 'transferencia');
  perform pg_temp.afirma(c.estado = 'confirmed' and c.expires_at is null, 'registrar la seña confirma la reserva');
  perform pg_temp.afirma(c.sena_cobrada_en is not null and c.metodo_pago = 'transferencia', 'la seña queda cobrada con su medio');
  perform pg_temp.espera_error(format($q$select public.registrar_sena('%s'::uuid, 'transferencia')$q$, c.id), 'estado_no_valido');
  reset role;
  perform pg_temp.afirma((select estado from public.bookings where id = c.id) = 'confirmed', 'la reserva queda confirmada');
end $$;

-- Mercado Pago ya no es un medio de pago: la base lo rechaza y la reserva sigue esperando la seña.
do $$
declare
  h public.bookings;
  c public.bookings;
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e2"}', true);
  h := public.crear_hold((select v::uuid from ctx where k = 'r_norte'), pg_temp.instante('2027-03-10', 1260), 'Clienta F', '+5493491000002');
  c := public.confirmar_hold(h.id);
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e1"}', true);
  perform pg_temp.espera_error(format($q$select public.registrar_sena('%s'::uuid, 'mercado_pago')$q$, c.id), 'bookings_metodo_pago_check');
  reset role;
  perform pg_temp.afirma((select estado from public.bookings where id = c.id) = 'pending_payment',
    'la reserva sigue esperando la seña');
  perform pg_temp.afirma(to_regclass('public.payments') is null and to_regclass('public.webhook_events') is null
    and to_regprocedure('public.registrar_pago_mercadopago(text, text, uuid, text, bigint, jsonb)') is null,
    'no queda ni la integración ni sus tablas');
end $$;

-- ---------------------------------------------------------------------------------------------
-- 4. Extras: precio congelado al reservar; cambiar el catálogo no altera reservas existentes.
-- ---------------------------------------------------------------------------------------------
do $$
declare
  e public.venue_extras;
  b_id uuid := (select v::uuid from ctx where k = 'sena');
  total_antes bigint;
  x public.booking_extras;
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e1"}', true);
  e := public.guardar_extra((select v::uuid from ctx where k = 'norte'), null, 'Pelotas', 50000, true);
  insert into ctx values ('extra', e.id::text);
  select monto_total_centavos into total_antes from public.bookings where id = b_id;
  x := public.agregar_extra_reserva(b_id, e.id, 2);
  perform pg_temp.afirma(x.precio_congelado_centavos = 50000, 'el extra copia su precio al reservar');
  perform pg_temp.afirma((select monto_total_centavos from public.bookings where id = b_id) = total_antes + 100000,
    'el total de la reserva suma precio por cantidad');
  e := public.guardar_extra((select v::uuid from ctx where k = 'norte'), e.id, 'Pelotas', 99999, true);
  reset role;

  perform pg_temp.afirma((select precio_congelado_centavos from public.booking_extras where id = x.id) = 50000,
    'cambiar el catálogo no debe alterar el precio congelado');
  perform pg_temp.afirma((select monto_total_centavos from public.bookings where id = b_id) = total_antes + 100000,
    'cambiar el catálogo no debe alterar el total ya cobrado');

  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e2"}', true);
  perform pg_temp.espera_error(format($q$select public.agregar_extra_reserva('%s'::uuid, '%s'::uuid, 1)$q$, b_id, e.id), 'sin_permiso');
  reset role;
end $$;

-- ---------------------------------------------------------------------------------------------
-- 5. Auditoría: se registra por trigger y cada titular ve solo su local.
-- ---------------------------------------------------------------------------------------------
do $$
declare
  n_norte_titular integer;
  n_sur_leyendo_norte integer;
  n_externo integer;
  n_plataforma_total integer;
  n_norte_total integer;
begin
  perform pg_temp.afirma((select count(*) from public.audit_log where venue_id = (select v::uuid from ctx where k = 'norte')) > 0,
    'deben existir entradas de auditoría del local Norte');

  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e1"}', true);
  select count(*) into n_norte_titular from public.audit_log;
  perform pg_temp.afirma(n_norte_titular > 0, 'el titular del Norte debe ver su auditoría');
  perform pg_temp.afirma(not exists (select 1 from public.audit_log where venue_id = (select v::uuid from ctx where k = 'sur')),
    'el titular del Norte no debe ver auditoría del Sur');
  reset role;

  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e5"}', true);
  select count(*) into n_sur_leyendo_norte from public.audit_log where venue_id = (select v::uuid from ctx where k = 'norte');
  perform pg_temp.afirma(n_sur_leyendo_norte = 0, 'el titular del Sur no debe leer filas del Norte');
  reset role;

  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e3"}', true);
  select count(*) into n_externo from public.audit_log;
  perform pg_temp.afirma(n_externo = 0, 'un usuario sin local no debe ver auditoría');
  reset role;

  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e4"}', true);
  select count(*) into n_plataforma_total from public.audit_log;
  select count(*) into n_norte_total from public.audit_log where venue_id = (select v::uuid from ctx where k = 'norte');
  perform pg_temp.afirma(n_plataforma_total > n_norte_total, 'la plataforma ve la auditoría de todos los locales');
  reset role;
end $$;

-- ---------------------------------------------------------------------------------------------
-- 6. CRM: visible solo al equipo; alerta a partir del umbral de no-shows.
-- ---------------------------------------------------------------------------------------------
do $$
declare
  c_id uuid := (select v::uuid from ctx where k = 'sena');
  b2 uuid;
  row_crm record;
begin
  -- Dos turnos pasados de la clienta F marcados como no show (fixture de tiempo + RPC real).
  update public.bookings set estado = 'confirmed', inicia_en = now() - interval '5 hours', termina_en = now() - interval '4 hours'
   where id = c_id;
  insert into public.bookings (venue_id, resource_id, customer_id, contacto_telefono, inicia_en, termina_en, estado, monto_total_centavos)
  select venue_id, resource_id, customer_id, contacto_telefono, now() - interval '3 hours', now() - interval '2 hours', 'confirmed', 1000000
    from public.bookings where id = c_id
  returning id into b2;

  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e1"}', true);
  perform public.cambiar_estado_reserva(c_id, 'no_show');
  perform public.cambiar_estado_reserva(b2, 'no_show');
  select * into row_crm from public.crm_clientes_local((select v::uuid from ctx where k = 'norte'), 2)
   where clave = '00000000-0000-4000-8000-0000000000e2';
  perform pg_temp.afirma(row_crm.no_shows = 2, 'el CRM cuenta los no-shows de la clienta');
  perform pg_temp.afirma(row_crm.alerta = true, 'con 2 no-shows y umbral 2 debe haber alerta');
  reset role;

  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e3"}', true);
  perform pg_temp.espera_error(format($q$select * from public.crm_clientes_local('%s'::uuid)$q$, (select v::uuid from ctx where k = 'norte')), 'sin_permiso');
  reset role;

  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e2"}', true);
  perform pg_temp.espera_error(format($q$select * from public.crm_clientes_local('%s'::uuid)$q$, (select v::uuid from ctx where k = 'norte')), 'sin_permiso');
  reset role;
end $$;

-- ---------------------------------------------------------------------------------------------
-- 7. Turno fijo: cancelar una sola fecha la libera sin tocar las demás.
-- ---------------------------------------------------------------------------------------------
do $$
declare
  res jsonb;
  fijo uuid;
  fecha_cancelada date;
  b_cancelada uuid;
  confirmadas_antes integer;
  confirmadas_despues integer;
  disp boolean;
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e1"}', true);
  res := public.crear_reserva_recurrente((select v::uuid from ctx where k = 'r_norte'),
           extract(dow from date '2027-04-05')::integer, 900, 'Equipo Lunes', '+5493491000009', 3, date '2027-04-05');
  fijo := (res ->> 'turno_fijo_id')::uuid;
  reset role;

  select count(*) into confirmadas_antes from public.bookings where recurring_booking_id = fijo and estado = 'confirmed';
  perform pg_temp.afirma(confirmadas_antes = 3, 'el turno fijo crea 3 reservas confirmadas');

  fecha_cancelada := date '2027-04-12';
  select id into b_cancelada from public.bookings
   where recurring_booking_id = fijo and inicia_en = pg_temp.instante(fecha_cancelada, 900);

  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e1"}', true);
  perform public.cancelar_reserva(b_cancelada, null, 'Se rompió la cancha');
  set local role anon;
  select d.disponible into disp from public.disponibilidad((select v::uuid from ctx where k = 'r_norte'), fecha_cancelada) d
   where d.turno_inicia_en = pg_temp.instante(fecha_cancelada, 900);
  perform pg_temp.afirma(disp = true, 'la fecha cancelada queda libre para otro cliente');
  reset role;

  select count(*) into confirmadas_despues from public.bookings where recurring_booking_id = fijo and estado = 'confirmed';
  perform pg_temp.afirma(confirmadas_despues = 2, 'cancelar una fecha no debe tocar las otras dos');
  perform pg_temp.afirma((select estado from public.bookings where id = b_cancelada) = 'cancelled',
    'la fecha elegida queda cancelada');
  insert into ctx values ('fijo', fijo::text), ('b_cancelada', b_cancelada::text);
end $$;

-- ---------------------------------------------------------------------------------------------
-- 8. Outbox: confirmación, cancelación y recordatorio; reclamo por worker; liberación de colgados.
-- ---------------------------------------------------------------------------------------------
do $$
declare
  n integer;
  reclamados integer;
  liberados integer;
  estado_tras_liberar text;
  fila_id uuid;
begin
  perform pg_temp.afirma((select count(*) from public.notification_outbox where booking_id = (select v::uuid from ctx where k = 'sena') and tipo = 'confirmacion') = 1,
    'confirmar una seña encola una confirmación');
  perform pg_temp.afirma((select count(*) from public.notification_outbox where booking_id = (select v::uuid from ctx where k = 'sena') and tipo = 'recordatorio_3h') = 1,
    'una reserva futura encola el recordatorio de 3 horas');
  perform pg_temp.afirma((select count(*) from public.notification_outbox where booking_id = (select v::uuid from ctx where k = 'b_cancelada') and tipo = 'cancelacion') = 1,
    'cancelar una reserva confirmada encola la cancelación');
  perform pg_temp.afirma((select count(*) from public.notification_outbox where booking_id = (select v::uuid from ctx where k = 'hold_externo')) = 0,
    'un hold no confirmado no encola avisos');

  set local role service_role;
  select count(*) into reclamados from public.reclamar_notificaciones(50);
  reset role;
  perform pg_temp.afirma(reclamados > 0, 'el worker debe poder reclamar avisos pendientes');
  perform pg_temp.afirma((select count(*) from public.notification_outbox where estado = 'en_proceso') = reclamados,
    'lo reclamado queda en_proceso');

  update public.notification_outbox set reclamado_en = now() - interval '11 minutes' where estado = 'en_proceso';
  liberados := privado.liberar_notificaciones_colgadas();
  perform pg_temp.afirma(liberados = reclamados, 'los avisos colgados vuelven a pendiente tras 10 minutos');

  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e2"}', true);
  select count(*) into n from public.notification_outbox;
  perform pg_temp.afirma(n = 0, 'la clienta no ve la cola de avisos');
  reset role;
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e1"}', true);
  select count(*) into n from public.notification_outbox;
  perform pg_temp.afirma(n > 0, 'el equipo del local sí ve sus avisos');
  reset role;
end $$;

-- ---------------------------------------------------------------------------------------------
-- 9. Catálogo: categorías y permisos de plataforma.
-- ---------------------------------------------------------------------------------------------
do $$
declare
  c public.categories;
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e1"}', true);
  perform pg_temp.espera_error($q$select public.guardar_categoria(null, 'padel-test', 'Pádel test')$q$, 'sin_permiso');
  reset role;

  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e4"}', true);
  c := public.guardar_categoria(null, 'padel-test', 'Pádel test', 'Prueba', 'padel', 9::smallint, true);
  perform pg_temp.afirma(c.slug = 'padel-test', 'la plataforma crea categorías');
  reset role;
end $$;

-- ---------------------------------------------------------------------------------------------
-- 10. Job de expiración: libera holds y señas vencidos sin tocar los vigentes.
-- ---------------------------------------------------------------------------------------------
do $$
declare
  vigente public.bookings;
  n integer;
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e2"}', true);
  vigente := public.crear_hold((select v::uuid from ctx where k = 'r_sur'), pg_temp.instante('2027-03-11', 1200), 'Clienta F', '+5493491000002');
  reset role;
  update public.bookings set expires_at = now() - interval '1 second' where id = (select v::uuid from ctx where k = 'hold_externo');
  n := public.expirar_reservas_pendientes();
  perform pg_temp.afirma(n >= 1, 'el job libera el hold vencido');
  perform pg_temp.afirma((select estado from public.bookings where id = vigente.id) = 'hold',
    'el job no toca un hold vigente');
end $$;

select 'FASE 1.1: todas las pruebas pasaron' as resultado;
