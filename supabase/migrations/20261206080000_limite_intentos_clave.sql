-- Límite de intentos de clave por cuenta (6 fallos → bloqueo de 20 minutos).
-- Se aplica como Password Verification Hook de Supabase Auth: el conteo ocurre en el servidor de Auth,
-- antes de emitir sesión, así que no es saltable llamando directo a /auth/v1/token.
-- Requiere habilitar el hook en el panel: Authentication → Hooks → Password verification → función public.hook_verificar_clave.

create schema if not exists privado;

create table privado.intentos_clave (
  user_id uuid primary key references auth.users(id) on delete cascade,
  fallos int not null default 0 check (fallos >= 0),
  bloqueado_hasta timestamptz,
  actualizado_at timestamptz not null default now()
);

alter table privado.intentos_clave enable row level security;
revoke all on privado.intentos_clave from public, anon, authenticated;
grant select, insert, update, delete on privado.intentos_clave to supabase_auth_admin;

create or replace function public.hook_verificar_clave(event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (event->>'user_id')::uuid;
  valido boolean := coalesce((event->>'valid')::boolean, false);
  reg privado.intentos_clave%rowtype;
  nuevos int;
  ahora timestamptz := now();
  mensaje_bloqueo constant text := 'Demasiados intentos con esta clave. Esperá 20 minutos y volvé a intentar.';
begin
  if uid is null then
    -- El hook siempre recibe user_id; si no llega, no se permite continuar.
    return jsonb_build_object('error', jsonb_build_object('http_code', 500, 'message', 'Verificación de clave inválida.'));
  end if;

  insert into privado.intentos_clave (user_id) values (uid) on conflict (user_id) do nothing;

  select * into reg from privado.intentos_clave where user_id = uid for update;

  -- Bloqueo vigente: se rechaza aunque la clave sea correcta.
  if reg.bloqueado_hasta is not null and reg.bloqueado_hasta > ahora then
    return jsonb_build_object('decision', 'reject', 'message', mensaje_bloqueo, 'should_logout_user', false);
  end if;

  if valido then
    update privado.intentos_clave
      set fallos = 0, bloqueado_hasta = null, actualizado_at = ahora
      where user_id = uid;
    return jsonb_build_object('decision', 'continue');
  end if;

  -- Fallo. Si el bloqueo anterior ya venció, el conteo empieza de nuevo.
  nuevos := case when reg.bloqueado_hasta is not null then 1 else reg.fallos + 1 end;

  if nuevos >= 6 then
    update privado.intentos_clave
      set fallos = 0, bloqueado_hasta = ahora + interval '20 minutes', actualizado_at = ahora
      where user_id = uid;
    return jsonb_build_object('decision', 'reject', 'message', mensaje_bloqueo, 'should_logout_user', false);
  end if;

  update privado.intentos_clave
    set fallos = nuevos, bloqueado_hasta = null, actualizado_at = ahora
    where user_id = uid;
  return jsonb_build_object('decision', 'continue');
end;
$$;

revoke all on function public.hook_verificar_clave(jsonb) from public, anon, authenticated;
grant execute on function public.hook_verificar_clave(jsonb) to supabase_auth_admin;
