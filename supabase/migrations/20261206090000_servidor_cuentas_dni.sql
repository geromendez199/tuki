-- Búsqueda y alta de perfil para las rutas de cuenta por DNI. Sólo service_role.
-- service_role no tiene privilegios de tabla sobre public.profiles (se revocaron en el esquema base),
-- así que estas funciones son security definer con search_path vacío.

create or replace function public.servidor_buscar_cuenta_dni(p_dni text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select p.id from public.profiles p where p.dni = p_dni;
$$;

create or replace function public.servidor_alta_perfil(p_user_id uuid, p_nombre text, p_apellido text, p_dni text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_dni is null or p_dni !~ '^[0-9]{7,8}$' then
    raise exception 'perfil_invalido' using errcode = 'P0001';
  end if;

  update public.profiles
    set nombre = btrim(p_nombre), apellido = btrim(p_apellido), dni = p_dni
    where id = p_user_id;

  if not found then
    raise exception 'perfil_inexistente' using errcode = 'P0001';
  end if;
end;
$$;

revoke all on function public.servidor_buscar_cuenta_dni(text) from public, anon, authenticated;
revoke all on function public.servidor_alta_perfil(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.servidor_buscar_cuenta_dni(text) to service_role;
grant execute on function public.servidor_alta_perfil(uuid, text, text, text) to service_role;
