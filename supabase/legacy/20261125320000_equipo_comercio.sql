-- Equipo del comercio: encargado y staff, invitaciones con rol, cambio de rol y baja. Finanzas y Horarios pasan a ser del encargado.

alter table public.invitaciones add column if not exists rol text not null default 'staff' check (rol in ('encargado', 'staff'));
alter table public.invitaciones add column if not exists creada_por uuid;

create or replace function privado.es_encargado(p_local text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.miembros_local m where m.local_id = p_local and m.user_id = (select auth.uid()) and m.rol = 'encargado');
$$;
-- Encargado del local o Atención Tuki.
create or replace function privado.puede_gestionar_local(p_local text) returns boolean
language sql stable security definer set search_path = '' as $$
  select privado.es_encargado(p_local) or privado.es_operador();
$$;
revoke all on function privado.es_encargado(text), privado.puede_gestionar_local(text) from public, anon, authenticated;

-- Al canjear, el rol sale de la invitación. Si la persona ya era del equipo y la invitan como encargado, sube de rol.
do $$ declare d text;
begin
  d := pg_get_functiondef('public.canjear_invitacion(text)'::regprocedure);
  if position($q$values (v_uid, v_inv.local_id, 'staff') on conflict do nothing;$q$ in d) = 0 then raise exception 'ancla de canjear_invitacion no encontrada'; end if;
  d := replace(d, $q$values (v_uid, v_inv.local_id, 'staff') on conflict do nothing;$q$,
    $q$values (v_uid, v_inv.local_id, v_inv.rol) on conflict (user_id, local_id) do update set rol = case when excluded.rol = 'encargado' then 'encargado' else public.miembros_local.rol end;$q$);
  execute d;
end $$;

-- mis_roles devuelve el rol en cada local.
do $$ declare d text;
begin
  d := pg_get_functiondef('public.mis_roles()'::regprocedure);
  if position($q$jsonb_build_object('id', l.id, 'nombre', l.nombre)$q$ in d) = 0 then raise exception 'ancla de mis_roles no encontrada'; end if;
  d := replace(d, $q$jsonb_build_object('id', l.id, 'nombre', l.nombre)$q$, $q$jsonb_build_object('id', l.id, 'nombre', l.nombre, 'rol', m.rol)$q$);
  execute d;
end $$;

-- Horarios y Finanzas: solo encargado (o Atención).
do $$ declare d text; f text;
begin
  foreach f in array array['public.comercio_guardar_horario(text,jsonb)', 'public.comercio_finanzas(text,date,date)'] loop
    d := pg_get_functiondef(f::regprocedure);
    if position($q$if not privado.puede_ver_local(p_local) then raise exception 'No tenés acceso a este local' using errcode = '42501'; end if;$q$ in d) = 0 then raise exception 'ancla no encontrada en %', f; end if;
    d := replace(d, $q$if not privado.puede_ver_local(p_local) then raise exception 'No tenés acceso a este local' using errcode = '42501'; end if;$q$,
      $q$if not privado.puede_gestionar_local(p_local) then raise exception 'Solo el encargado del local puede hacer esto' using errcode = '42501'; end if;$q$);
    execute d;
  end loop;
end $$;

-- Código de acceso nuevo: se muestra una sola vez y se guarda solo su hash. Alfabeto sin letras ambiguas.
create or replace function privado.generar_invitacion(p_local text, p_rol text, p_dias integer) returns text
language plpgsql security definer set search_path = '' as $$
declare v_alf constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; v_raw text; v_code text; v_hash text; i int; v_ok boolean := false;
begin
  while not v_ok loop
    v_raw := '';
    for i in 1..8 loop v_raw := v_raw || substr(v_alf, 1 + (get_byte(extensions.gen_random_bytes(1), 0) % length(v_alf)), 1); end loop;
    v_hash := encode(extensions.digest(v_raw, 'sha256'), 'hex');
    v_ok := not exists (select 1 from public.invitaciones where codigo_hash = v_hash);
  end loop;
  insert into public.invitaciones (codigo_hash, tipo, local_id, usos_restantes, expira_en, rol, creada_por)
  values (v_hash, 'local', p_local, 1, now() + make_interval(days => p_dias), p_rol, (select auth.uid()));
  v_code := substr(v_raw, 1, 4) || '-' || substr(v_raw, 5, 4);
  return v_code;
end $$;
revoke all on function privado.generar_invitacion(text, text, integer) from public, anon, authenticated;

create or replace function privado.equipo_local(p_local text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'miembros', coalesce((select jsonb_agg(jsonb_build_object('usuario', m.user_id, 'rol', m.rol, 'desde', m.creado_en, 'email', u.email, 'es_yo', m.user_id = (select auth.uid())) order by (m.rol = 'encargado') desc, m.creado_en)
      from public.miembros_local m join auth.users u on u.id = m.user_id where m.local_id = p_local), '[]'::jsonb),
    'invitaciones', coalesce((select jsonb_agg(jsonb_build_object('ref', left(i.codigo_hash, 10), 'rol', i.rol, 'vence', i.expira_en) order by i.creada_en desc)
      from public.invitaciones i where i.local_id = p_local and i.tipo = 'local' and i.usos_restantes > 0 and i.expira_en > now()), '[]'::jsonb));
$$;
revoke all on function privado.equipo_local(text) from public, anon, authenticated;

create or replace function privado.revocar_invitacion(p_local text, p_ref text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_n int;
begin
  if coalesce(p_ref, '') !~ '^[0-9a-f]{10}$' then raise exception 'Invitación inválida' using errcode = '22023'; end if;
  update public.invitaciones set usos_restantes = 0 where local_id = p_local and tipo = 'local' and usos_restantes > 0 and codigo_hash like p_ref || '%';
  get diagnostics v_n = row_count;
  if v_n = 0 then raise exception 'No encontramos esa invitación' using errcode = 'P0002'; end if;
  insert into ops.audit_logs (user_id, action, entity_type, entity_id, new_values) values ((select auth.uid()), 'team_revoke_invite', 'public.locales', p_local, jsonb_build_object('ref', p_ref));
end $$;
revoke all on function privado.revocar_invitacion(text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------- Encargado
create or replace function public.comercio_equipo(p_local text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.puede_gestionar_local(p_local) then raise exception 'Solo el encargado del local puede hacer esto' using errcode = '42501'; end if;
  return privado.equipo_local(p_local);
end $$;

create or replace function public.comercio_invitar(p_local text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_code text;
begin
  if not privado.puede_gestionar_local(p_local) then raise exception 'Solo el encargado del local puede hacer esto' using errcode = '42501'; end if;
  if (select count(*) from public.miembros_local where local_id = p_local) >= 10 then raise exception 'El equipo puede tener hasta 10 personas' using errcode = 'P0001'; end if;
  if (select count(*) from public.invitaciones where local_id = p_local and tipo = 'local' and usos_restantes > 0 and expira_en > now()) >= 5 then raise exception 'Ya hay 5 invitaciones sin usar. Anulá alguna para crear otra' using errcode = 'P0001'; end if;
  v_code := privado.generar_invitacion(p_local, 'staff', 7);
  insert into ops.audit_logs (user_id, action, entity_type, entity_id, new_values) values ((select auth.uid()), 'team_invite', 'public.locales', p_local, jsonb_build_object('rol', 'staff', 'dias', 7));
  return v_code;
end $$;

create or replace function public.comercio_revocar_invitacion(p_local text, p_ref text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.puede_gestionar_local(p_local) then raise exception 'Solo el encargado del local puede hacer esto' using errcode = '42501'; end if;
  perform privado.revocar_invitacion(p_local, p_ref);
end $$;

create or replace function public.comercio_cambiar_rol(p_local text, p_usuario uuid, p_rol text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_ant text;
begin
  if not privado.puede_gestionar_local(p_local) then raise exception 'Solo el encargado del local puede hacer esto' using errcode = '42501'; end if;
  if p_rol not in ('encargado', 'staff') then raise exception 'Rol inválido' using errcode = '22023'; end if;
  select rol into v_ant from public.miembros_local where local_id = p_local and user_id = p_usuario for update;
  if not found then raise exception 'Esa persona no está en el equipo' using errcode = 'P0002'; end if;
  if v_ant = p_rol then return; end if;
  if v_ant = 'encargado' and (select count(*) from public.miembros_local where local_id = p_local and rol = 'encargado') <= 1 then raise exception 'Tiene que quedar al menos un encargado' using errcode = 'P0001'; end if;
  update public.miembros_local set rol = p_rol where local_id = p_local and user_id = p_usuario;
  insert into ops.audit_logs (user_id, action, entity_type, entity_id, old_values, new_values) values ((select auth.uid()), 'team_role', 'public.locales', p_local, jsonb_build_object('usuario', p_usuario, 'rol', v_ant), jsonb_build_object('usuario', p_usuario, 'rol', p_rol));
end $$;

-- Quitar a alguien del equipo, o salirse uno mismo (cualquier miembro puede irse; el último encargado no).
create or replace function public.comercio_quitar_miembro(p_local text, p_usuario uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_rol text; v_uid uuid := (select auth.uid());
begin
  if p_usuario is distinct from v_uid and not privado.puede_gestionar_local(p_local) then raise exception 'Solo el encargado del local puede hacer esto' using errcode = '42501'; end if;
  select rol into v_rol from public.miembros_local where local_id = p_local and user_id = p_usuario for update;
  if not found then raise exception 'Esa persona no está en el equipo' using errcode = 'P0002'; end if;
  if v_rol = 'encargado' and (select count(*) from public.miembros_local where local_id = p_local and rol = 'encargado') <= 1 then raise exception 'Tiene que quedar al menos un encargado. Primero nombrá a otra persona' using errcode = 'P0001'; end if;
  delete from public.miembros_local where local_id = p_local and user_id = p_usuario;
  insert into ops.audit_logs (user_id, action, entity_type, entity_id, old_values) values (v_uid, 'team_remove', 'public.locales', p_local, jsonb_build_object('usuario', p_usuario, 'rol', v_rol, 'se_fue_solo', p_usuario = v_uid));
end $$;

-- ---------------------------------------------------------------- Atención Tuki (panel)
create or replace function public.ops_equipo_local(p_local text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.puede_admin('merchants.view') then raise exception 'Sin permiso' using errcode = '42501'; end if;
  return privado.equipo_local(p_local);
end $$;

create or replace function public.ops_crear_invitacion_local(p_local text, p_rol text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_code text;
begin
  if not privado.puede_admin('merchants.approve') then raise exception 'Sin permiso para dar acceso a un comercio' using errcode = '42501'; end if;
  if p_rol not in ('encargado', 'staff') then raise exception 'Rol inválido' using errcode = '22023'; end if;
  if not exists (select 1 from public.locales where id = p_local) then raise exception 'Ese comercio no existe' using errcode = 'P0002'; end if;
  if (select count(*) from public.invitaciones where local_id = p_local and tipo = 'local' and usos_restantes > 0 and expira_en > now()) >= 5 then raise exception 'Ya hay 5 invitaciones sin usar. Anulá alguna para crear otra' using errcode = 'P0001'; end if;
  v_code := privado.generar_invitacion(p_local, p_rol, 14);
  insert into public.auditoria_admin (autor_id, autor_rol, accion, detalle) values ((select auth.uid()), 'operador', 'invitacion_local', jsonb_build_object('local', p_local, 'rol', p_rol));
  insert into ops.audit_logs (user_id, action, entity_type, entity_id, new_values) values ((select auth.uid()), 'team_invite', 'public.locales', p_local, jsonb_build_object('rol', p_rol, 'dias', 14, 'por', 'atencion'));
  return v_code;
end $$;

create or replace function public.ops_revocar_invitacion_local(p_local text, p_ref text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.puede_admin('merchants.approve') then raise exception 'Sin permiso' using errcode = '42501'; end if;
  perform privado.revocar_invitacion(p_local, p_ref);
end $$;

revoke all on function public.comercio_equipo(text), public.comercio_invitar(text), public.comercio_revocar_invitacion(text, text), public.comercio_cambiar_rol(text, uuid, text), public.comercio_quitar_miembro(text, uuid),
  public.ops_equipo_local(text), public.ops_crear_invitacion_local(text, text), public.ops_revocar_invitacion_local(text, text) from public, anon;
grant execute on function public.comercio_equipo(text), public.comercio_invitar(text), public.comercio_revocar_invitacion(text, text), public.comercio_cambiar_rol(text, uuid, text), public.comercio_quitar_miembro(text, uuid),
  public.ops_equipo_local(text), public.ops_crear_invitacion_local(text, text), public.ops_revocar_invitacion_local(text, text) to authenticated;
