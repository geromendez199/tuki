-- Pruebas de la clave de 6 dígitos del ingreso por DNI (servidor_definir_clave / servidor_verificar_clave).
-- Requiere entorno_local.sql y todas las migraciones hasta 20261206080000_clave_dni_servidor.sql.
--
-- psql -v ON_ERROR_STOP=1 -f supabase/tests/clave_dni.sql

\set ON_ERROR_STOP 1
set search_path = public, extensions;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000f001', 'dni-40111222@cuentas.tuki-app.com.ar', '{}');

create temp table resultado (paso text, ok boolean, detalle text);
grant all on resultado to public;

create or replace function pg_temp.como(p_rol text, p_sql text)
returns jsonb language plpgsql as $$
declare r jsonb;
begin
  execute format('set local role %I', p_rol);
  execute p_sql into r;
  reset role;
  return r;
end;
$$;

create or replace function pg_temp.espera_error(p_paso text, p_rol text, p_sql text, p_codigo text)
returns void language plpgsql as $$
begin
  begin
    execute format('set local role %I', p_rol);
    execute p_sql;
    reset role;
    insert into resultado values (p_paso, false, 'no hubo error; se esperaba ' || p_codigo);
  exception when others then
    reset role;
    insert into resultado values (p_paso, sqlerrm like '%' || p_codigo || '%', sqlerrm);
  end;
end;
$$;

-- Clave válida y formato.
set local role service_role; select public.servidor_definir_clave('00000000-0000-4000-8000-00000000f001', '123456'); reset role;
select pg_temp.espera_error('clave con letras rechazada', 'service_role',
  $q$select public.servidor_definir_clave('00000000-0000-4000-8000-00000000f001', '12345a')$q$, 'clave_invalida');
select pg_temp.espera_error('clave de 5 dígitos rechazada', 'service_role',
  $q$select public.servidor_definir_clave('00000000-0000-4000-8000-00000000f001', '12345')$q$, 'clave_invalida');

insert into resultado
select 'clave guardada como hash bcrypt, sin texto plano',
       clave_hash like '$2%' and position('123456' in clave_hash) = 0, ''
from privado.clave_dni where user_id = '00000000-0000-4000-8000-00000000f001';

-- Clave correcta entra.
insert into resultado
select 'clave correcta: estado ok', (pg_temp.como('service_role',
  $q$select public.servidor_verificar_clave('00000000-0000-4000-8000-00000000f001', '123456')$q$))->>'estado' = 'ok', '';

-- 5 incorrectas: intentos_restantes baja a 0 sin bloquear antes del 6.
do $$
declare i int; r jsonb;
begin
  for i in 1..5 loop
    r := pg_temp.como('service_role', $q$select public.servidor_verificar_clave('00000000-0000-4000-8000-00000000f001', '000000')$q$);
    insert into resultado values ('incorrecta ' || i,
      r->>'estado' = 'incorrecta' and (r->>'intentos_restantes')::int = 6 - i, r::text);
  end loop;
end $$;

-- 6ª incorrecta bloquea.
insert into resultado
select 'sexta incorrecta bloquea 20 min', (r->>'estado' = 'bloqueada' and (r->>'minutos_restantes')::int = 20), r::text
from (select pg_temp.como('service_role', $q$select public.servidor_verificar_clave('00000000-0000-4000-8000-00000000f001', '000000')$q$) as r) x;

insert into resultado
select 'bloqueada informa hora de desbloqueo', (r->>'bloqueado_hasta') is not null
  and (r->>'bloqueado_hasta')::timestamptz > now() + interval '19 minutes', r::text
from (select pg_temp.como('service_role', $q$select public.servidor_verificar_clave('00000000-0000-4000-8000-00000000f001', '000000')$q$) as r) x;

-- Durante el bloqueo, ni la clave correcta entra.
insert into resultado
select 'clave correcta bloqueada', (r->>'estado') = 'bloqueada', r::text
from (select pg_temp.como('service_role', $q$select public.servidor_verificar_clave('00000000-0000-4000-8000-00000000f001', '123456')$q$) as r) x;

-- Vencido el bloqueo: la clave correcta entra y resetea.
update privado.clave_dni set bloqueado_hasta = now() - interval '1 minute'
  where user_id = '00000000-0000-4000-8000-00000000f001';
insert into resultado
select 'bloqueo vencido, clave correcta ok', (pg_temp.como('service_role',
  $q$select public.servidor_verificar_clave('00000000-0000-4000-8000-00000000f001', '123456')$q$))->>'estado' = 'ok', '';
insert into resultado
select 'éxito resetea fallos y bloqueo', fallos = 0 and bloqueado_hasta is null, ''
from privado.clave_dni where user_id = '00000000-0000-4000-8000-00000000f001';

-- Vencido el bloqueo, un fallo empieza el conteo en 1 (5 intentos restantes).
update privado.clave_dni set bloqueado_hasta = now() - interval '1 minute', fallos = 5
  where user_id = '00000000-0000-4000-8000-00000000f001';
insert into resultado
select 'fallo tras bloqueo vencido: 5 restantes', (r->>'estado' = 'incorrecta' and (r->>'intentos_restantes')::int = 5), r::text
from (select pg_temp.como('service_role', $q$select public.servidor_verificar_clave('00000000-0000-4000-8000-00000000f001', '000000')$q$) as r) x;

-- Cuenta sin clave definida: nunca entra.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000f002', 'dni-40333444@cuentas.tuki-app.com.ar', '{}');
insert into resultado
select 'cuenta sin clave: incorrecta', (pg_temp.como('service_role',
  $q$select public.servidor_verificar_clave('00000000-0000-4000-8000-00000000f002', '123456')$q$))->>'estado' = 'incorrecta', '';

-- Permisos: sólo service_role.
insert into resultado
select 'anon no ejecuta verificación', not has_function_privilege('anon', 'public.servidor_verificar_clave(uuid,text)', 'execute'), '';
insert into resultado
select 'authenticated no ejecuta definición', not has_function_privilege('authenticated', 'public.servidor_definir_clave(uuid,text)', 'execute'), '';
insert into resultado
select 'authenticated no lee la tabla de claves', not has_table_privilege('authenticated', 'privado.clave_dni', 'select'), '';
select pg_temp.espera_error('anon no puede definir clave', 'anon',
  $q$select public.servidor_definir_clave('00000000-0000-4000-8000-00000000f001', '654321')$q$, 'permission denied');

select paso, case when ok then 'OK' else 'FALLO' end as estado, detalle from resultado order by paso;

do $$
begin
  if exists (select 1 from resultado where not ok) then
    raise exception 'hay pruebas que fallan';
  end if;
end $$;
