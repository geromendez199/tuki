-- Pruebas de la Fase 2: ficha del local, fotos y logo, compartir turno, buscadores, torneos, reportes y permisos cruzados.
-- Requiere entorno_local.sql y todas las migraciones hasta 20261206050000_torneos_reportes.sql.
-- Usa usuarios propios y datos sintéticos ("Prueba ..."). Nunca toca datos reales.
--
-- psql -v ON_ERROR_STOP=1 -f supabase/tests/fase_2_producto.sql

\set ON_ERROR_STOP 1
set search_path = public, extensions;

-- ---------------------------------------------------------------------------------------------
-- Usuarios sintéticos. El trigger de auth.users crea los perfiles.
-- ---------------------------------------------------------------------------------------------
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000f201', 'f2-duenio@prueba.invalid', '{}'),
  ('00000000-0000-4000-8000-00000000f202', 'f2-cliente@prueba.invalid', '{}'),
  ('00000000-0000-4000-8000-00000000f203', 'f2-interesado@prueba.invalid', '{}'),
  ('00000000-0000-4000-8000-00000000f204', 'f2-externo@prueba.invalid', '{}'),
  ('00000000-0000-4000-8000-00000000f2ff', 'f2-admin@prueba.invalid', '{}');

update public.profiles set nombre = 'Prueba Dueña', apellido = 'Uno', telefono = '+5493492000001'
  where id = '00000000-0000-4000-8000-00000000f201';
update public.profiles set nombre = 'Prueba Cliente', apellido = 'Dos', telefono = '+5493492000002'
  where id = '00000000-0000-4000-8000-00000000f202';
update public.profiles set nombre = 'Prueba Interesado', apellido = 'Tres', telefono = '+5493492000003'
  where id = '00000000-0000-4000-8000-00000000f203';
update public.profiles set nombre = 'Prueba Externo', apellido = 'Cuatro', telefono = '+5493492000004'
  where id = '00000000-0000-4000-8000-00000000f204';

insert into public.plataforma_roles (user_id, rol) values ('00000000-0000-4000-8000-00000000f2ff', 'admin_general');

-- Dos locales: el del dueño (A) y uno ajeno (B) creado sin pasar por la RPC.
-- Local A por RPC (dueño), para que la membresía sea real.
create temp table ctx (k text primary key, v text);
grant all on ctx to public;
create temp table resultado (paso text, ok boolean, detalle text);
grant all on resultado to public;

create or replace function pg_temp.como(p_uid uuid)
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid)::text, false);
  execute 'set role authenticated';
end;
$$;

create or replace function pg_temp.anonimo()
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '{}', false);
  execute 'set role anon';
end;
$$;

create or replace function pg_temp.superusuario()
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '{}', false);
  execute 'reset role';
end;
$$;

create or replace function pg_temp.afirma(p_paso text, p_cond boolean, p_detalle text)
returns void language plpgsql as $$
begin
  insert into resultado values (p_paso, coalesce(p_cond, false), p_detalle);
end;
$$;

create or replace function pg_temp.espera(p_paso text, p_sql text, p_codigo text)
returns void language plpgsql as $$
begin
  begin
    execute p_sql;
    insert into resultado values (p_paso, false, 'no hubo error; se esperaba ' || p_codigo);
  exception when others then
    insert into resultado values (p_paso, sqlerrm like '%' || p_codigo || '%', sqlerrm);
  end;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 1. Local A por RPC y local B directo. Ficha válida y validaciones.
-- ---------------------------------------------------------------------------------------------
select pg_temp.como('00000000-0000-4000-8000-00000000f201');
insert into ctx select 'venue_a', (public.crear_local('Prueba Complejo A', 'prueba-complejo-a-f2', 'Av. Prueba 100', '+5493492000999')).id::text;
select pg_temp.superusuario();

update public.venues set estado = 'activo' where slug = 'prueba-complejo-a-f2';

insert into public.venues (slug, nombre, direccion, estado, ciudad_id)
values ('prueba-complejo-b-f2', 'Prueba Complejo B', 'Calle Prueba 200', 'activo', (select id from public.cities order by creado_en limit 1));
insert into ctx select 'venue_b', id::text from public.venues where slug = 'prueba-complejo-b-f2';

select pg_temp.como('00000000-0000-4000-8000-00000000f201');
select pg_temp.afirma('ficha: dueño guarda su local',
  (select (public.guardar_ficha_local((select v::uuid from ctx where k = 'venue_a'), 'Centro', 'Av. Prueba 100', 'Portón verde',
     '+5493492111222', true, null, null, '{"vestuarios": true, "buffet": true, "duchas": false}'::jsonb, 'Canchas de prueba')).barrio) = 'Centro',
  'barrio guardado');

select pg_temp.espera('ficha: whatsapp sin +549 rechazado',
  $q$select public.guardar_ficha_local((select v::uuid from ctx where k = 'venue_a'), null, 'Av. Prueba 100', null, '+3492111222', false, null, null, null, null)$q$,
  'whatsapp_invalido');
select pg_temp.espera('ficha: amenity desconocida rechazada',
  $q$select public.guardar_ficha_local((select v::uuid from ctx where k = 'venue_a'), null, 'Av. Prueba 100', null, null, false, null, null, '{"piscina": true}'::jsonb, null)$q$,
  'amenities_invalidas');
select pg_temp.espera('ficha: amenity con valor no booleano rechazada',
  $q$select public.guardar_ficha_local((select v::uuid from ctx where k = 'venue_a'), null, 'Av. Prueba 100', null, null, false, null, null, '{"buffet": "si"}'::jsonb, null)$q$,
  'amenities_invalidas');
select pg_temp.espera('ficha: dueño no edita local ajeno (acceso cruzado)',
  $q$select public.guardar_ficha_local((select v::uuid from ctx where k = 'venue_b'), 'Hack', 'Calle Prueba 200', null, null, false, null, null, null, null)$q$,
  'permiso_denegado');

select pg_temp.como('00000000-0000-4000-8000-00000000f204');
select pg_temp.espera('ficha: externo no edita ningún local',
  $q$select public.guardar_ficha_local((select v::uuid from ctx where k = 'venue_a'), 'Hack', 'Av. Prueba 100', null, null, false, null, null, null, null)$q$,
  'permiso_denegado');

-- Auditoría de la ficha.
select pg_temp.superusuario();
select pg_temp.afirma('ficha: queda en audit_log',
  exists (select 1 from public.audit_log where accion = 'editar_ficha' and venue_id = (select v::uuid from ctx where k = 'venue_a')),
  'editar_ficha registrado');

-- ---------------------------------------------------------------------------------------------
-- 2. Fotos: subida por carpeta, validaciones, moderación, límite de 6 y lectura anónima.
-- ---------------------------------------------------------------------------------------------
-- Objetos de Storage simulados (en Supabase los crea la subida del cliente).
insert into storage.objects (bucket_id, name, metadata) values
  ('locales-fotos', (select v from ctx where k = 'venue_a') || '/foto-1.jpg', '{"mimetype":"image/jpeg","size":200000}'),
  ('locales-fotos', (select v from ctx where k = 'venue_a') || '/foto-texto.jpg', '{"mimetype":"text/plain","size":1000}'),
  ('locales-fotos', (select v from ctx where k = 'venue_a') || '/foto-grande.jpg', '{"mimetype":"image/jpeg","size":9000000}'),
  ('locales-fotos', (select v from ctx where k = 'venue_b') || '/foto-ajena.jpg', '{"mimetype":"image/jpeg","size":200000}');
insert into storage.objects (bucket_id, name, metadata)
select 'locales-fotos', (select v from ctx where k = 'venue_a') || '/extra-' || g || '.webp', '{"mimetype":"image/webp","size":100000}'
from generate_series(1, 6) g;

select pg_temp.como('00000000-0000-4000-8000-00000000f201');
select pg_temp.afirma('fotos: alta válida queda pendiente (moderación activa)',
  (public.registrar_foto_local((select v::uuid from ctx where k = 'venue_a'),
     (select v from ctx where k = 'venue_a') || '/foto-1.jpg')).estado = 'pendiente',
  'estado pendiente');
select pg_temp.espera('fotos: archivo de otro local rechazado',
  $q$select public.registrar_foto_local((select v::uuid from ctx where k = 'venue_a'), (select v from ctx where k = 'venue_b') || '/foto-ajena.jpg')$q$,
  'ruta_invalida');
select pg_temp.espera('fotos: tipo no imagen rechazado',
  $q$select public.registrar_foto_local((select v::uuid from ctx where k = 'venue_a'), (select v from ctx where k = 'venue_a') || '/foto-texto.jpg')$q$,
  'archivo_invalido');
select pg_temp.espera('fotos: archivo mayor a 5 MB rechazado',
  $q$select public.registrar_foto_local((select v::uuid from ctx where k = 'venue_a'), (select v from ctx where k = 'venue_a') || '/foto-grande.jpg')$q$,
  'archivo_invalido');
select pg_temp.espera('fotos: dueño no sube fotos a local ajeno',
  $q$select public.registrar_foto_local((select v::uuid from ctx where k = 'venue_b'), (select v from ctx where k = 'venue_b') || '/foto-ajena.jpg')$q$,
  'permiso_denegado');

-- Seis fotos activas en total (la de arriba + 5). La séptima debe fallar.
do $$
declare
  i int;
  v_venue uuid := (select v::uuid from ctx where k = 'venue_a');
begin
  for i in 1 .. 5 loop
    perform public.registrar_foto_local(v_venue, (select v from ctx where k = 'venue_a') || '/extra-' || i || '.webp');
  end loop;
end $$;
select pg_temp.espera('fotos: séptima foto activa rechazada (máximo 6)',
  $q$select public.registrar_foto_local((select v::uuid from ctx where k = 'venue_a'), (select v from ctx where k = 'venue_a') || '/extra-6.webp')$q$,
  'limite_fotos');

-- Anónimo: no ve pendientes. Admin general aprueba una; el anónimo la ve.
select pg_temp.anonimo();
select pg_temp.afirma('fotos: anónimo no ve fotos pendientes',
  (select count(*) = 0 from public.venue_fotos where venue_id = (select v::uuid from ctx where k = 'venue_a')),
  'sin filas pendientes');
select pg_temp.superusuario();
select pg_temp.como('00000000-0000-4000-8000-00000000f2ff');
select pg_temp.afirma('fotos: admin general aprueba una foto',
  (public.moderar_foto((select id from public.venue_fotos where path like '%/foto-1.jpg'), 'aprobada')).estado = 'aprobada',
  'aprobada');
select pg_temp.como('00000000-0000-4000-8000-00000000f201');
select pg_temp.espera('fotos: dueño no modera fotos',
  $q$select public.moderar_foto((select id from public.venue_fotos where path like '%/foto-1.jpg'), 'oculta')$q$,
  'permiso_denegado');
select pg_temp.anonimo();
select pg_temp.afirma('fotos: anónimo ve la foto aprobada',
  (select count(*) = 1 from public.venue_fotos where path like '%/foto-1.jpg'),
  'una aprobada visible');
select pg_temp.superusuario();

-- Logo: sólo png o webp, máximo 1 MB, moderado.
insert into storage.objects (bucket_id, name, metadata) values
  ('locales-logos', (select v from ctx where k = 'venue_a') || '/logo.png', '{"mimetype":"image/png","size":50000}'),
  ('locales-logos', (select v from ctx where k = 'venue_a') || '/logo-jpg.jpg', '{"mimetype":"image/jpeg","size":50000}');
select pg_temp.como('00000000-0000-4000-8000-00000000f201');
select pg_temp.afirma('logo: alta válida queda pendiente',
  (public.registrar_logo_local((select v::uuid from ctx where k = 'venue_a'), (select v from ctx where k = 'venue_a') || '/logo.png')).logo_estado = 'pendiente',
  'pendiente');
select pg_temp.espera('logo: jpeg rechazado (sólo png o webp)',
  $q$select public.registrar_logo_local((select v::uuid from ctx where k = 'venue_a'), (select v from ctx where k = 'venue_a') || '/logo-jpg.jpg')$q$,
  'archivo_invalido');
select pg_temp.superusuario();

-- ---------------------------------------------------------------------------------------------
-- 3. Compartir turno: token único, datos sanitizados, revocación.
-- ---------------------------------------------------------------------------------------------
insert into public.resources (venue_id, category_id, nombre, precio_base_centavos, duracion_minutos, techada)
values ((select v::uuid from ctx where k = 'venue_a'), (select id from public.categories where slug = 'futbol-5'), 'Prueba Cancha 1', 500000, 60, false);

insert into public.bookings (venue_id, resource_id, customer_id, contacto_nombre, contacto_telefono,
                             inicia_en, termina_en, estado, monto_total_centavos, monto_sena_centavos)
select (select v::uuid from ctx where k = 'venue_a'), r.id, '00000000-0000-4000-8000-00000000f202',
       'Prueba Persona Secreta', '+5493492000002', now() + interval '2 days', now() + interval '2 days 1 hour',
       'confirmed', 500000, 0
from public.resources r where r.nombre = 'Prueba Cancha 1' and r.venue_id = (select v::uuid from ctx where k = 'venue_a');
insert into ctx select 'booking', b.id::text from public.bookings b where b.contacto_nombre = 'Prueba Persona Secreta';
insert into ctx select 'codigo', b.codigo from public.bookings b where b.contacto_nombre = 'Prueba Persona Secreta';

select pg_temp.como('00000000-0000-4000-8000-00000000f202');
create temp table enlace as select * from public.crear_enlace_turno((select v::uuid from ctx where k = 'booking'));
grant all on enlace to public;
select pg_temp.afirma('enlace: cliente genera token de 64 caracteres',
  (select length(token) = 64 from enlace), 'token de 64 hex');

select pg_temp.anonimo();
create temp table publico as select * from public.enlace_turno_publico((select token from enlace));
grant all on publico to public;
select pg_temp.afirma('enlace: anónimo ve el turno con token válido',
  (select count(*) = 1 from publico), 'una fila');
select pg_temp.afirma('enlace: la respuesta no contiene nombre, teléfono ni código',
  (select position('Prueba Persona Secreta' in row_to_json(p)::text) = 0
      and position('+5493492000002' in row_to_json(p)::text) = 0
      and position((select v from ctx where k = 'codigo') in row_to_json(p)::text) = 0
      and position('Prueba Cliente' in row_to_json(p)::text) = 0
   from publico p),
  'sin datos personales');
select pg_temp.afirma('enlace: la firma pública sólo devuelve datos del turno',
  (select pg_get_function_result(p.oid) = 'TABLE(complejo text, cancha text, deporte text, inicia_en timestamp with time zone, termina_en timestamp with time zone, estado_publico text, zona_horaria text)'
   from pg_proc p where p.proname = 'enlace_turno_publico' and p.pronamespace = 'public'::regnamespace),
  'columnas exactas');
select pg_temp.afirma('enlace: estado público confirmado',
  (select estado_publico = 'confirmado' from publico), 'confirmado');

select pg_temp.como('00000000-0000-4000-8000-00000000f204');
select pg_temp.espera('enlace: externo no puede generar enlace de turno ajeno',
  $q$select public.crear_enlace_turno((select v::uuid from ctx where k = 'booking'))$q$,
  'permiso_denegado');

select pg_temp.como('00000000-0000-4000-8000-00000000f202');
select public.revocar_enlace_turno((select v::uuid from ctx where k = 'booking'));
select pg_temp.anonimo();
select pg_temp.afirma('enlace: revocado deja de mostrar el turno',
  (select count(*) = 0 from public.enlace_turno_publico((select token from enlace))), 'sin filas');
select pg_temp.superusuario();

-- ---------------------------------------------------------------------------------------------
-- 4. Buscadores: límites, listado sin contacto, interés y contacto sólo para las partes.
-- ---------------------------------------------------------------------------------------------
select pg_temp.como('00000000-0000-4000-8000-00000000f202');
select pg_temp.espera('busqueda: fecha pasada rechazada',
  $q$select public.crear_busqueda('buscar_rival', (select id from public.categories where slug = 'futbol-5'), current_date - 3, 'tarde', 'libre', 1, null, null, null)$q$,
  'fecha_invalida');

create temp table busq_cliente as
select (public.crear_busqueda('buscar_rival', (select id from public.categories where slug = 'futbol-5'),
        current_date + 2, 'tarde', 'intermedio', 1, 'Buscamos rival para el sábado', null, null)).id as id;
grant all on busq_cliente to public;
insert into ctx select 'busqueda', id::text from busq_cliente;

select public.crear_busqueda('completar_equipo', (select id from public.categories where slug = 'futbol-5'), current_date + 3, 'noche', 'principiante', 2, null, null, null);
select public.crear_busqueda('buscar_rival', (select id from public.categories where slug = 'futbol-5'), current_date + 4, 'manana', 'libre', 1, null, null, null);
select pg_temp.espera('busqueda: cuarta activa rechazada (máximo 3)',
  $q$select public.crear_busqueda('buscar_rival', (select id from public.categories where slug = 'futbol-5'), current_date + 5, 'tarde', 'libre', 1, null, null, null)$q$,
  'limite_busquedas_activas');

select pg_temp.anonimo();
select pg_temp.afirma('busqueda: listado público sin usuario ni teléfono',
  (select count(*) >= 1 from public.listar_busquedas(null, null, null)),
  'hay búsquedas publicadas');
select pg_temp.afirma('busqueda: el listado no expone teléfonos',
  (select position('+549' in string_agg(row_to_json(x)::text, ' ')) = 0 from public.listar_busquedas(null, null, null) x),
  'sin teléfonos en el listado');
select pg_temp.espera('busqueda: anónimo no puede manifestar interés (sin permiso de ejecución)',
  $q$select public.manifestar_interes((select v::uuid from ctx where k = 'busqueda'))$q$,
  'permission denied');

select pg_temp.como('00000000-0000-4000-8000-00000000f202');
select pg_temp.espera('busqueda: autor no puede marcar interés en la propia',
  $q$select public.manifestar_interes((select v::uuid from ctx where k = 'busqueda'))$q$,
  'es_tu_busqueda');

select pg_temp.como('00000000-0000-4000-8000-00000000f203');
create temp table interes as select (public.manifestar_interes((select v::uuid from ctx where k = 'busqueda'))).id as id;
grant all on interes to public;
select pg_temp.espera('busqueda: contacto antes de aceptar rechazado',
  $q$select public.contacto_interes((select id from interes))$q$,
  'interes_no_aceptado');
select pg_temp.espera('busqueda: tercero no responde el interés',
  $q$select public.responder_interes((select id from interes), true)$q$,
  'permiso_denegado');

select pg_temp.como('00000000-0000-4000-8000-00000000f202');
select pg_temp.afirma('busqueda: autor acepta el interés',
  (public.responder_interes((select id from interes), true)).estado = 'aceptado', 'aceptado');
select pg_temp.afirma('busqueda: autor recibe enlace de WhatsApp con el número del interesado',
  (select position('wa.me/5493492000003' in public.contacto_interes((select id from interes))) > 0),
  'wa.me con 5493492000003');
select pg_temp.afirma('busqueda: el mensaje va codificado (sin espacios)',
  (select position(' ' in public.contacto_interes((select id from interes))) = 0), 'url sin espacios');

select pg_temp.como('00000000-0000-4000-8000-00000000f204');
select pg_temp.espera('busqueda: tercero no obtiene el contacto',
  $q$select public.contacto_interes((select id from interes))$q$,
  'permiso_denegado');

select pg_temp.como('00000000-0000-4000-8000-00000000f203');
select pg_temp.afirma('busqueda: interesado recibe el contacto del autor',
  (select position('wa.me/5493492000002' in public.contacto_interes((select id from interes))) > 0),
  'wa.me con 5493492000002');

-- ---------------------------------------------------------------------------------------------
-- 5. Torneos: estados, cupos sin sobreventa y lista de inscriptos sólo para el local.
-- ---------------------------------------------------------------------------------------------
select pg_temp.como('00000000-0000-4000-8000-00000000f201');
insert into ctx select 'torneo', (public.guardar_torneo(null, (select v::uuid from ctx where k = 'venue_a'),
  (select id from public.categories where slug = 'futbol-5'), 'Prueba Torneo Apertura', 'libre',
  now() + interval '20 days', now() + interval '21 days', now() + interval '15 days', 2, null, 'Bases de prueba')).id::text;

select pg_temp.espera('torneo: transición inválida rechazada (borrador a cerrado)',
  $q$select public.cambiar_estado_torneo((select v::uuid from ctx where k = 'torneo'), 'cerrado')$q$,
  'transicion_invalida');
select public.cambiar_estado_torneo((select v::uuid from ctx where k = 'torneo'), 'publicado');
select public.cambiar_estado_torneo((select v::uuid from ctx where k = 'torneo'), 'inscripciones_abiertas');

select pg_temp.como('00000000-0000-4000-8000-00000000f202');
select public.inscribir_equipo((select v::uuid from ctx where k = 'torneo'), 'Prueba Equipo Uno', '+5493492333001');
select pg_temp.espera('torneo: equipo repetido rechazado',
  $q$select public.inscribir_equipo((select v::uuid from ctx where k = 'torneo'), 'Prueba Equipo Uno', '+5493492333002')$q$,
  'equipo_repetido');
select public.inscribir_equipo((select v::uuid from ctx where k = 'torneo'), 'Prueba Equipo Dos', '+5493492333003');
select pg_temp.espera('torneo: tercer equipo rechazado (cupos completos)',
  $q$select public.inscribir_equipo((select v::uuid from ctx where k = 'torneo'), 'Prueba Equipo Tres', '+5493492333004')$q$,
  'torneo_completo');
select pg_temp.anonimo();
select pg_temp.espera('torneo: inscripción anónima rechazada (sin permiso de ejecución)',
  $q$select public.inscribir_equipo((select v::uuid from ctx where k = 'torneo'), 'Prueba Equipo Cuatro', '+5493492333005')$q$,
  'permission denied');
select pg_temp.como('00000000-0000-4000-8000-00000000f202');

select pg_temp.anonimo();
select pg_temp.afirma('torneo: listado público con cupos libres en cero',
  (select cupos_libres = 0 from public.listar_torneos(null, null, null, null) where id = (select v::uuid from ctx where k = 'torneo')),
  'cupos libres 0');
select pg_temp.espera('torneo: anónimo no ve los contactos de inscriptos (sin permiso de ejecución)',
  $q$select * from public.listar_inscriptos((select v::uuid from ctx where k = 'torneo'))$q$,
  'permission denied');

select pg_temp.como('00000000-0000-4000-8000-00000000f204');
select pg_temp.espera('torneo: externo no ve inscriptos de un local ajeno',
  $q$select * from public.listar_inscriptos((select v::uuid from ctx where k = 'torneo'))$q$,
  'permiso_denegado');

select pg_temp.como('00000000-0000-4000-8000-00000000f201');
select pg_temp.afirma('torneo: el local ve los dos inscriptos con su contacto',
  (select count(*) = 2 and bool_and(contacto_whatsapp like '+549%') from public.listar_inscriptos((select v::uuid from ctx where k = 'torneo'))),
  'dos inscriptos');
select pg_temp.superusuario();

-- ---------------------------------------------------------------------------------------------
-- 5b. Torneos del local (panel): lista con conteos, validaciones de guardar_torneo, permisos de titular y encargado.
-- ---------------------------------------------------------------------------------------------
select pg_temp.superusuario();
insert into auth.users (id, email, raw_user_meta_data) values ('00000000-0000-4000-8000-00000000f205', 'f2-encargado@prueba.invalid', '{}');
update public.profiles set nombre = 'Prueba Encargado', apellido = 'Cinco', telefono = '+5493492000005'
  where id = '00000000-0000-4000-8000-00000000f205';
insert into public.venue_members (venue_id, user_id, rol)
  values ((select v::uuid from ctx where k = 'venue_a'), '00000000-0000-4000-8000-00000000f205', 'staff');

select pg_temp.como('00000000-0000-4000-8000-00000000f201');
select pg_temp.afirma('torneos del local: el titular ve el torneo con 2 pendientes y 0 confirmadas',
  (select pendientes = 2 and confirmadas = 0 and estado = 'inscripciones_abiertas' and cupos = 2 and deporte is not null
     from public.listar_torneos_local((select v::uuid from ctx where k = 'venue_a')) where id = (select v::uuid from ctx where k = 'torneo')),
  'pendientes 2');

-- Responder una inscripción: confirmar una y rechazar (cancelar) la otra, con el conteo actualizado.
create temp table insc as
  select id, equipo_nombre from public.listar_inscriptos((select v::uuid from ctx where k = 'torneo'));
grant all on insc to public;
select public.responder_inscripcion((select id from insc where equipo_nombre = 'Prueba Equipo Uno'), 'confirmada');
select pg_temp.afirma('torneos del local: confirmar deja 1 pendiente y 1 confirmada',
  (select pendientes = 1 and confirmadas = 1 from public.listar_torneos_local((select v::uuid from ctx where k = 'venue_a'))
    where id = (select v::uuid from ctx where k = 'torneo')), '1 y 1');
select pg_temp.espera('torneos del local: una inscripción ya respondida no se vuelve a responder',
  $q$select public.responder_inscripcion((select id from insc where equipo_nombre = 'Prueba Equipo Uno'), 'cancelada')$q$,
  'inscripcion_no_pendiente');
select public.responder_inscripcion((select id from insc where equipo_nombre = 'Prueba Equipo Dos'), 'cancelada');
select pg_temp.afirma('torneos del local: rechazar libera el cupo en el listado público',
  (select cupos_libres = 1 from public.listar_torneos(null, null, null, null) where id = (select v::uuid from ctx where k = 'torneo')),
  'cupos libres 1');
-- Un equipo rechazado puede volver a anotarse con el mismo nombre; entre las inscripciones vigentes el nombre sigue siendo único
-- (sin distinguir mayúsculas).
select pg_temp.como('00000000-0000-4000-8000-00000000f202');
select public.inscribir_equipo((select v::uuid from ctx where k = 'torneo'), 'Prueba Equipo Dos', '+5493492333003');
select pg_temp.afirma('torneos del local: un equipo rechazado se reinscribe con el mismo nombre y ocupa el cupo sin sobreventa',
  (select cupos_libres = 0 from public.listar_torneos(null, null, null, null) where id = (select v::uuid from ctx where k = 'torneo')),
  'cupos libres 0');


-- Validaciones de guardar_torneo (crear en borrador).
select pg_temp.como('00000000-0000-4000-8000-00000000f201');
select pg_temp.espera('guardar_torneo: nombre muy corto',
  $q$select public.guardar_torneo(null, (select v::uuid from ctx where k = 'venue_a'), (select id from public.categories where slug = 'futbol-5'),
     'ab', 'libre', now() + interval '20 days', now() + interval '21 days', now() + interval '15 days', 8, null, '')$q$, 'nombre_invalido');
select pg_temp.espera('guardar_torneo: nivel inexistente',
  $q$select public.guardar_torneo(null, (select v::uuid from ctx where k = 'venue_a'), (select id from public.categories where slug = 'futbol-5'),
     'Prueba Nivel', 'experto', now() + interval '20 days', now() + interval '21 days', now() + interval '15 days', 8, null, '')$q$, 'nivel_invalido');
select pg_temp.espera('guardar_torneo: el fin no puede ser anterior al inicio',
  $q$select public.guardar_torneo(null, (select v::uuid from ctx where k = 'venue_a'), (select id from public.categories where slug = 'futbol-5'),
     'Prueba Fechas', 'libre', now() + interval '20 days', now() + interval '19 days', now() + interval '15 days', 8, null, '')$q$, 'fechas_invalidas');
select pg_temp.espera('guardar_torneo: el cierre de inscripción no puede ser posterior al inicio',
  $q$select public.guardar_torneo(null, (select v::uuid from ctx where k = 'venue_a'), (select id from public.categories where slug = 'futbol-5'),
     'Prueba Cierre', 'libre', now() + interval '20 days', now() + interval '21 days', now() + interval '25 days', 8, null, '')$q$, 'fechas_invalidas');
select pg_temp.espera('guardar_torneo: cupos fuera de rango',
  $q$select public.guardar_torneo(null, (select v::uuid from ctx where k = 'venue_a'), (select id from public.categories where slug = 'futbol-5'),
     'Prueba Cupos', 'libre', now() + interval '20 days', now() + interval '21 days', now() + interval '15 days', 1, null, '')$q$, 'cupos_invalidos');
select pg_temp.espera('guardar_torneo: precio negativo',
  $q$select public.guardar_torneo(null, (select v::uuid from ctx where k = 'venue_a'), (select id from public.categories where slug = 'futbol-5'),
     'Prueba Precio', 'libre', now() + interval '20 days', now() + interval '21 days', now() + interval '15 days', 8, -1, '')$q$, 'precio_invalido');
select pg_temp.espera('guardar_torneo: no se crea un torneo que empezó',
  $q$select public.guardar_torneo(null, (select v::uuid from ctx where k = 'venue_a'), (select id from public.categories where slug = 'futbol-5'),
     'Prueba Pasado', 'libre', now() - interval '2 days', now() - interval '1 day', now() - interval '3 days', 8, null, '')$q$, 'inicio_pasado');

-- Editar un torneo: no se bajan los cupos por debajo de los equipos inscriptos. Hay que pausarlo y volver a publicarlo para editar.
select public.cambiar_estado_torneo((select v::uuid from ctx where k = 'torneo'), 'pausado');
select public.cambiar_estado_torneo((select v::uuid from ctx where k = 'torneo'), 'publicado');
select pg_temp.afirma('torneos del local: despublicar (pausar) saca el torneo de inscripciones y se puede volver a publicar',
  (select estado = 'publicado' from public.listar_torneos_local((select v::uuid from ctx where k = 'venue_a')) where id = (select v::uuid from ctx where k = 'torneo')),
  'publicado');
select pg_temp.afirma('guardar_torneo: editar con más cupos y nuevas bases funciona',
  (public.guardar_torneo((select v::uuid from ctx where k = 'torneo'), (select v::uuid from ctx where k = 'venue_a'),
     (select id from public.categories where slug = 'futbol-5'), 'Prueba Torneo Apertura', 'intermedio',
     now() + interval '20 days', now() + interval '21 days', now() + interval '15 days', 4, 500000, 'Bases nuevas')).cupos = 4,
  'cupos 4');
select public.cambiar_estado_torneo((select v::uuid from ctx where k = 'torneo'), 'inscripciones_abiertas');
select pg_temp.como('00000000-0000-4000-8000-00000000f202');
select public.inscribir_equipo((select v::uuid from ctx where k = 'torneo'), 'Prueba Equipo Cuatro', '+5493492333005');
select pg_temp.como('00000000-0000-4000-8000-00000000f201');
-- Hay 3 equipos activos (confirmado, pendiente, pendiente): con 2 cupos no entran.
select public.cambiar_estado_torneo((select v::uuid from ctx where k = 'torneo'), 'pausado');
select public.cambiar_estado_torneo((select v::uuid from ctx where k = 'torneo'), 'publicado');
select pg_temp.espera('guardar_torneo: cupos por debajo de los equipos inscriptos',
  $q$select public.guardar_torneo((select v::uuid from ctx where k = 'torneo'), (select v::uuid from ctx where k = 'venue_a'),
     (select id from public.categories where slug = 'futbol-5'), 'Prueba Torneo Apertura', 'intermedio',
     now() + interval '20 days', now() + interval '21 days', now() + interval '15 days', 2, 500000, 'Bases nuevas')$q$, 'cupos_menores_a_inscriptos');
select public.cambiar_estado_torneo((select v::uuid from ctx where k = 'torneo'), 'inscripciones_abiertas');

-- Permisos: el encargado opera torneos; un externo, un cliente y el público no.
select pg_temp.como('00000000-0000-4000-8000-00000000f205');
select pg_temp.afirma('torneos del local: el encargado ve la lista de su local',
  (select count(*) >= 1 from public.listar_torneos_local((select v::uuid from ctx where k = 'venue_a'))), 'lista');
select pg_temp.afirma('torneos del local: el encargado puede crear un torneo',
  (public.guardar_torneo(null, (select v::uuid from ctx where k = 'venue_a'), (select id from public.categories where slug = 'futbol-5'),
     'Prueba Torneo Encargado', 'libre', now() + interval '30 days', now() + interval '31 days', now() + interval '25 days', 8, null, '')).estado = 'borrador',
  'borrador');
select pg_temp.como('00000000-0000-4000-8000-00000000f204');
select pg_temp.espera('torneos del local: un externo no ve la lista de otro local',
  $q$select * from public.listar_torneos_local((select v::uuid from ctx where k = 'venue_a'))$q$, 'permiso_denegado');
select pg_temp.espera('torneos del local: un externo no crea torneos en otro local',
  $q$select public.guardar_torneo(null, (select v::uuid from ctx where k = 'venue_a'), (select id from public.categories where slug = 'futbol-5'),
     'Prueba Intruso', 'libre', now() + interval '30 days', now() + interval '31 days', now() + interval '25 days', 8, null, '')$q$, 'permiso_denegado');
select pg_temp.espera('torneos del local: un externo no responde inscripciones de otro local',
  $q$select public.responder_inscripcion((select id from insc where equipo_nombre = 'Prueba Equipo Uno'), 'cancelada')$q$, 'permiso_denegado');
select pg_temp.anonimo();
select pg_temp.espera('torneos del local: el público no ejecuta listar_torneos_local',
  $q$select * from public.listar_torneos_local((select v::uuid from ctx where k = 'venue_a'))$q$, 'permission denied');
select pg_temp.superusuario();

create or replace function pg_temp.insc_id(p_nombre text, p_estado text default null)
returns uuid language sql security definer as $$
  select id from public.torneo_inscripciones
   where torneo_id = (select v::uuid from ctx where k = 'torneo') and equipo_nombre = p_nombre and (p_estado is null or estado = p_estado)
   order by creado_en desc limit 1
$$;

-- ---------------------------------------------------------------------------------------------
-- 5c. WhatsApp +549 (España ya no) y cancelación de inscripciones (local y jugador) con liberación del cupo.
-- Estado de partida: cupos 4; vigentes: Uno (confirmada), Dos (pendiente), Cuatro (pendiente, de f202).
-- ---------------------------------------------------------------------------------------------
select pg_temp.como('00000000-0000-4000-8000-00000000f202');
select pg_temp.espera('inscribir_equipo: WhatsApp sin código de país',
  $q$select public.inscribir_equipo((select v::uuid from ctx where k = 'torneo'), 'Prueba Equipo WA', '3492333007')$q$, 'whatsapp_invalido');
select pg_temp.espera('inscribir_equipo: WhatsApp de otro país',
  $q$select public.inscribir_equipo((select v::uuid from ctx where k = 'torneo'), 'Prueba Equipo WA', '+1 202 555 0100')$q$, 'whatsapp_invalido');
select pg_temp.espera('inscribir_equipo: nombre de equipo muy corto',
  $q$select public.inscribir_equipo((select v::uuid from ctx where k = 'torneo'), 'X', '+5493492333007')$q$, 'equipo_invalido');
select pg_temp.afirma('inscribir_equipo: un WhatsApp argentino con espacios y guiones se normaliza',
  (public.inscribir_equipo((select v::uuid from ctx where k = 'torneo'), 'Prueba Equipo WA', '+54 9 3492 33-3007')).contacto_whatsapp = '+5493492333007',
  '+5493492333007');
select pg_temp.espera('torneo lleno: no entra otro equipo',
  $q$select public.inscribir_equipo((select v::uuid from ctx where k = 'torneo'), 'Prueba Equipo Extra', '+5493492333008')$q$, 'torneo_completo');

-- Cancelar: ni el público ni un externo; la persona que inscribió, sí (su equipo pendiente); el local, también uno confirmado.
select pg_temp.como('00000000-0000-4000-8000-00000000f204');
select pg_temp.espera('cancelar_inscripcion: un externo no cancela inscripciones ajenas',
  $q$select public.cancelar_inscripcion(pg_temp.insc_id('Prueba Equipo Uno'))$q$, 'permiso_denegado');
select pg_temp.anonimo();
select pg_temp.espera('cancelar_inscripcion: el público no la ejecuta',
  $q$select public.cancelar_inscripcion(gen_random_uuid())$q$, 'permission denied');
select pg_temp.como('00000000-0000-4000-8000-00000000f202');
select pg_temp.espera('cancelar_inscripcion: una inscripción que no existe',
  $q$select public.cancelar_inscripcion(gen_random_uuid())$q$, 'permiso_denegado');
select pg_temp.afirma('cancelar_inscripcion: la persona cancela su equipo pendiente',
  (public.cancelar_inscripcion(pg_temp.insc_id('Prueba Equipo Cuatro'))).estado = 'cancelada', 'cancelada');
select pg_temp.afirma('cancelar_inscripcion: el cupo se libera',
  (select cupos_libres = 1 from public.listar_torneos(null, null, null, null) where id = (select v::uuid from ctx where k = 'torneo')),
  'cupos libres 1');
select pg_temp.espera('torneos del local: el nombre vigente no se repite ni cambiando mayúsculas',
  $q$select public.inscribir_equipo((select v::uuid from ctx where k = 'torneo'), 'PRUEBA EQUIPO DOS', '+5493492333006')$q$, 'equipo_repetido');
select pg_temp.espera('cancelar_inscripcion: no se cancela dos veces',
  $q$select public.cancelar_inscripcion(pg_temp.insc_id('Prueba Equipo Cuatro'))$q$, 'inscripcion_no_cancelable');
select pg_temp.afirma('mis_inscripciones_torneo: sólo las vigentes de la persona',
  (select count(*) = 3 and count(*) filter (where estado = 'confirmada') = 1 from public.mis_inscripciones_torneo((select v::uuid from ctx where k = 'torneo'))),
  'Uno confirmada, Dos y WA pendientes');
select pg_temp.como('00000000-0000-4000-8000-00000000f201');
select pg_temp.afirma('cancelar_inscripcion: el local cancela una inscripción confirmada',
  (public.cancelar_inscripcion(pg_temp.insc_id('Prueba Equipo Uno', 'confirmada'))).estado = 'cancelada', 'cancelada');
select pg_temp.afirma('cancelar_inscripcion: el cupo de la confirmada se libera',
  (select cupos_libres = 2 from public.listar_torneos(null, null, null, null) where id = (select v::uuid from ctx where k = 'torneo')),
  'cupos libres 2');
select pg_temp.como('00000000-0000-4000-8000-00000000f202');
select pg_temp.espera('inscribir_equipo: un WhatsApp español (+34) ya no vale',
  $q$select public.inscribir_equipo((select v::uuid from ctx where k = 'torneo'), 'Prueba Equipo Uno', '+34 612 345 678')$q$, 'whatsapp_invalido');
select pg_temp.afirma('inscribir_equipo: el nombre de un equipo cancelado se reutiliza',
  (public.inscribir_equipo((select v::uuid from ctx where k = 'torneo'), 'Prueba Equipo Uno', '+54 9 3492 11-2233')).contacto_whatsapp = '+5493492112233',
  '+5493492112233');
select pg_temp.como('00000000-0000-4000-8000-00000000f201');
select public.responder_inscripcion(pg_temp.insc_id('Prueba Equipo Uno', 'pendiente'), 'confirmada');
select pg_temp.como('00000000-0000-4000-8000-00000000f202');
select pg_temp.afirma('cancelar_inscripcion: la persona también cancela su equipo ya confirmado',
  (public.cancelar_inscripcion(pg_temp.insc_id('Prueba Equipo Uno', 'confirmada'))).estado = 'cancelada',
  'cancelada');

-- Después del inicio sólo cancela el local; con el torneo finalizado, nadie.
select pg_temp.superusuario();
update public.torneos set inicio = now() - interval '1 hour', fin = now() + interval '5 hours', cierre_inscripcion = now() - interval '1 day'
 where id = (select v::uuid from ctx where k = 'torneo');
select pg_temp.como('00000000-0000-4000-8000-00000000f202');
select pg_temp.espera('cancelar_inscripcion: la persona no cancela cuando el torneo ya empezó',
  $q$select public.cancelar_inscripcion(pg_temp.insc_id('Prueba Equipo WA'))$q$, 'torneo_iniciado');
select pg_temp.como('00000000-0000-4000-8000-00000000f201');
select pg_temp.afirma('cancelar_inscripcion: el local sí cancela con el torneo en marcha',
  (public.cancelar_inscripcion(pg_temp.insc_id('Prueba Equipo WA'))).estado = 'cancelada', 'cancelada');
select pg_temp.superusuario();
update public.torneos set estado = 'finalizado' where id = (select v::uuid from ctx where k = 'torneo');
select pg_temp.como('00000000-0000-4000-8000-00000000f201');
select pg_temp.espera('cancelar_inscripcion: un torneo finalizado no admite cancelaciones',
  $q$select public.cancelar_inscripcion(pg_temp.insc_id('Prueba Equipo Dos', 'pendiente'))$q$, 'torneo_no_cancelable');
select pg_temp.superusuario();
update public.torneos set estado = 'inscripciones_abiertas', inicio = now() + interval '20 days', fin = now() + interval '21 days',
  cierre_inscripcion = now() + interval '15 days' where id = (select v::uuid from ctx where k = 'torneo');
select pg_temp.afirma('cancelar_inscripcion: queda en la bitácora',
  (select count(*) from public.audit_log where accion = 'cancelar_inscripcion') >= 4, 'bitácora');

-- ---------------------------------------------------------------------------------------------
-- 6. Reportes: un reporte por usuario y objeto; cola sólo para admin general.
-- ---------------------------------------------------------------------------------------------
select pg_temp.como('00000000-0000-4000-8000-00000000f204');
create temp table reporte as select (public.reportar('busqueda', (select v::uuid from ctx where k = 'busqueda'), 'Contenido de prueba')).id as id;
grant all on reporte to public;
select pg_temp.espera('reporte: el mismo reporte dos veces rechazado',
  $q$select public.reportar('busqueda', (select v::uuid from ctx where k = 'busqueda'), 'Otra vez el mismo')$q$,
  'ya_reportado');
select pg_temp.espera('reporte: tipo inválido rechazado',
  $q$select public.reportar('usuario', (select v::uuid from ctx where k = 'busqueda'), 'Motivo válido')$q$,
  'tipo_invalido');
select pg_temp.espera('reporte: objeto inexistente rechazado',
  $q$select public.reportar('torneo', gen_random_uuid(), 'Motivo válido')$q$,
  'no_encontrado');
select pg_temp.espera('reporte: dueño no ve la cola de moderación',
  $q$select * from public.listar_reportes('abierto')$q$,
  'permiso_denegado');

select pg_temp.como('00000000-0000-4000-8000-00000000f2ff');
select pg_temp.afirma('reporte: admin general ve la cola',
  (select count(*) >= 1 from public.listar_reportes('abierto')), 'cola con reportes');
select pg_temp.afirma('reporte: admin general resuelve un reporte',
  (public.resolver_reporte((select id from reporte), 'resuelto')).estado = 'resuelto', 'resuelto');
select pg_temp.superusuario();

-- ---------------------------------------------------------------------------------------------
-- 7. Admin general: moderar búsqueda y torneo, y auditoría.
-- ---------------------------------------------------------------------------------------------
select pg_temp.como('00000000-0000-4000-8000-00000000f2ff');
select pg_temp.afirma('moderación: admin general remueve una búsqueda',
  (public.moderar_busqueda((select v::uuid from ctx where k = 'busqueda'), 'removida')).estado = 'removida', 'removida');
select pg_temp.espera('moderación: búsqueda removida no genera interés',
  $q$select public.manifestar_interes((select v::uuid from ctx where k = 'busqueda'))$q$,
  'busqueda_no_disponible');
select pg_temp.afirma('moderación: admin general pausa un torneo',
  (public.moderar_torneo((select v::uuid from ctx where k = 'torneo'), 'pausar')).estado = 'pausado', 'pausado');
select pg_temp.superusuario();
select pg_temp.afirma('moderación: queda en audit_log',
  exists (select 1 from public.audit_log where accion = 'moderar_torneo' and venue_id = (select v::uuid from ctx where k = 'venue_a')),
  'moderar_torneo auditado');

-- ---------------------------------------------------------------------------------------------
-- Resultado. Falla si alguna prueba no pasó.
-- ---------------------------------------------------------------------------------------------
do $$
declare
  fallos int;
begin
  select count(*) into fallos from resultado where not coalesce(ok, false);
  if fallos > 0 then
    raise exception 'FALLO: % prueba(s) de la Fase 2 no pasaron', fallos;
  end if;
end $$;

select paso, ok, detalle from resultado order by paso;
