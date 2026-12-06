-- Pruebas de acceso por DNI, perfil y alcance de administración.
-- Requiere entorno_local.sql y todas las migraciones hasta 20261206000000_acceso_dni_perfil.sql.
--
-- psql -v ON_ERROR_STOP=1 -f supabase/tests/acceso_dni.sql

\set ON_ERROR_STOP 1
set search_path = public, extensions;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000d001', 'dni-30111222@cuentas.tuki-app.com.ar', '{}'),
  ('00000000-0000-4000-8000-00000000d002', 'dni-31222333@cuentas.tuki-app.com.ar', '{}'),
  ('00000000-0000-4000-8000-00000000d003', 'dni-32333444@cuentas.tuki-app.com.ar', '{}'),
  ('00000000-0000-4000-8000-00000000d0ff', 'dni-99999999@cuentas.tuki-app.com.ar', '{}');

insert into public.plataforma_roles (user_id, rol) values ('00000000-0000-4000-8000-00000000d0ff', 'admin_general');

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

-- 1. Sin sesión: no se puede guardar perfil.
select set_config('request.jwt.claims', '{}', false);
select pg_temp.espera_error('sin sesion no guarda',
  $q$select public.guardar_perfil('Ana', 'Pérez', '30111222', '+5493491111111', null)$q$, 'no_autenticado');

-- 2. Perfil válido para la persona 1.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000d001"}', false);
select public.guardar_perfil('  Ana ', 'Pérez', '30111222', '+5493491111111', 'ana@example.com');
insert into resultado
select 'perfil valido',
       coalesce((select dni = '30111222' and nombre = 'Ana' and email_contacto = 'ana@example.com'
                 from public.profiles where id = '00000000-0000-4000-8000-00000000d001'), false),
       'dni, nombre recortado y email guardados';

-- 3. Validaciones de formato.
select pg_temp.espera_error('dni corto',
  $q$select public.guardar_perfil('Ana', 'Pérez', '1234', '+5493491111111', null)$q$, 'perfil_invalido');
select pg_temp.espera_error('dni con letras',
  $q$select public.guardar_perfil('Ana', 'Pérez', '30.111.222', '+5493491111111', null)$q$, 'perfil_invalido');
select pg_temp.espera_error('nombre vacio',
  $q$select public.guardar_perfil('  ', 'Pérez', '30111222', '+5493491111111', null)$q$, 'perfil_invalido');
select pg_temp.espera_error('telefono invalido',
  $q$select public.guardar_perfil('Ana', 'Pérez', '30111222', 'no es telefono', null)$q$, 'perfil_invalido');
select pg_temp.espera_error('email invalido',
  $q$select public.guardar_perfil('Ana', 'Pérez', '30111222', '+5493491111111', 'mal-email')$q$, 'perfil_invalido');

-- 4. DNI único: la persona 2 no puede usar el DNI de la 1.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000d002"}', false);
select pg_temp.espera_error('dni repetido',
  $q$select public.guardar_perfil('Luis', 'Gómez', '30111222', '+5493492222222', null)$q$, 'dni_en_uso');
select public.guardar_perfil('Luis', 'Gómez', '31222333', '+5493492222222', null);

-- 5. Cada persona ve sólo su perfil.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000d002"}', false);
insert into resultado
select 'mi_perfil propio',
       (select id from public.mi_perfil()) = '00000000-0000-4000-8000-00000000d002',
       'perfil de la persona 2';

-- 6. Locales: admin de local sólo ve el suyo. Creamos el local con la persona 1.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000d001"}', false);
select public.crear_local('Complejo Norte', 'complejo-norte-dni', 'Av. Test 100', '+5493491000001');
insert into resultado
select 'admin local ve su local',
       (select count(*) = 1 and bool_and(rol = 'owner') from public.mis_locales()),
       'owner ve un local';

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000d002"}', false);
insert into resultado
select 'otra persona no ve el local ajeno',
       (select count(*) = 0 from public.mis_locales()),
       'sin locales propios';

-- 7. Administración de plataforma: ve todos los locales y todas las personas.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000d0ff"}', false);
insert into resultado
select 'super admin ve todos los locales',
       (select count(*) >= 1 and bool_and(rol = 'plataforma') from public.mis_locales()),
       'rol plataforma';
insert into resultado
select 'super admin lista personas con dni',
       (select count(*) >= 2 from public.admin_listar_personas(null, 50)),
       'personas con dni';
insert into resultado
select 'busqueda por dni',
       (select count(*) = 1 from public.admin_listar_personas('31222', 50)),
       'coincide una persona';

-- 8. Admin de local no lista personas de la plataforma.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000d001"}', false);
select pg_temp.espera_error('admin local no lista personas',
  $q$select * from public.admin_listar_personas(null, 50)$q$, 'permiso_denegado');

-- 9. Los campos de identidad no se escriben directo: sólo por guardar_perfil.
insert into resultado
select 'sin update directo de dni',
       not has_column_privilege('authenticated', 'public.profiles', 'dni', 'UPDATE')
       and not has_column_privilege('authenticated', 'public.profiles', 'email_contacto', 'UPDATE')
       and not has_column_privilege('authenticated', 'public.profiles', 'rol', 'UPDATE'),
       'solo nombre y apellido';

select set_config('request.jwt.claims', '{}', false);

do $$
declare
  fallos int;
begin
  select count(*) into fallos from resultado where not coalesce(ok, false);
  if fallos > 0 then
    raise exception 'FALLO: % prueba(s) de acceso por DNI no pasaron. Ver resultado.', fallos;
  end if;
end $$;

select paso, ok, detalle from resultado order by paso;
