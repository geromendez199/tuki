-- Pruebas de servidor_buscar_cuenta_dni y servidor_alta_perfil (sólo service_role).
-- Requiere entorno_local.sql y todas las migraciones hasta 20261206090000_servidor_cuentas_dni.sql.
--
-- psql -v ON_ERROR_STOP=1 -f supabase/tests/cuentas_dni_servidor.sql

\set ON_ERROR_STOP 1
set search_path = public, extensions;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000c001', 'dni-30555111@cuentas.tuki-app.com.ar', '{}'),
  ('00000000-0000-4000-8000-00000000c002', 'dni-30555222@cuentas.tuki-app.com.ar', '{}');

create temp table resultado (paso text, ok boolean, detalle text);
grant all on resultado to public;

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

-- Alta de perfil como service_role.
set local role service_role;
select public.servidor_alta_perfil('00000000-0000-4000-8000-00000000c001', '  Ana ', ' Pérez ', '30555111');
reset role;

insert into resultado
select 'alta guarda nombre recortado y dni', nombre = 'Ana' and apellido = 'Pérez' and dni = '30555111', ''
from public.profiles where id = '00000000-0000-4000-8000-00000000c001';

set local role service_role;
insert into resultado
select 'buscar por dni devuelve la cuenta',
       public.servidor_buscar_cuenta_dni('30555111') = '00000000-0000-4000-8000-00000000c001', '';
insert into resultado
select 'buscar dni inexistente devuelve null',
       public.servidor_buscar_cuenta_dni('30555999') is null, '';
reset role;

select pg_temp.espera_error('dni inválido rechazado', 'service_role',
  $q$select public.servidor_alta_perfil('00000000-0000-4000-8000-00000000c002', 'Luis', 'Gómez', '3055')$q$, 'perfil_invalido');
select pg_temp.espera_error('dni duplicado rechazado (unique)', 'service_role',
  $q$select public.servidor_alta_perfil('00000000-0000-4000-8000-00000000c002', 'Luis', 'Gómez', '30555111')$q$, 'duplicate key');
select pg_temp.espera_error('perfil inexistente rechazado', 'service_role',
  $q$select public.servidor_alta_perfil('00000000-0000-4000-8000-00000000c999', 'X', 'Y', '30555333')$q$, 'perfil_inexistente');

insert into resultado
select 'anon no ejecuta búsqueda', not has_function_privilege('anon', 'public.servidor_buscar_cuenta_dni(text)', 'execute'), '';
insert into resultado
select 'authenticated no ejecuta alta', not has_function_privilege('authenticated', 'public.servidor_alta_perfil(uuid,text,text,text)', 'execute'), '';

select paso, case when ok then 'OK' else 'FALLO' end as estado, detalle from resultado order by paso;

do $$
begin
  if exists (select 1 from resultado where not ok) then
    raise exception 'hay pruebas que fallan';
  end if;
end $$;
