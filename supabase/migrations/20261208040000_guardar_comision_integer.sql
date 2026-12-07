-- guardar_comision recibía smallint. PostgREST envía los números como integer y no hay cast implícito
-- a smallint al resolver la función: el panel de administración no podía llamarla.
-- Se reemplaza por una firma con integer, con validación de rango; el insert castea a smallint.
drop function if exists public.guardar_comision(text, smallint);

create or replace function public.guardar_comision(p_plan_codigo text, p_porcentaje integer)
returns public.commission_rules
language plpgsql security definer set search_path = '' as $$
declare
  p public.plans;
  r public.commission_rules;
begin
  if not privado.es_super_admin() then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  if p_porcentaje is null or p_porcentaje < 0 or p_porcentaje > 100 then
    raise exception 'porcentaje_invalido' using errcode = 'P0001';
  end if;
  select * into p from public.plans where codigo = lower(btrim(p_plan_codigo));
  if not found then
    raise exception 'plan_no_disponible' using errcode = 'P0001';
  end if;
  insert into public.commission_rules (plan_id, porcentaje, creado_por)
  values (p.id, p_porcentaje::smallint, (select auth.uid()))
  returning * into r;
  return r;
end;
$$;

revoke all on function public.guardar_comision(text, integer) from public, anon;
grant execute on function public.guardar_comision(text, integer) to authenticated;
