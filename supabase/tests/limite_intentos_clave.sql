-- Pruebas del límite de intentos de clave (hook public.hook_verificar_clave).
-- Requiere entorno_local.sql y todas las migraciones hasta 20261206080000_limite_intentos_clave.sql.
--
-- psql -v ON_ERROR_STOP=1 -f supabase/tests/limite_intentos_clave.sql

\set ON_ERROR_STOP 1
set search_path = public, extensions;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000e001', 'dni-40111222@cuentas.tuki-app.com.ar', '{}');

create temp table resultado (paso text, ok boolean, detalle text);
grant all on resultado to public;

-- Ejecuta el hook como supabase_auth_admin y guarda la respuesta JSON.
create temp table respuesta (paso text, salida jsonb);
grant all on respuesta to public;

create or replace function pg_temp.intento(p_paso text, p_valido boolean)
returns jsonb language plpgsql as $$
declare r jsonb;
begin
  set local role supabase_auth_admin;
  r := public.hook_verificar_clave(jsonb_build_object(
    'user_id', '00000000-0000-4000-8000-00000000e001',
    'valid', p_valido));
  reset role;
  insert into respuesta values (p_paso, r);
  return r;
end;
$$;

-- 1-5: fallos sin bloqueo: continue.
do $$
declare i int;
begin
  for i in 1..5 loop
    perform pg_temp.intento('fallo ' || i, false);
  end loop;
end $$;

insert into resultado
select 'fallos 1 a 5 continúan',
       bool_and(salida->>'decision' = 'continue'),
       string_agg(paso || '=' || (salida->>'decision'), ', ')
from respuesta;

-- 6: fallo número 6 bloquea.
select pg_temp.intento('fallo 6', false);
insert into resultado
select 'fallo 6 rechaza con bloqueo',
       salida->>'decision' = 'reject' and salida->>'message' like 'Demasiados intentos%',
       salida::text
from respuesta where paso = 'fallo 6';

-- 7: clave correcta durante el bloqueo también se rechaza.
insert into resultado
select 'clave correcta bloqueada', salida->>'decision' = 'reject', salida::text
from (select pg_temp.intento('correcta bloqueada', true) as salida) x;

-- 8: vencido el bloqueo, la clave correcta entra y resetea el conteo.
update privado.intentos_clave set bloqueado_hasta = now() - interval '1 minute'
  where user_id = '00000000-0000-4000-8000-00000000e001';
insert into resultado
select 'bloqueo vencido, clave correcta continúa', salida->>'decision' = 'continue', salida::text
from (select pg_temp.intento('correcta tras vencer', true) as salida) x;
insert into resultado
select 'éxito resetea conteo', fallos = 0 and bloqueado_hasta is null, row_to_json(i)::text
from privado.intentos_clave i where user_id = '00000000-0000-4000-8000-00000000e001';

-- 9: tras un éxito, otra vez 5 fallos no bloquean (conteo reiniciado).
do $$
declare i int;
begin
  for i in 1..5 loop
    perform pg_temp.intento('post-exito ' || i, false);
  end loop;
end $$;
insert into resultado
select 'conteo reiniciado tras éxito: 5 fallos no bloquean',
       bool_and(salida->>'decision' = 'continue'), string_agg(salida->>'decision', ',')
from respuesta where paso like 'post-exito %';

-- 10: vencido el bloqueo, un fallo reinicia el conteo en 1 (no bloquea de inmediato).
update privado.intentos_clave set bloqueado_hasta = now() - interval '1 minute', fallos = 5
  where user_id = '00000000-0000-4000-8000-00000000e001';
select pg_temp.intento('fallo tras vencer', false);
insert into resultado
select 'fallo tras bloqueo vencido reinicia en 1',
       salida->>'decision' = 'continue' and (select fallos from privado.intentos_clave where user_id = '00000000-0000-4000-8000-00000000e001') = 1,
       salida::text
from respuesta where paso = 'fallo tras vencer';

-- 11: sin user_id no hay continuación.
insert into resultado
select 'sin user_id devuelve error',
       (public.hook_verificar_clave('{"valid": false}'::jsonb))->'error'->>'http_code' = '500', '';

-- 12: anon y authenticated no pueden tocar la tabla ni ejecutar el hook.
insert into resultado
select 'authenticated sin acceso a intentos', not has_table_privilege('authenticated', 'privado.intentos_clave', 'select'), '';
insert into resultado
select 'anon sin ejecución del hook', not has_function_privilege('anon', 'public.hook_verificar_clave(jsonb)', 'execute'), '';

select paso, case when ok then 'OK' else 'FALLO' end as estado, detalle from resultado order by paso;

do $$
begin
  if exists (select 1 from resultado where not ok) then
    raise exception 'hay pruebas que fallan';
  end if;
end $$;
