-- Equipo del local y permisos por rol.
-- Titular (owner): ficha y fotos, canchas, tarifas, horarios, catálogo de extras, cobros, publicación y equipo.
-- Encargado (staff): agenda, señas, bloqueos, caja, turnos fijos y extras de reserva. Torneos no cambian en esta migración.

create or replace function privado.puede_gestionar_local(p_venue_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select privado.es_titular(p_venue_id) or privado.es_super_admin();
$$;
revoke all on function privado.puede_gestionar_local(uuid) from public, anon, authenticated;

-- Reemplaza privado.puede_administrar por privado.puede_gestionar_local en las funciones de titular.
do $$
declare
  fn text;
  def text;
  nueva text;
  nombres text[] := array[
    'guardar_ficha_local', 'registrar_foto_local', 'quitar_foto_local', 'ordenar_fotos_local', 'registrar_logo_local',
    'guardar_recurso', 'guardar_tarifa', 'reemplazar_horarios', 'guardar_horarios_local',
    'guardar_extra', 'actualizar_local', 'cambiar_estado_local'
  ];
  oid_fn oid;
begin
  foreach fn in array nombres loop
    for oid_fn in
      select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'public' and p.proname = fn and p.prosrc ~ 'puede_administrar'
    loop
      def := pg_get_functiondef(oid_fn);
      nueva := replace(def, 'privado.puede_administrar(', 'privado.puede_gestionar_local(');
      if nueva = def then
        raise exception 'sin_cambios en %', fn;
      end if;
      execute nueva;
    end loop;
  end loop;
end;
$$;

-- Lista del equipo con nombre y DNI/NIE. Sólo titular.
create or replace function public.listar_equipo_local(p_venue_id uuid)
returns table (user_id uuid, rol text, nombre text, apellido text, dni text, creado_en timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not privado.puede_gestionar_local(p_venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  return query
    select m.user_id, m.rol, p.nombre, p.apellido, p.dni, m.creado_en
      from public.venue_members m
      join public.profiles p on p.id = m.user_id
     where m.venue_id = p_venue_id
     order by (m.rol = 'owner') desc, m.creado_en;
end;
$$;

-- Invita a alguien que ya tiene cuenta, por DNI o NIE. Sin cuenta: error claro.
create or replace function public.agregar_miembro_local(p_venue_id uuid, p_dni text, p_rol text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_dni text := upper(btrim(coalesce(p_dni, '')));
begin
  if not privado.puede_gestionar_local(p_venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  if p_rol not in ('owner', 'staff') then
    raise exception 'rol_invalido' using errcode = 'P0001';
  end if;
  select p.id into v_user from public.profiles p where p.dni = v_dni;
  if v_user is null then
    raise exception 'persona_sin_cuenta' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.venue_members m where m.venue_id = p_venue_id and m.user_id = v_user) then
    raise exception 'ya_es_miembro' using errcode = 'P0001';
  end if;

  insert into public.venue_members (venue_id, user_id, rol) values (p_venue_id, v_user, p_rol);
  insert into public.audit_log (actor, venue_id, accion, tabla, registro_id, detalle)
    values ((select auth.uid()), p_venue_id, 'agregar_miembro', 'venue_members', v_user::text, jsonb_build_object('rol', p_rol));
end;
$$;

-- Cambia el rol. No se puede dejar el local sin titular.
create or replace function public.cambiar_rol_miembro(p_venue_id uuid, p_user_id uuid, p_rol text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actual text;
begin
  if not privado.puede_gestionar_local(p_venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  if p_rol not in ('owner', 'staff') then
    raise exception 'rol_invalido' using errcode = 'P0001';
  end if;
  select m.rol into v_actual from public.venue_members m where m.venue_id = p_venue_id and m.user_id = p_user_id for update;
  if v_actual is null then
    raise exception 'no_es_miembro' using errcode = 'P0001';
  end if;
  if v_actual = 'owner' and p_rol = 'staff' and (select count(*) from public.venue_members m where m.venue_id = p_venue_id and m.rol = 'owner') = 1 then
    raise exception 'ultimo_titular' using errcode = 'P0001';
  end if;

  update public.venue_members set rol = p_rol where venue_id = p_venue_id and user_id = p_user_id;
  insert into public.audit_log (actor, venue_id, accion, tabla, registro_id, detalle)
    values ((select auth.uid()), p_venue_id, 'cambiar_rol_miembro', 'venue_members', p_user_id::text,
            jsonb_build_object('de', v_actual, 'a', p_rol));
end;
$$;

-- Quita el acceso. No se puede quitar al último titular.
create or replace function public.quitar_miembro_local(p_venue_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actual text;
begin
  if not privado.puede_gestionar_local(p_venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  select m.rol into v_actual from public.venue_members m where m.venue_id = p_venue_id and m.user_id = p_user_id for update;
  if v_actual is null then
    raise exception 'no_es_miembro' using errcode = 'P0001';
  end if;
  if v_actual = 'owner' and (select count(*) from public.venue_members m where m.venue_id = p_venue_id and m.rol = 'owner') = 1 then
    raise exception 'ultimo_titular' using errcode = 'P0001';
  end if;

  delete from public.venue_members where venue_id = p_venue_id and user_id = p_user_id;
  insert into public.audit_log (actor, venue_id, accion, tabla, registro_id, detalle)
    values ((select auth.uid()), p_venue_id, 'quitar_miembro', 'venue_members', p_user_id::text, jsonb_build_object('rol', v_actual));
end;
$$;

revoke all on function public.listar_equipo_local(uuid) from public, anon;
grant execute on function public.listar_equipo_local(uuid) to authenticated;
revoke all on function public.agregar_miembro_local(uuid, text, text) from public, anon;
grant execute on function public.agregar_miembro_local(uuid, text, text) to authenticated;
revoke all on function public.cambiar_rol_miembro(uuid, uuid, text) from public, anon;
grant execute on function public.cambiar_rol_miembro(uuid, uuid, text) to authenticated;
revoke all on function public.quitar_miembro_local(uuid, uuid) from public, anon;
grant execute on function public.quitar_miembro_local(uuid, uuid) to authenticated;
