-- Documento de cuenta: DNI argentino (7-8 dígitos), DNI español (8 dígitos + letra) y NIE (X/Y/Z + 7 dígitos + letra).
-- La letra de control la valida la aplicación (packages/core/src/domain/documento.ts). La base sólo valida el formato y que
-- el documento venga en mayúsculas, sin espacios.

alter table public.profiles drop constraint profiles_dni_check;
alter table public.profiles add constraint profiles_dni_check
  check (dni is null or dni ~ '^([0-9]{7,8}|[0-9]{8}[A-Z]|[XYZ][0-9]{7}[A-Z])$');

create or replace function public.servidor_alta_perfil(p_user_id uuid, p_nombre text, p_apellido text, p_dni text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_dni is null or p_dni !~ '^([0-9]{7,8}|[0-9]{8}[A-Z]|[XYZ][0-9]{7}[A-Z])$' then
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

create or replace function public.servidor_buscar_cuenta_dni(p_dni text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select p.id from public.profiles p where p.dni = upper(btrim(p_dni));
$$;

