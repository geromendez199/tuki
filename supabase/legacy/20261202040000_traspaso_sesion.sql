-- Crear cuenta sin email de confirmación: la cuenta nueva se crea con signUp (queda lista al instante) y lo que la
-- persona hizo sin cuenta pasa a la cuenta nueva. El traspaso usa un token de un solo uso que solo puede pedir la
-- sesión anónima dueña de los datos, vence en 15 minutos y se consume al usarlo.
create table if not exists ops.traspasos_sesion (
  token text primary key,
  desde uuid not null references auth.users(id) on delete cascade,
  vence timestamptz not null,
  creado_en timestamptz not null default now()
);
alter table ops.traspasos_sesion enable row level security;
revoke all on ops.traspasos_sesion from public, anon, authenticated;

-- Paso 1 (sesión sin cuenta): pide el token.
create or replace function public.preparar_traspaso() returns text
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_token text;
begin
  if v_uid is null or not exists (select 1 from auth.users u where u.id = v_uid and u.is_anonymous) then
    raise exception 'Solo una sesión sin cuenta puede pasar sus datos' using errcode = '42501';
  end if;
  delete from ops.traspasos_sesion where desde = v_uid or vence < now();
  v_token := encode(extensions.gen_random_bytes(24), 'hex');
  insert into ops.traspasos_sesion (token, desde, vence) values (v_token, v_uid, now() + interval '15 minutes');
  return v_token;
end $$;

-- Paso 2 (cuenta nueva): mueve pedidos, reclamos, turnos, direcciones, favoritos, notificaciones, cupones y roles
-- de comercio/repartidor. Los roles de Atención (operadores, staff) no se pasan solos.
create or replace function public.completar_traspaso(p_token text) returns integer
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_desde uuid; v_n integer := 0; v_k integer;
begin
  if v_uid is null or exists (select 1 from auth.users u where u.id = v_uid and u.is_anonymous) then
    raise exception 'Primero creá tu cuenta' using errcode = '42501';
  end if;
  delete from ops.traspasos_sesion where token = p_token and vence > now() returning desde into v_desde;
  if v_desde is null then raise exception 'El traspaso venció. Tus datos nuevos quedan en tu cuenta.' using errcode = 'P0001'; end if;
  if v_desde = v_uid or not exists (select 1 from auth.users u where u.id = v_desde and u.is_anonymous) then
    raise exception 'Traspaso inválido' using errcode = '42501';
  end if;

  update public.pedidos set cliente_id = v_uid where cliente_id = v_desde; get diagnostics v_k = row_count; v_n := v_n + v_k;
  update public.casos set cliente_id = v_uid where cliente_id = v_desde; get diagnostics v_k = row_count; v_n := v_n + v_k;
  update public.turnos set cliente_id = v_uid where cliente_id = v_desde; get diagnostics v_k = row_count; v_n := v_n + v_k;
  update public.direcciones set user_id = v_uid where user_id = v_desde; get diagnostics v_k = row_count; v_n := v_n + v_k;
  update public.notificaciones set user_id = v_uid where user_id = v_desde; get diagnostics v_k = row_count; v_n := v_n + v_k;
  update public.solicitudes_alta set solicitante_id = v_uid where solicitante_id = v_desde; get diagnostics v_k = row_count; v_n := v_n + v_k;
  update public.favoritos f set usuario_id = v_uid where f.usuario_id = v_desde
    and not exists (select 1 from public.favoritos g where g.usuario_id = v_uid and g.local_id = f.local_id);
  get diagnostics v_k = row_count; v_n := v_n + v_k;
  update ops.promotion_redemptions set user_id = v_uid where user_id = v_desde; get diagnostics v_k = row_count; v_n := v_n + v_k;
  update ops.promotions set assigned_user = v_uid where assigned_user = v_desde; get diagnostics v_k = row_count; v_n := v_n + v_k;
  update public.miembros_local m set user_id = v_uid where m.user_id = v_desde
    and not exists (select 1 from public.miembros_local x where x.user_id = v_uid and x.local_id = m.local_id);
  get diagnostics v_k = row_count; v_n := v_n + v_k;
  update public.repartidores set usuario_id = v_uid where usuario_id = v_desde
    and not exists (select 1 from public.repartidores r where r.usuario_id = v_uid);
  get diagnostics v_k = row_count; v_n := v_n + v_k;

  insert into ops.audit_logs (user_id, action, entity_type, entity_id, old_values, new_values)
  values (v_uid, 'session_transfer', 'auth.users', v_uid::text, jsonb_build_object('desde', v_desde), jsonb_build_object('filas', v_n));
  return v_n;
end $$;

revoke all on function public.preparar_traspaso(), public.completar_traspaso(text) from public, anon;
grant execute on function public.preparar_traspaso(), public.completar_traspaso(text) to authenticated;
