-- Acceso por DNI, perfil de cada persona y alcance de administración.
-- Autenticación: la cuenta de Supabase Auth se crea con un correo interno derivado del DNI y la
-- contraseña de 6 dígitos. El DNI es único por cuenta (restricción abajo).
-- Alcance: admin de local = miembro de venue_members (solo su local); admin de plataforma =
-- profiles.rol = 'super_admin' (ve todo). Ninguna función nueva permite que una persona se asigne roles.

-- ---------------------------------------------------------------------------------------------
-- Datos de la persona
-- ---------------------------------------------------------------------------------------------
alter table public.profiles
  add column dni text unique check (dni is null or dni ~ '^[0-9]{7,8}$'),
  add column email_contacto text
    check (email_contacto is null or char_length(email_contacto) between 5 and 254);

-- ---------------------------------------------------------------------------------------------
-- RPC: completar o editar el perfil propio. Valida todo en el servidor.
-- Errores de negocio con código en el mensaje (P0001): perfil_invalido, dni_en_uso, no_autenticado.
-- ---------------------------------------------------------------------------------------------
create or replace function public.guardar_perfil(
  p_nombre text,
  p_apellido text,
  p_dni text,
  p_telefono text,
  p_email_contacto text default null
)
returns public.profiles
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_nombre text := btrim(coalesce(p_nombre, ''));
  v_apellido text := btrim(coalesce(p_apellido, ''));
  v_dni text := btrim(coalesce(p_dni, ''));
  v_telefono text := btrim(coalesce(p_telefono, ''));
  v_email text := nullif(btrim(coalesce(p_email_contacto, '')), '');
  p public.profiles;
begin
  if v_uid is null then
    raise exception 'no_autenticado' using errcode = 'P0001';
  end if;

  if char_length(v_nombre) not between 2 and 80
     or char_length(v_apellido) not between 2 and 80
     or v_dni !~ '^[0-9]{7,8}$'
     or v_telefono !~ '^\+?[0-9]{8,15}$'
     or (v_email is not null and (char_length(v_email) > 254 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'))
  then
    raise exception 'perfil_invalido' using errcode = 'P0001';
  end if;

  begin
    update public.profiles
       set nombre = v_nombre,
           apellido = v_apellido,
           dni = v_dni,
           telefono = v_telefono,
           email_contacto = v_email
     where id = v_uid
     returning * into p;
  exception when unique_violation then
    raise exception 'dni_en_uso' using errcode = 'P0001';
  end;

  if not found then
    raise exception 'no_autenticado' using errcode = 'P0001';
  end if;
  return p;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- RPC: perfil propio (nunca el de otra persona).
-- ---------------------------------------------------------------------------------------------
create or replace function public.mi_perfil()
returns public.profiles
language sql stable security definer set search_path = '' as $$
  select p.* from public.profiles p where p.id = (select auth.uid());
$$;

-- ---------------------------------------------------------------------------------------------
-- RPC: locales que administra la persona. Admin de local: sólo los suyos (rol owner | staff).
-- Admin de plataforma: todos, con rol 'plataforma'.
-- ---------------------------------------------------------------------------------------------
create or replace function public.mis_locales()
returns table (venue_id uuid, slug text, nombre text, estado text, rol text)
language sql stable security definer set search_path = '' as $$
  select v.id, v.slug, v.nombre, v.estado,
         coalesce(m.rol, 'plataforma')
  from public.venues v
  left join public.venue_members m
    on m.venue_id = v.id and m.user_id = (select auth.uid())
  where (select auth.uid()) is not null
    and (m.user_id is not null or privado.es_super_admin())
  order by v.nombre;
$$;

-- ---------------------------------------------------------------------------------------------
-- RPC: listado de personas para la administración de plataforma. Sólo super_admin.
-- ---------------------------------------------------------------------------------------------
create or replace function public.admin_listar_personas(p_busqueda text default null, p_limite integer default 50)
returns table (id uuid, rol text, nombre text, apellido text, dni text, telefono text, email_contacto text, creado_en timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.es_super_admin() then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  return query
    select p.id, p.rol, p.nombre, p.apellido, p.dni, p.telefono, p.email_contacto, p.creado_en
    from public.profiles p
    where p.dni is not null
      and (p_busqueda is null
           or p.dni like '%' || regexp_replace(p_busqueda, '[^0-9]', '', 'g') || '%'
           or (p.nombre || ' ' || p.apellido) ilike '%' || btrim(p_busqueda) || '%')
    order by p.apellido, p.nombre
    limit least(greatest(coalesce(p_limite, 50), 1), 200);
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Permisos: sólo las RPC nuevas se abren. Los campos de identidad (dni, email) no tienen grant
-- de update directo: se escriben únicamente con guardar_perfil.
-- ---------------------------------------------------------------------------------------------
revoke all on function public.guardar_perfil(text, text, text, text, text) from public, anon, authenticated;
revoke all on function public.mi_perfil() from public, anon, authenticated;
revoke all on function public.mis_locales() from public, anon, authenticated;
revoke all on function public.admin_listar_personas(text, integer) from public, anon, authenticated;

grant execute on function public.guardar_perfil(text, text, text, text, text) to authenticated;
grant execute on function public.mi_perfil() to authenticated;
grant execute on function public.mis_locales() to authenticated;
grant execute on function public.admin_listar_personas(text, integer) to authenticated;

revoke update on public.profiles from authenticated;
grant update (nombre, apellido) on public.profiles to authenticated;
