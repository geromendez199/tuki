-- Pruebas de países, ciudades y medios de cobro.
-- Requiere entorno_local.sql y todas las migraciones hasta 20261206110000_paises_ciudades.sql.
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
select 'madrid es ES / EUR / Europe/Madrid', pais = 'ES' and moneda = 'EUR' and zona_horaria = 'Europe/Madrid', ''
from public.cities where slug = 'madrid';

insert into public.venues (slug, nombre, direccion, ciudad_id)
  select 'local-de-prueba', 'Local de prueba', 'Calle 123', id from public.cities where slug = 'rafaela';

select pg_temp.espera_error('ciudad ES con moneda ARS rechazada',
  $q$insert into public.cities (slug, nombre, pais, moneda, zona_horaria) values ('prueba-mal', 'Prueba', 'ES', 'ARS', 'Europe/Madrid')$q$, 'cities_pais_moneda');
select pg_temp.espera_error('medio de cobro inválido rechazado',
  $q$update public.venues set medios_cobro = array['tarjeta']::text[] where true$q$, 'venues_medios_cobro_check');
select pg_temp.espera_error('medios vacíos rechazados',
  $q$update public.venues set medios_cobro = '{}'::text[] where true$q$, 'venues_medios_cobro_check');

insert into resultado
select 'Mercado Pago ya no es medio de cobro de ningún local (ni se acepta)', not exists (select 1 from public.venues where 'mercadopago' = any(medios_cobro)), ''
union all select 'medios de cobro por defecto: efectivo', (select column_default from information_schema.columns where table_schema = 'public' and table_name = 'venues' and column_name = 'medios_cobro') like '%efectivo%', '';
select pg_temp.espera_error('mercadopago rechazado como medio de cobro',
  $q$update public.venues set medios_cobro = array['mercadopago']::text[] where true$q$, 'venues_medios_cobro_check');

select paso, case when ok then 'OK' else 'FALLO' end as estado, detalle from resultado order by paso;

do $$
begin
  if exists (select 1 from resultado where not ok) then
    raise exception 'hay pruebas que fallan';
  end if;
end $$;
