-- Fase 2 · B. Fotos del local (hasta 6) y logo, con buckets privados y lectura pública sólo de lo aprobado.
-- Los archivos los sube el equipo del local directo a Storage (policy por membresía). La RPC valida
-- que el archivo exista, esté en la carpeta del local, y registra la fila. El límite de tipo y tamaño
-- lo aplica el bucket; la RPC lo vuelve a comprobar con los metadatos.
-- Recorte 4:3 en servidor: pendiente (Edge Function). No se hace acá.

-- ---------------------------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------------------------
create or replace function privado.carpeta_local(p_name text)
returns uuid language sql immutable set search_path = '' as $$
  select case
    when (storage.foldername(p_name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then ((storage.foldername(p_name))[1])::uuid
  end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Buckets privados con límites de tipo y tamaño.
-- ---------------------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('locales-fotos', 'locales-fotos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('locales-logos', 'locales-logos', false, 1048576, array['image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------------------------------------------
-- Fotos del local
-- ---------------------------------------------------------------------------------------------
create table public.venue_fotos (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues (id) on delete cascade,
  path text not null unique check (char_length(path) between 10 and 200),
  orden smallint not null default 0 check (orden >= 0),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'aprobada', 'oculta')),
  creado_en timestamptz not null default now()
);
create index venue_fotos_venue_idx on public.venue_fotos (venue_id, orden);

-- Máximo 6 fotos activas (pendientes o aprobadas) por local. Se evalúa en cada alta.
create or replace function privado.limitar_fotos_activas()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.estado in ('pendiente', 'aprobada') and (
    select count(*) from public.venue_fotos f
    where f.venue_id = new.venue_id and f.estado in ('pendiente', 'aprobada')
  ) >= 6 then
    raise exception 'limite_fotos' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger limitar_fotos before insert on public.venue_fotos
  for each row execute function privado.limitar_fotos_activas();

alter table public.venue_fotos enable row level security;
revoke all on public.venue_fotos from public, anon, authenticated;
grant select on public.venue_fotos to anon, authenticated;
create policy "fotos aprobadas visibles para todos" on public.venue_fotos
  for select to anon, authenticated
  using (estado = 'aprobada' or privado.puede_administrar(venue_id));

-- ---------------------------------------------------------------------------------------------
-- RPC: registrar una foto ya subida al bucket. Valida carpeta, existencia, tipo y tamaño.
-- ---------------------------------------------------------------------------------------------
create or replace function public.registrar_foto_local(p_venue_id uuid, p_path text)
returns public.venue_fotos
language plpgsql security definer set search_path = '' as $$
declare
  o record;
  f public.venue_fotos;
  v_estado text;
  v_orden smallint;
begin
  if not privado.puede_administrar(p_venue_id) then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  if privado.carpeta_local(p_path) is distinct from p_venue_id then
    raise exception 'ruta_invalida' using errcode = 'P0001';
  end if;

  select * into o from storage.objects where bucket_id = 'locales-fotos' and name = p_path;
  if not found then
    raise exception 'archivo_no_encontrado' using errcode = 'P0001';
  end if;
  if coalesce(o.metadata ->> 'mimetype', '') not in ('image/jpeg', 'image/png', 'image/webp')
     or coalesce((o.metadata ->> 'size')::bigint, 0) > 5242880 then
    raise exception 'archivo_invalido' using errcode = 'P0001';
  end if;

  -- Serializa altas de fotos del mismo local (el conteo del trigger no compite).
  perform 1 from public.venues v where v.id = p_venue_id for update;

  select case when a.moderar_fotos then 'pendiente' else 'aprobada' end into v_estado
    from public.plataforma_ajustes a where a.id = 1;
  select coalesce(max(orden) + 1, 0) into v_orden from public.venue_fotos
    where venue_id = p_venue_id and estado <> 'oculta';

  insert into public.venue_fotos (venue_id, path, orden, estado)
  values (p_venue_id, p_path, v_orden, v_estado)
  returning * into f;

  perform privado.registrar_auditoria(p_venue_id, 'subir_foto', 'venue_fotos', f.id::text,
    jsonb_build_object('estado', f.estado));
  return f;
end;
$$;

-- RPC: reordenar fotos activas del local. Recibe los ids en el orden deseado.
create or replace function public.ordenar_fotos_local(p_venue_id uuid, p_ids uuid[])
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.puede_administrar(p_venue_id) then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from unnest(p_ids) as x(id)
    where not exists (select 1 from public.venue_fotos f where f.id = x.id and f.venue_id = p_venue_id)
  ) then
    raise exception 'foto_no_pertenece_al_local' using errcode = 'P0001';
  end if;
  update public.venue_fotos f
     set orden = u.pos - 1
    from unnest(p_ids) with ordinality as u(id, pos)
   where f.id = u.id and f.venue_id = p_venue_id;
end;
$$;

-- RPC: quitar una foto del local. Devuelve la ruta para borrar el archivo desde el cliente con su sesión.
create or replace function public.quitar_foto_local(p_foto_id uuid)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  f public.venue_fotos;
begin
  select * into f from public.venue_fotos where id = p_foto_id;
  if not found or not privado.puede_administrar(f.venue_id) then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  delete from public.venue_fotos where id = p_foto_id;
  perform privado.registrar_auditoria(f.venue_id, 'quitar_foto', 'venue_fotos', p_foto_id::text,
    jsonb_build_object('estado_anterior', f.estado));
  return f.path;
end;
$$;

-- RPC admin general: aprobar u ocultar una foto. Auditada.
create or replace function public.moderar_foto(p_foto_id uuid, p_estado text)
returns public.venue_fotos
language plpgsql security definer set search_path = '' as $$
declare
  f public.venue_fotos;
begin
  if not privado.es_super_admin() then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  if p_estado not in ('aprobada', 'oculta') then
    raise exception 'estado_invalido' using errcode = 'P0001';
  end if;
  update public.venue_fotos set estado = p_estado where id = p_foto_id returning * into f;
  if not found then
    raise exception 'no_encontrado' using errcode = 'P0001';
  end if;
  perform privado.registrar_auditoria(f.venue_id, 'moderar_foto', 'venue_fotos', p_foto_id::text,
    jsonb_build_object('estado', p_estado));
  return f;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Logo del local
-- ---------------------------------------------------------------------------------------------
create or replace function public.registrar_logo_local(p_venue_id uuid, p_path text)
returns public.venues
language plpgsql security definer set search_path = '' as $$
declare
  o record;
  v public.venues;
  v_estado text;
begin
  if not privado.puede_administrar(p_venue_id) then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  if privado.carpeta_local(p_path) is distinct from p_venue_id then
    raise exception 'ruta_invalida' using errcode = 'P0001';
  end if;
  select * into o from storage.objects where bucket_id = 'locales-logos' and name = p_path;
  if not found then
    raise exception 'archivo_no_encontrado' using errcode = 'P0001';
  end if;
  if coalesce(o.metadata ->> 'mimetype', '') not in ('image/png', 'image/webp')
     or coalesce((o.metadata ->> 'size')::bigint, 0) > 1048576 then
    raise exception 'archivo_invalido' using errcode = 'P0001';
  end if;

  select case when a.moderar_logos then 'pendiente' else 'aprobado' end into v_estado
    from public.plataforma_ajustes a where a.id = 1;

  update public.venues
     set logo_path = p_path, logo_estado = v_estado
   where id = p_venue_id
   returning * into v;

  perform privado.registrar_auditoria(p_venue_id, 'subir_logo', 'venues', p_venue_id::text,
    jsonb_build_object('estado', v_estado));
  return v;
end;
$$;

create or replace function public.moderar_logo(p_venue_id uuid, p_estado text)
returns public.venues
language plpgsql security definer set search_path = '' as $$
declare
  v public.venues;
begin
  if not privado.es_super_admin() then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  if p_estado not in ('aprobado', 'oculto') then
    raise exception 'estado_invalido' using errcode = 'P0001';
  end if;
  update public.venues set logo_estado = p_estado where id = p_venue_id returning * into v;
  if not found then
    raise exception 'no_encontrado' using errcode = 'P0001';
  end if;
  perform privado.registrar_auditoria(p_venue_id, 'moderar_logo', 'venues', p_venue_id::text,
    jsonb_build_object('estado', p_estado));
  return v;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Políticas de Storage. Lectura pública sólo de objetos aprobados. Escritura y borrado sólo del equipo del local.
-- ---------------------------------------------------------------------------------------------
create policy "fotos de locales: lectura de aprobadas" on storage.objects
  for select to anon, authenticated
  using (
    bucket_id = 'locales-fotos'
    and exists (select 1 from public.venue_fotos f where f.path = name and f.estado = 'aprobada')
  );

create policy "logos de locales: lectura de aprobados" on storage.objects
  for select to anon, authenticated
  using (
    bucket_id = 'locales-logos'
    and exists (select 1 from public.venues v where v.logo_path = name and v.logo_estado = 'aprobado')
  );

create policy "equipo del local sube a su carpeta" on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('locales-fotos', 'locales-logos')
    and privado.carpeta_local(name) is not null
    and privado.puede_administrar(privado.carpeta_local(name))
  );

create policy "equipo del local borra de su carpeta" on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('locales-fotos', 'locales-logos')
    and privado.carpeta_local(name) is not null
    and privado.puede_administrar(privado.carpeta_local(name))
  );

-- ---------------------------------------------------------------------------------------------
-- Permisos de funciones nuevas
-- ---------------------------------------------------------------------------------------------
revoke all on function privado.carpeta_local(text) from public, anon, authenticated;
grant execute on function privado.carpeta_local(text) to anon, authenticated;
revoke all on function privado.limitar_fotos_activas() from public, anon, authenticated;

revoke all on function public.registrar_foto_local(uuid, text) from public, anon, authenticated;
revoke all on function public.ordenar_fotos_local(uuid, uuid[]) from public, anon, authenticated;
revoke all on function public.quitar_foto_local(uuid) from public, anon, authenticated;
revoke all on function public.moderar_foto(uuid, text) from public, anon, authenticated;
revoke all on function public.registrar_logo_local(uuid, text) from public, anon, authenticated;
revoke all on function public.moderar_logo(uuid, text) from public, anon, authenticated;
grant execute on function public.registrar_foto_local(uuid, text) to authenticated;
grant execute on function public.ordenar_fotos_local(uuid, uuid[]) to authenticated;
grant execute on function public.quitar_foto_local(uuid) to authenticated;
grant execute on function public.moderar_foto(uuid, text) to authenticated;
grant execute on function public.registrar_logo_local(uuid, text) to authenticated;
grant execute on function public.moderar_logo(uuid, text) to authenticated;

-- Las políticas RLS de fotos y Storage llaman a privado.puede_administrar con el rol del usuario.
-- Devuelve sólo si la persona que consulta administra ese local: no revela datos de terceros.
grant execute on function privado.puede_administrar(uuid) to anon, authenticated;
