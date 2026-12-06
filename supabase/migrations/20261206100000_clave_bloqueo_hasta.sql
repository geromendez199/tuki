-- El bloqueo devuelve también la hora de desbloqueo (bloqueado_hasta), para el contador de la pantalla.
-- Sólo cambia lo que devuelve servidor_verificar_clave; la lógica de conteo queda igual.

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
  hasta timestamptz;
begin
  select * into reg from privado.clave_dni where user_id = p_user_id for update;
  if not found then
    return jsonb_build_object('estado', 'incorrecta', 'intentos_restantes', 0);
  end if;

  if reg.bloqueado_hasta is not null and reg.bloqueado_hasta > ahora then
    return jsonb_build_object('estado', 'bloqueada',
      'minutos_restantes', ceil(extract(epoch from (reg.bloqueado_hasta - ahora)) / 60)::int,
      'bloqueado_hasta', reg.bloqueado_hasta);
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
    hasta := ahora + interval '20 minutes';
    update privado.clave_dni
      set fallos = 0, bloqueado_hasta = hasta, actualizado_at = ahora
      where user_id = p_user_id;
    return jsonb_build_object('estado', 'bloqueada', 'minutos_restantes', 20, 'bloqueado_hasta', hasta);
  end if;

  update privado.clave_dni set fallos = nuevos, bloqueado_hasta = null, actualizado_at = ahora
    where user_id = p_user_id;
  return jsonb_build_object('estado', 'incorrecta', 'intentos_restantes', 6 - nuevos);
end;
$$;
