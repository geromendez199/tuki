-- Permisos del usuario actual en el backoffice. Solo lectura; el servidor sigue validando cada acción.
-- Un operador histórico (public.operadores) sin fila en ops.staff se trata como super_admin: ya tenía acceso total.
create or replace function public.admin_mis_permisos()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  s ops.staff;
  v_permisos text[];
begin
  if v_uid is null then return null; end if;
  select * into s from ops.staff where user_id = v_uid and is_active;
  if not found then
    if privado.es_operador() then
      return jsonb_build_object('rol', 'super_admin', 'todos', true, 'permisos', '[]'::jsonb);
    end if;
    return null;
  end if;
  if s.role = 'super_admin' then
    return jsonb_build_object('rol', s.role, 'nombre', s.full_name, 'todos', true, 'permisos', '[]'::jsonb);
  end if;
  select coalesce(array_agg(permission order by permission), '{}') into v_permisos from ops.role_permissions where role = s.role;
  return jsonb_build_object('rol', s.role, 'nombre', s.full_name, 'todos', false, 'permisos', to_jsonb(v_permisos));
end $$;

revoke all on function public.admin_mis_permisos() from public, anon;
grant execute on function public.admin_mis_permisos() to authenticated;
