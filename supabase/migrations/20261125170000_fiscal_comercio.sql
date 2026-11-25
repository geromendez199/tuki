-- Datos fiscales y comisión por comercio. La comisión se aplica a los pedidos que se entreguen desde que se guarda:
-- los asientos ya generados no cambian (el libro mayor es inmutable).
create or replace function public.ops_obtener_fiscal(p_local text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare k ops.merchant_kyb;
begin
  if not privado.puede_admin('merchants.view') then raise exception 'Sin permiso' using errcode = '42501'; end if;
  select * into k from ops.merchant_kyb where local_id = p_local;
  if not found then return null; end if;
  return jsonb_build_object('razon_social', k.legal_name, 'cuit', k.cuit, 'comision', k.commission_pct, 'estado', k.status, 'creado', k.created_at);
end $$;

create or replace function public.ops_guardar_fiscal(p_local text, p_razon_social text, p_cuit text, p_comision numeric) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_rs text := trim(coalesce(p_razon_social, '')); v_cuit text := regexp_replace(coalesce(p_cuit, ''), '[^0-9]', '', 'g'); v_pct numeric(5,2) := round(p_comision, 2); k ops.merchant_kyb;
begin
  if not privado.puede_admin('merchants.edit_commission') then raise exception 'Sin permiso para editar datos fiscales' using errcode = '42501'; end if;
  if not exists (select 1 from public.locales where id = p_local) then raise exception 'Ese comercio no existe' using errcode = 'P0002'; end if;
  if char_length(v_rs) not between 2 and 120 then raise exception 'Escribí la razón social (entre 2 y 120 caracteres)' using errcode = '22023'; end if;
  if not ops.valid_cuit(v_cuit) then raise exception 'El CUIT no es válido: revisá los 11 dígitos' using errcode = '22023'; end if;
  if v_pct is null or v_pct < 0 or v_pct > 100 then raise exception 'La comisión debe estar entre 0 y 100' using errcode = '22023'; end if;
  insert into ops.merchant_kyb (local_id, legal_name, cuit, commission_pct) values (p_local, v_rs, v_cuit, v_pct)
  on conflict (local_id) do update set legal_name = excluded.legal_name, cuit = excluded.cuit, commission_pct = excluded.commission_pct
  returning * into k;
  insert into public.auditoria_admin (autor_id, autor_rol, accion, detalle)
  values ((select auth.uid()), 'operador', 'guardar_fiscal', jsonb_build_object('local', p_local, 'cuit', v_cuit, 'comision', v_pct));
  return jsonb_build_object('razon_social', k.legal_name, 'cuit', k.cuit, 'comision', k.commission_pct, 'estado', k.status, 'creado', k.created_at);
end $$;

revoke all on function public.ops_obtener_fiscal(text), public.ops_guardar_fiscal(text, text, text, numeric) from public, anon;
grant execute on function public.ops_obtener_fiscal(text), public.ops_guardar_fiscal(text, text, text, numeric) to authenticated;
