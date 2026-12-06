-- Clave de 6 dígitos para ingresar con DNI, sin Password Verification Hook (requiere plan pago).
-- La clave de la persona nunca es la contraseña de Auth: Auth recibe una contraseña aleatoria
-- que sólo conoce el servidor, la cambia en cada ingreso correcto y la descarta.
-- Estas dos funciones sólo las puede llamar service_role (rutas del servidor de Tuki).
-- El conteo de fallos y el bloqueo de 20 minutos viven acá, bajo FOR UPDATE, no en el cliente.

create extension if not exists pgcrypto with schema extensions;
create schema if not exists privado;

create table privado.clave_dni (
  user_id uuid primary key references auth.users(id) on delete cascade,
  clave_hash text not null,
  fallos int not null default 0 check (fallos >= 0),
  bloqueado_hasta timestamptz,
  actualizado_at timestamptz not null default now()
);

alter table privado.clave_dni enable row level security;
revoke all on privado.clave_dni from public, anon, authenticated;

create or replace function public.servidor_definir_clave(p_user_id uuid, p_clave text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_clave is null or p_clave !~ '^[0-9]{6}$' then
    raise exception 'clave_invalida' using errcode = 'P0001';
  end if;

  insert into privado.clave_dni (user_id, clave_hash)
    values (p_user_id, extensions.crypt(p_clave, extensions.gen_salt('bf', 10)))
    on conflict (user_id) do update
      set clave_hash = excluded.clave_hash, fallos = 0, bloqueado_hasta = null, actualizado_at = now();
end;
$$;

create or replace function public.servidor_verificar_clave(p_user_id uuid, p_clave text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  reg privado.clave_dni%rowtype;
  ahora timestamptz := now();
  nuevos int;
begin
  select * into reg from privado.clave_dni where user_id = p_user_id for update;
  if not found then
    return jsonb_build_object('estado', 'incorrecta', 'intentos_restantes', 0);
  end if;

  if reg.bloqueado_hasta is not null and reg.bloqueado_hasta > ahora then
    return jsonb_build_object('estado', 'bloqueada',
      'minutos_restantes', ceil(extract(epoch from (reg.bloqueado_hasta - ahora)) / 60)::int);
  end if;

  if p_clave is not null and p_clave ~ '^[0-9]{6}$'
     and extensions.crypt(p_clave, reg.clave_hash) = reg.clave_hash then
    update privado.clave_dni set fallos = 0, bloqueado_hasta = null, actualizado_at = ahora
      where user_id = p_user_id;
    return jsonb_build_object('estado', 'ok');
  end if;

  -- Fallo. Si el bloqueo anterior ya venció, el conteo empieza de nuevo.
  nuevos := case when reg.bloqueado_hasta is not null then 1 else reg.fallos + 1 end;

  if nuevos >= 6 then
    update privado.clave_dni
      set fallos = 0, bloqueado_hasta = ahora + interval '20 minutes', actualizado_at = ahora
      where user_id = p_user_id;
    return jsonb_build_object('estado', 'bloqueada', 'minutos_restantes', 20);
  end if;

  update privado.clave_dni set fallos = nuevos, bloqueado_hasta = null, actualizado_at = ahora
    where user_id = p_user_id;
  return jsonb_build_object('estado', 'incorrecta', 'intentos_restantes', 6 - nuevos);
end;
$$;

revoke all on function public.servidor_definir_clave(uuid, text) from public, anon, authenticated;
revoke all on function public.servidor_verificar_clave(uuid, text) from public, anon, authenticated;
grant execute on function public.servidor_definir_clave(uuid, text) to service_role;
grant execute on function public.servidor_verificar_clave(uuid, text) to service_role;
