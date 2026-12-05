-- Documentación de los comercios (constancia de inscripción, DNI del titular, habilitación): archivos privados en Storage.
-- Solo ve y sube quien puede aprobar comercios. Los archivos no se pueden borrar desde la app: quedan como respaldo.

create or replace function ops.puede_docs() returns boolean language sql stable security definer set search_path = '' as $$
  select privado.puede_admin('merchants.approve');
$$;
revoke all on function ops.puede_docs() from public, anon;
grant execute on function ops.puede_docs() to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('kyb-docs', 'kyb-docs', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = 10485760, allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

create policy kyb_docs_subir on storage.objects for insert to authenticated with check (bucket_id = 'kyb-docs' and ops.puede_docs());
create policy kyb_docs_ver on storage.objects for select to authenticated using (bucket_id = 'kyb-docs' and ops.puede_docs());

create table if not exists ops.merchant_documents (
  id          uuid primary key default gen_random_uuid(),
  local_id    text not null references public.locales(id) on delete cascade,
  tipo        text not null check (tipo in ('constancia_inscripcion', 'dni_titular', 'habilitacion', 'contrato', 'otro')),
  nombre      text not null check (char_length(nombre) between 1 and 120),
  path        text not null unique,
  mime        text,
  size_bytes  integer check (size_bytes >= 0),
  uploaded_by uuid references auth.users(id),
  created_at  timestamptz not null default now()
);
create index if not exists merchant_documents_local_idx on ops.merchant_documents (local_id, created_at desc);
alter table ops.merchant_documents enable row level security;
revoke all on ops.merchant_documents from public, anon, authenticated;

create or replace function public.ops_docs_lista(p_local text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.puede_admin('merchants.view') then raise exception 'Sin permiso' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'tipo', d.tipo, 'nombre', d.nombre, 'path', d.path, 'mime', d.mime, 'tamano', d.size_bytes, 'creado', d.created_at) order by d.created_at desc)
    from ops.merchant_documents d where d.local_id = p_local), '[]'::jsonb);
end $$;

-- Registra un archivo que ya se subió a Storage. Verifica que exista de verdad y que esté en la carpeta del comercio.
create or replace function public.ops_doc_registrar(p_local text, p_tipo text, p_nombre text, p_path text, p_mime text, p_size integer) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not privado.puede_admin('merchants.approve') then raise exception 'Sin permiso para cargar documentación' using errcode = '42501'; end if;
  if not exists (select 1 from public.locales where id = p_local) then raise exception 'Ese comercio no existe' using errcode = 'P0002'; end if;
  if p_tipo not in ('constancia_inscripcion', 'dni_titular', 'habilitacion', 'contrato', 'otro') then raise exception 'Elegí el tipo de documento' using errcode = '22023'; end if;
  if p_path is null or left(p_path, char_length(p_local) + 1) <> p_local || '/' then raise exception 'El archivo tiene que estar en la carpeta del comercio' using errcode = '22023'; end if;
  if not exists (select 1 from storage.objects where bucket_id = 'kyb-docs' and name = p_path) then raise exception 'No encontramos el archivo subido' using errcode = 'P0002'; end if;
  insert into ops.merchant_documents (local_id, tipo, nombre, path, mime, size_bytes, uploaded_by)
  values (p_local, p_tipo, left(trim(coalesce(p_nombre, 'documento')), 120), p_path, p_mime, p_size, (select auth.uid())) returning id into v_id;
  insert into public.auditoria_admin (autor_id, autor_rol, accion, detalle) values ((select auth.uid()), 'operador', 'doc_registrar', jsonb_build_object('local', p_local, 'tipo', p_tipo));
  return v_id;
end $$;

revoke all on function public.ops_docs_lista(text), public.ops_doc_registrar(text, text, text, text, text, integer) from public, anon;
grant execute on function public.ops_docs_lista(text), public.ops_doc_registrar(text, text, text, text, text, integer) to authenticated;
