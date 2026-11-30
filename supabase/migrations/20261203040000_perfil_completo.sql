-- Perfil completo de cada persona: foto (opcional), nombre, apellido, celular y fecha de nacimiento (opcional).
-- Solo para cuentas con email (las sesiones sin cuenta no tienen perfil). Todo se valida en el servidor.

alter table public.perfiles add column if not exists foto_url text;
alter table public.perfiles add column if not exists nacimiento date;

-- Fotos: bucket público de lectura (la URL lleva un número de versión), escritura solo en la carpeta propia.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatares', 'avatares', true, 1048576, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = true, file_size_limit = 1048576, allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png'];

drop policy if exists avatares_subir on storage.objects;
drop policy if exists avatares_cambiar on storage.objects;
drop policy if exists avatares_borrar on storage.objects;
drop policy if exists avatares_ver_propio on storage.objects;
-- Con cuenta (no anónima) y solo en {usuario}/perfil.*
create policy avatares_subir on storage.objects for insert to authenticated
  with check (bucket_id = 'avatares' and (storage.foldername(name))[1] = (select auth.uid())::text
              and not coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false));
create policy avatares_cambiar on storage.objects for update to authenticated
  using (bucket_id = 'avatares' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatares' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy avatares_borrar on storage.objects for delete to authenticated
  using (bucket_id = 'avatares' and (storage.foldername(name))[1] = (select auth.uid())::text);
-- El upsert necesita poder leer el objeto propio.
create policy avatares_ver_propio on storage.objects for select to authenticated
  using (bucket_id = 'avatares' and (storage.foldername(name))[1] = (select auth.uid())::text);

create or replace function public.mi_perfil() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('nombre', p.nombre, 'apellido', p.apellido, 'telefono', p.telefono,
                            'foto_url', p.foto_url, 'nacimiento', p.nacimiento)
  from public.perfiles p where p.usuario_id = (select auth.uid());
$$;

-- Editar el perfil. Si la cuenta todavía no tenía perfil (entró con enlace), se crea y hay que aceptar los términos.
create or replace function public.actualizar_perfil(p_nombre text, p_apellido text, p_telefono text,
                                                    p_nacimiento date default null, p_acepta_terminos boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_tel text := public.normalizar_celular(p_telefono);
  v_nombre text := trim(regexp_replace(coalesce(p_nombre, ''), '\s+', ' ', 'g'));
  v_apellido text := trim(regexp_replace(coalesce(p_apellido, ''), '\s+', ' ', 'g'));
  v_existe boolean;
begin
  if v_uid is null then raise exception 'Necesitás una sesión' using errcode = '28000'; end if;
  if coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) then
    raise exception 'Creá tu cuenta para tener un perfil' using errcode = '42501';
  end if;
  if char_length(v_nombre) not between 2 and 60 then raise exception 'Escribí tu nombre' using errcode = '22023'; end if;
  if char_length(v_apellido) not between 2 and 60 then raise exception 'Escribí tu apellido' using errcode = '22023'; end if;
  if v_tel is null then raise exception 'Revisá el celular: característica y número, por ej. 3492 123456' using errcode = '22023'; end if;
  if p_nacimiento is not null and (p_nacimiento < date '1900-01-01' or p_nacimiento > current_date - interval '13 years') then
    raise exception 'Revisá la fecha de nacimiento' using errcode = '22023';
  end if;
  select exists (select 1 from public.perfiles where usuario_id = v_uid) into v_existe;
  if not v_existe and not coalesce(p_acepta_terminos, false) then
    raise exception 'Para guardar tu perfil tenés que aceptar los términos y la privacidad' using errcode = '22023';
  end if;
  insert into public.perfiles (usuario_id, nombre, apellido, telefono, nacimiento, terminos_aceptados_el)
  values (v_uid, v_nombre, v_apellido, v_tel, p_nacimiento, now())
  on conflict (usuario_id) do update set nombre = excluded.nombre, apellido = excluded.apellido, telefono = excluded.telefono,
    nacimiento = excluded.nacimiento, actualizado_en = now();
  return public.mi_perfil();
end $$;

-- Después de subir {usuario}/perfil.jpg, guarda la URL con versión (para que se vea la nueva enseguida). p_quitar borra la referencia.
create or replace function public.guardar_foto_perfil(p_quitar boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_ver text;
begin
  if v_uid is null then raise exception 'Necesitás una sesión' using errcode = '28000'; end if;
  if not exists (select 1 from public.perfiles where usuario_id = v_uid) then
    raise exception 'Primero completá tu nombre, apellido y celular' using errcode = 'P0001';
  end if;
  if coalesce(p_quitar, false) then
    update public.perfiles set foto_url = null, actualizado_en = now() where usuario_id = v_uid;
    return public.mi_perfil();
  end if;
  select extract(epoch from coalesce(o.updated_at, o.created_at))::bigint::text into v_ver
  from storage.objects o where o.bucket_id = 'avatares' and o.name = v_uid::text || '/perfil.jpg';
  if v_ver is null then raise exception 'No encontramos la foto. Probá subirla de nuevo' using errcode = 'P0002'; end if;
  update public.perfiles
     set foto_url = 'https://eikipkjfbwibdullbjrh.supabase.co/storage/v1/object/public/avatares/' || v_uid::text || '/perfil.jpg?v=' || v_ver,
         actualizado_en = now()
   where usuario_id = v_uid;
  return public.mi_perfil();
end $$;

revoke all on function public.actualizar_perfil(text, text, text, date, boolean) from public, anon;
revoke all on function public.guardar_foto_perfil(boolean) from public, anon;
grant execute on function public.actualizar_perfil(text, text, text, date, boolean) to authenticated;
grant execute on function public.guardar_foto_perfil(boolean) to authenticated;
