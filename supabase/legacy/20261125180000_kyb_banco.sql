-- Verificación (KYB) y datos bancarios de comercios. Un comercio suspendido no recibe pedidos; las liquidaciones
-- solo incluyen comercios aprobados con CBU o alias cargado.

-- CBU argentino: 22 dígitos con dos dígitos verificadores (bloque banco+sucursal y bloque cuenta).
create or replace function ops.valid_cbu(p text) returns boolean language plpgsql immutable as $$
declare d int[]; s1 int := 0; s2 int := 0; w1 int[] := array[7,1,3,9,7,1,3]; w2 int[] := array[3,9,7,1,3,9,7,1,3,9,7,1,3];
begin
  if p is null or p !~ '^[0-9]{22}$' then return false; end if;
  d := regexp_split_to_array(p, '')::int[];
  for i in 1..7 loop s1 := s1 + d[i] * w1[i]; end loop;
  if (10 - s1 % 10) % 10 <> d[8] then return false; end if;
  for i in 1..13 loop s2 := s2 + d[8 + i] * w2[i]; end loop;
  return (10 - s2 % 10) % 10 = d[22];
end $$;

create or replace function public.ops_obtener_fiscal(p_local text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare k ops.merchant_kyb; b ops.merchant_bank_accounts; v_ver boolean;
begin
  if not privado.puede_admin('merchants.view') then raise exception 'Sin permiso' using errcode = '42501'; end if;
  select * into k from ops.merchant_kyb where local_id = p_local;
  select * into b from ops.merchant_bank_accounts where local_id = p_local;
  if k.local_id is null and b.local_id is null then return null; end if;
  v_ver := privado.puede_admin('merchants.edit_bank');
  return jsonb_build_object(
    'razon_social', k.legal_name, 'cuit', k.cuit, 'comision', k.commission_pct, 'estado', coalesce(k.status::text, 'pending_review'), 'creado', k.created_at,
    'motivo', coalesce(k.rejection_reason, k.suspended_reason),
    'banco_cargado', b.local_id is not null,
    'banco', case when v_ver and b.local_id is not null then jsonb_build_object('titular', b.holder_name, 'cbu', b.cbu, 'alias', b.alias) end);
end $$;

create or replace function public.ops_guardar_banco(p_local text, p_titular text, p_cbu text, p_alias text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_t text := trim(coalesce(p_titular, '')); v_cbu text := nullif(regexp_replace(coalesce(p_cbu, ''), '[^0-9]', '', 'g'), ''); v_alias text := nullif(trim(coalesce(p_alias, '')), '');
begin
  if not privado.puede_admin('merchants.edit_bank') then raise exception 'Sin permiso para editar datos bancarios' using errcode = '42501'; end if;
  if not exists (select 1 from public.locales where id = p_local) then raise exception 'Ese comercio no existe' using errcode = 'P0002'; end if;
  if char_length(v_t) not between 2 and 120 then raise exception 'Escribí el titular de la cuenta' using errcode = '22023'; end if;
  if v_cbu is null and v_alias is null then raise exception 'Cargá el CBU o el alias' using errcode = '22023'; end if;
  if v_cbu is not null and not ops.valid_cbu(v_cbu) then raise exception 'El CBU no es válido: revisá los 22 dígitos' using errcode = '22023'; end if;
  if v_alias is not null and v_alias !~ '^[A-Za-z0-9.\-]{6,20}$' then raise exception 'El alias debe tener entre 6 y 20 letras, números, puntos o guiones' using errcode = '22023'; end if;
  insert into ops.merchant_bank_accounts (local_id, holder_name, cbu, alias, verified_by, verified_at) values (p_local, v_t, v_cbu, v_alias, null, null)
  on conflict (local_id) do update set holder_name = excluded.holder_name, cbu = excluded.cbu, alias = excluded.alias, verified_by = null, verified_at = null;
  insert into public.auditoria_admin (autor_id, autor_rol, accion, detalle) values ((select auth.uid()), 'operador', 'guardar_banco', jsonb_build_object('local', p_local));
end $$;

-- pendiente → aprobado | rechazado; rechazado → pendiente; aprobado → suspendido; suspendido → aprobado.
create or replace function public.ops_resolver_kyb(p_local text, p_estado text, p_motivo text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare k ops.merchant_kyb; v_motivo text := nullif(trim(coalesce(p_motivo, '')), ''); v_perm text;
begin
  select * into k from ops.merchant_kyb where local_id = p_local for update;
  if not found then raise exception 'Cargá primero la razón social y el CUIT' using errcode = 'P0001'; end if;
  if p_estado not in ('approved', 'rejected', 'suspended', 'pending_review') then raise exception 'Estado inválido' using errcode = '22023'; end if;
  if not ((k.status = 'pending_review' and p_estado in ('approved', 'rejected')) or (k.status = 'rejected' and p_estado = 'pending_review')
       or (k.status = 'approved' and p_estado = 'suspended') or (k.status = 'suspended' and p_estado = 'approved')) then
    raise exception 'No se puede pasar de % a %', k.status, p_estado using errcode = 'P0001';
  end if;
  v_perm := case when p_estado = 'suspended' or k.status = 'suspended' then 'merchants.suspend' else 'merchants.approve' end;
  if not privado.puede_admin(v_perm) then raise exception 'Sin permiso para esta acción' using errcode = '42501'; end if;
  if p_estado in ('rejected', 'suspended') and (v_motivo is null or char_length(v_motivo) < 3) then raise exception 'Escribí el motivo' using errcode = '22023'; end if;
  if p_estado = 'approved' and k.status = 'pending_review' and not exists (select 1 from ops.merchant_bank_accounts where local_id = p_local) then
    raise exception 'Para aprobar, cargá el CBU o el alias del comercio' using errcode = 'P0001';
  end if;
  update ops.merchant_kyb set status = p_estado::ops.kyb_status, reviewed_by = (select auth.uid()), reviewed_at = now(),
    rejection_reason = case when p_estado = 'rejected' then v_motivo end, suspended_reason = case when p_estado = 'suspended' then v_motivo end
  where local_id = p_local returning * into k;
  insert into public.auditoria_admin (autor_id, autor_rol, accion, detalle)
  values ((select auth.uid()), 'operador', 'resolver_kyb', jsonb_build_object('local', p_local, 'estado', p_estado, 'motivo', v_motivo));
  return jsonb_build_object('estado', k.status, 'motivo', coalesce(k.rejection_reason, k.suspended_reason));
end $$;

-- Cola de verificación: comercios con datos fiscales cargados, los pendientes primero, y cuántos todavía no los tienen.
create or replace function public.ops_kyb_lista(p_estado text default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.puede_admin('merchants.view') then raise exception 'Sin permiso' using errcode = '42501'; end if;
  return jsonb_build_object(
    'sin_datos', (select count(*) from public.locales l where not l.ficticio and not exists (select 1 from ops.merchant_kyb k where k.local_id = l.id)),
    'filas', coalesce((select jsonb_agg(jsonb_build_object('id', k.local_id, 'nombre', l.nombre, 'razon_social', k.legal_name, 'cuit', k.cuit, 'comision', k.commission_pct, 'estado', k.status,
        'banco', exists (select 1 from ops.merchant_bank_accounts b where b.local_id = k.local_id), 'motivo', coalesce(k.rejection_reason, k.suspended_reason))
        order by (k.status = 'pending_review') desc, l.nombre)
      from ops.merchant_kyb k join public.locales l on l.id = k.local_id where p_estado is null or k.status::text = p_estado), '[]'::jsonb));
end $$;

-- Para Finanzas: de los comercios con saldo abierto, cuáles se pueden liquidar.
create or replace function public.ops_comercios_cobro() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.puede_admin('finance.view') then raise exception 'Sin permiso' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', x.party_id, 'aprobado', coalesce(k.status = 'approved', false), 'estado', k.status, 'banco', b.local_id is not null))
    from (select distinct party_id from ops.ledger_entries where party = 'merchant' and settlement_id is null and party_id is not null) x
    left join ops.merchant_kyb k on k.local_id = x.party_id
    left join ops.merchant_bank_accounts b on b.local_id = x.party_id), '[]'::jsonb);
end $$;

revoke all on function public.ops_guardar_banco(text, text, text, text), public.ops_resolver_kyb(text, text, text), public.ops_kyb_lista(text), public.ops_comercios_cobro() from public, anon;
grant execute on function public.ops_guardar_banco(text, text, text, text), public.ops_resolver_kyb(text, text, text), public.ops_kyb_lista(text), public.ops_comercios_cobro() to authenticated;

-- Las liquidaciones solo incluyen comercios aprobados con datos bancarios; el resto queda abierto.
do $$ declare d text;
begin
  d := pg_get_functiondef('public.ops_crear_liquidacion(date,date)'::regprocedure);
  if position('created_at < d1 and party_id is not null' in d) = 0 then raise exception 'ancla de liquidación no encontrada'; end if;
  d := replace(d, 'created_at < d1 and party_id is not null', $q$created_at < d1 and party_id is not null
      and party_id in (select k.local_id from ops.merchant_kyb k where k.status = 'approved' and exists (select 1 from ops.merchant_bank_accounts b where b.local_id = k.local_id))$q$);
  d := replace(d, 'No hay saldos a pagar en ese período', 'No hay saldos a pagar en ese período (solo se liquidan comercios aprobados con datos bancarios)');
  execute d;
end $$;

-- Un comercio suspendido no recibe pedidos.
do $$ declare d text;
begin
  d := pg_get_functiondef('public.crear_pedido(text,text,jsonb,text,text,text,text,integer)'::regprocedure);
  if position('if not public.local_abierto(v_local.horario, v_ahora) then' in d) = 0 then raise exception 'ancla de crear_pedido no encontrada'; end if;
  d := replace(d, 'if not public.local_abierto(v_local.horario, v_ahora) then', $q$if exists (select 1 from ops.merchant_kyb k where k.local_id = v_local.id and k.status = 'suspended') then
    raise exception '% no está tomando pedidos por ahora', v_local.nombre using errcode = 'P0001';
  end if;
  if not public.local_abierto(v_local.horario, v_ahora) then$q$);
  execute d;
end $$;
