-- Entorno local mínimo para probar las migraciones de turnos fuera de Supabase.
-- Imita lo que Supabase provee: roles anon/authenticated/service_role, esquema auth con auth.uid(),
-- grants por defecto sobre public y la extensión btree_gist en el search_path.
-- Solo para pruebas locales. No se aplica nunca al proyecto "Tuki".
--
-- Uso:
--   psql -v ON_ERROR_STOP=1 -f supabase/tests/entorno_local.sql
--   psql -v ON_ERROR_STOP=1 -f supabase/migrations/20261205000000_pivot_reservas_limpieza.sql
--   psql -v ON_ERROR_STOP=1 -f supabase/migrations/20261205010000_reservas_esquema.sql
--   psql -v ON_ERROR_STOP=1 -f supabase/migrations/20261205020000_reservas_funciones.sql
--   psql -v ON_ERROR_STOP=1 -f supabase/tests/reservas.sql
--   psql -v ON_ERROR_STOP=1 -f supabase/tests/acceso_dni.sql

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
  if not exists (select 1 from pg_roles where rolname = 'supabase_auth_admin') then create role supabase_auth_admin nologin; end if;
end $$;

create schema if not exists auth;
create table if not exists auth.users (
  id uuid primary key default gen_random_uuid(),
  email text,
  raw_user_meta_data jsonb not null default '{}'::jsonb
);
-- Igual que el auth.uid() de Supabase: un GUC vacío (fuera de una sesión autenticada) da null, no error.
create or replace function auth.uid()
returns uuid language sql stable as $$
  select coalesce(
    nullif(current_setting('request.jwt.claim.sub', true), ''),
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'
  )::uuid;
$$;

create schema if not exists extensions;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;

-- Stub de Storage (Supabase lo provee). Sólo tablas y foldername; las políticas se crean igual pero no se evalúan acá.
create schema if not exists storage;
create table if not exists storage.buckets (
  id text primary key,
  name text,
  public boolean default false,
  file_size_limit bigint,
  allowed_mime_types text[]
);
create table if not exists storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text references storage.buckets (id),
  name text,
  owner uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (bucket_id, name)
);
create or replace function storage.foldername(name text)
returns text[] language sql immutable as $$
  select (string_to_array(name, '/'))[1:greatest(array_length(string_to_array(name, '/'), 1) - 1, 0)];
$$;
