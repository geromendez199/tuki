-- Pruebas de ciudades (solo Argentina), ciudades creadas desde la dirección del local y medios de cobro.
-- Requiere entorno_local.sql y todas las migraciones hasta 20261210100000_solo_argentina_ciudades_por_direccion.sql.
--
-- psql -v ON_ERROR_STOP=1 -f supabase/tests/ciudades_paises.sql

\set ON_ERROR_STOP 1
set search_path = public, extensions;

create temp table resultado (paso text, ok boolean, detalle text);
grant all on resultado to public;

create or replace function pg_temp.espera_error(p_paso text, p_sql text, p_codigo text)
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

insert into resultado
select 'rafaela es AR / ARS / Buenos Aires', pais = 'AR' and moneda = 'ARS' and zona_horaria = 'America/Argentina/Buenos_Aires', ''
from public.cities where slug = 'rafaela';
insert into resultado
select 'no queda ninguna ciudad fuera de Argentina', not exists (select 1 from public.cities where pais <> 'AR' or moneda <> 'ARS' or slug = 'madrid'), '';

insert into public.venues (slug, nombre, direccion, ciudad_id)
  select 'local-de-prueba', 'Local de prueba', 'Calle 123', id from public.cities where slug = 'rafaela';

select pg_temp.espera_error('ciudad de España rechazada',
  $q$insert into public.cities (slug, nombre, pais, moneda, zona_horaria) values ('prueba-mal', 'Prueba', 'ES', 'ARS', 'Europe/Madrid')$q$, 'cities_pais_check');
select pg_temp.espera_error('ciudad argentina con moneda EUR rechazada',
  $q$insert into public.cities (slug, nombre, pais, moneda, zona_horaria) values ('prueba-mal', 'Prueba', 'AR', 'EUR', 'America/Argentina/Buenos_Aires')$q$, 'cities_moneda_check');
select pg_temp.espera_error('misma ciudad y provincia no se duplica (sin distinguir mayúsculas)',
  $q$insert into public.cities (slug, nombre, provincia) values ('rafaela-2', 'RAFAELA', 'santa fe')$q$, 'cities_nombre_provincia_uq');
select pg_temp.espera_error('WhatsApp de España rechazado en el local',
  $q$update public.venues set whatsapp = '+34612345678' where slug = 'local-de-prueba'$q$, 'venues_whatsapp_check');
select pg_temp.espera_error('medio de cobro inválido rechazado',
  $q$update public.venues set medios_cobro = array['tarjeta']::text[] where true$q$, 'venues_medios_cobro_check');
select pg_temp.espera_error('medios vacíos rechazados',
  $q$update public.venues set medios_cobro = '{}'::text[] where true$q$, 'venues_medios_cobro_check');

insert into resultado
select 'locales de Rafaela cobran con Mercado Pago', bool_and(medios_cobro = array['mercadopago']::text[]), ''
from public.venues v join public.cities c on c.id = v.ciudad_id where c.slug = 'rafaela';

-- crear_local: la ciudad nace de la dirección. Se prueba como persona autenticada.
insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000c1', 'dueno-ciudades@prueba.invalid');
insert into public.profiles (id, rol) values ('00000000-0000-4000-8000-0000000000c1', 'customer')
  on conflict (id) do nothing;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-0000000000c1"}', false);
set role authenticated;

select public.crear_local('Local Uno', 'local-uno-ciudades', 'San Martín 100', null, 'Sunchales', 'Santa Fe', -30.9439, -61.5605);
select public.crear_local('Local Dos', 'local-dos-ciudades', 'Belgrano 200', '+5493492555123', 'sunchales', 'Santa Fe', null, null);
select public.crear_local('Local Tres', 'local-tres-ciudades', 'Mitre 300', null, 'Sunchales', 'Córdoba', null, null);
select public.crear_local('Local Cuatro', 'local-cuatro-ciudades', 'Mitre 400', null, 'Rafaela', 'Santa Fe', null, null);

reset role;

insert into resultado
select 'crear_local crea la ciudad desde la dirección (AR / ARS / Buenos Aires)',
       count(*) = 1 and bool_and(pais = 'AR' and moneda = 'ARS' and zona_horaria = 'America/Argentina/Buenos_Aires' and slug = 'sunchales' and activa), ''
from public.cities where lower(nombre) = 'sunchales' and provincia = 'Santa Fe';
insert into resultado
select 'dos locales de la misma ciudad comparten la fila',
       (select count(distinct ciudad_id) from public.venues where slug in ('local-uno-ciudades', 'local-dos-ciudades')) = 1, '';
insert into resultado
select 'la misma ciudad en otra provincia es otra fila con slug distinto',
       (select count(*) from public.cities where lower(nombre) = 'sunchales') = 2
       and exists (select 1 from public.cities where slug = 'sunchales-cordoba' and provincia = 'Córdoba'), '';
insert into resultado
select 'una ciudad existente (Rafaela) se reutiliza sin duplicarse',
       (select count(*) from public.cities where lower(nombre) = 'rafaela') = 1, '';
insert into resultado
select 'el local guarda coordenadas y zona de la ciudad',
       exists (select 1 from public.venues where slug = 'local-uno-ciudades' and latitud = -30.9439 and longitud = -61.5605
                and zona_horaria = 'America/Argentina/Buenos_Aires' and estado = 'pendiente'), '';

set role authenticated;
select pg_temp.espera_error('crear_local: provincia que no existe',
  $q$select public.crear_local('X Local', 'x-local-ciudades', 'Calle 1', null, 'Sunchales', 'Texas', null, null)$q$, 'provincia_invalida');
select pg_temp.espera_error('crear_local: ciudad con caracteres no permitidos',
  $q$select public.crear_local('X Local', 'x-local-ciudades', 'Calle 1', null, '<b>Hola</b>', 'Santa Fe', null, null)$q$, 'ciudad_invalida');
select pg_temp.espera_error('crear_local: ciudad vacía',
  $q$select public.crear_local('X Local', 'x-local-ciudades', 'Calle 1', null, '  ', 'Santa Fe', null, null)$q$, 'ciudad_invalida');
select pg_temp.espera_error('crear_local: coordenadas fuera de Argentina (Madrid)',
  $q$select public.crear_local('X Local', 'x-local-ciudades', 'Calle 1', null, 'Sunchales', 'Santa Fe', 40.4168, -3.7038)$q$, 'ubicacion_invalida');
select pg_temp.espera_error('crear_local: latitud sin longitud',
  $q$select public.crear_local('X Local', 'x-local-ciudades', 'Calle 1', null, 'Sunchales', 'Santa Fe', -30.9, null)$q$, 'ubicacion_invalida');
select pg_temp.espera_error('crear_local: WhatsApp de España',
  $q$select public.crear_local('X Local', 'x-local-ciudades', 'Calle 1', '+34 612 345 678', 'Sunchales', 'Santa Fe', null, null)$q$, 'whatsapp_invalido');
reset role;
select set_config('request.jwt.claims', '{}', false);
select pg_temp.espera_error('crear_local: sin sesión no crea nada',
  $q$select public.crear_local('X Local', 'x-local-ciudades', 'Calle 1', null, 'Sunchales', 'Santa Fe', null, null)$q$, 'sesion_requerida');

update public.cities set activa = false where slug = 'sunchales';
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-0000000000c1"}', false);
set role authenticated;
select pg_temp.espera_error('crear_local: una ciudad desactivada por la administración no se reactiva sola',
  $q$select public.crear_local('X Local', 'x-local-ciudades', 'Calle 1', null, 'Sunchales', 'Santa Fe', null, null)$q$, 'ciudad_no_disponible');
reset role;

select paso, case when ok then 'OK' else 'FALLO' end as estado, detalle from resultado order by paso;

do $$
begin
  if exists (select 1 from resultado where not ok) then
    raise exception 'hay pruebas que fallan';
  end if;
end $$;
