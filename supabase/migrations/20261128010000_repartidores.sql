-- Modo Repartidor (requisitos 081–145, primera etapa) dentro de la app única.
-- Solicitud con revisión manual, disponibilidad, ofertas sin datos privados, toma atómica y entrega.

create table if not exists public.repartidores (
  usuario_id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null check (char_length(trim(nombre)) between 2 and 80),
  telefono text not null check (char_length(trim(telefono)) between 6 and 30),
  vehiculo text not null check (vehiculo in ('bicicleta', 'moto', 'auto', 'a_pie')),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'aprobado', 'rechazado', 'suspendido')),
  motivo text,
  disponible boolean not null default false,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
alter table public.repartidores enable row level security;
revoke all on public.repartidores from anon, authenticated;
grant select on public.repartidores to authenticated;
drop policy if exists repartidor_propio on public.repartidores;
create policy repartidor_propio on public.repartidores for select to authenticated
  using (usuario_id = (select auth.uid()) or privado.es_operador());

alter table public.pedidos add column if not exists repartidor_id uuid references auth.users(id) on delete set null;
alter table public.pedidos add column if not exists tomado_en timestamptz;
create index if not exists pedidos_repartidor_idx on public.pedidos (repartidor_id) where repartidor_id is not null;
create index if not exists pedidos_sin_repartidor_idx on public.pedidos (creado_en) where entrega = 'envio' and repartidor_id is null;

-- El repartidor asignado ve su pedido (y sus líneas y eventos).
drop policy if exists "pedidos visibles" on public.pedidos;
create policy "pedidos visibles" on public.pedidos for select
  using (cliente_id = (select auth.uid()) or repartidor_id = (select auth.uid()) or privado.es_staff(local_id) or privado.es_operador());

create or replace function privado.puede_ver_pedido(p_pedido_id text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.pedidos p
    where p.id = p_pedido_id
      and (p.cliente_id = (select auth.uid()) or p.repartidor_id = (select auth.uid())
           or privado.es_staff(p.local_id) or privado.es_operador())
  );
$$;

create or replace function privado.es_repartidor_activo()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.repartidores r where r.usuario_id = (select auth.uid()) and r.estado = 'aprobado');
$$;

-- Solicitud (081). Quien fue rechazado puede volver a pedir; aprobado o suspendido no se pisa.
create or replace function public.solicitar_repartidor(p_nombre text, p_telefono text, p_vehiculo text)
returns public.repartidores language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_r public.repartidores;
begin
  if v_uid is null then raise exception 'Necesitás una sesión' using errcode = '28000'; end if;
  select * into v_r from public.repartidores where usuario_id = v_uid;
  if found and v_r.estado in ('aprobado', 'suspendido', 'pendiente') then
    raise exception 'Ya tenés una solicitud (%).', v_r.estado using errcode = 'P0001';
  end if;
  insert into public.repartidores (usuario_id, nombre, telefono, vehiculo)
  values (v_uid, trim(p_nombre), trim(p_telefono), p_vehiculo)
  on conflict (usuario_id) do update set nombre = excluded.nombre, telefono = excluded.telefono,
    vehiculo = excluded.vehiculo, estado = 'pendiente', motivo = null, actualizado_en = now()
  returning * into v_r;
  return v_r;
end; $$;

-- Revisión por Atención (083, 226). El rol nunca se autoasigna.
create or replace function public.listar_repartidores(p_estado text default null)
returns setof public.repartidores language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.es_operador() then raise exception 'Solo Atención puede ver repartidores' using errcode = '42501'; end if;
  return query select * from public.repartidores where p_estado is null or estado = p_estado order by creado_en limit 200;
end; $$;

create or replace function public.resolver_repartidor(p_usuario uuid, p_estado text, p_motivo text default null)
returns public.repartidores language plpgsql security definer set search_path = '' as $$
declare v_r public.repartidores;
begin
  if not privado.es_operador() then raise exception 'Solo Atención puede resolver solicitudes' using errcode = '42501'; end if;
  if p_estado not in ('aprobado', 'rechazado', 'suspendido') then raise exception 'Estado inválido' using errcode = '22023'; end if;
  if p_estado in ('rechazado', 'suspendido') and coalesce(char_length(trim(p_motivo)), 0) < 3 then
    raise exception 'Indicá el motivo' using errcode = '22023';
  end if;
  update public.repartidores set estado = p_estado, motivo = nullif(trim(p_motivo), ''),
    disponible = case when p_estado = 'aprobado' then disponible else false end, actualizado_en = now()
  where usuario_id = p_usuario returning * into v_r;
  if not found then raise exception 'No existe esa solicitud' using errcode = 'P0002'; end if;
  insert into public.auditoria_admin (autor_id, autor_rol, accion, detalle)
  values ((select auth.uid()), 'operador', 'resolver_repartidor', jsonb_build_object('usuario', p_usuario, 'estado', p_estado));
  return v_r;
end; $$;

-- Disponibilidad (086, 127).
create or replace function public.fijar_disponible(p_disponible boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not privado.es_repartidor_activo() then raise exception 'Tu cuenta de repartidor no está aprobada' using errcode = '42501'; end if;
  update public.repartidores set disponible = p_disponible, actualizado_en = now() where usuario_id = (select auth.uid());
  return p_disponible;
end; $$;

-- Ofertas (088): sin dirección ni datos del cliente hasta tomar la entrega.
create or replace function public.entregas_disponibles()
returns table (pedido_id text, local_nombre text, retiro text, barrio_destino text, estado text, envio_centavos integer, total_centavos integer, creado_en timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.repartidores r where r.usuario_id = (select auth.uid()) and r.estado = 'aprobado' and r.disponible) then
    return;
  end if;
  return query
    select p.id, l.nombre, coalesce(nullif(l.punto_retiro, ''), l.referencia), p.barrio, p.estado, p.envio_centavos, p.total_centavos, p.creado_en
    from public.pedidos p join public.locales l on l.id = p.local_id
    where p.entrega = 'envio' and p.repartidor_id is null and p.estado in ('preparacion', 'listo_reparto')
      and p.creado_en > now() - interval '12 hours'
    order by p.creado_en
    limit 20;
end; $$;

-- Toma atómica (089): un solo UPDATE condicionado; si otro la tomó antes, no hay fila.
create or replace function public.tomar_entrega(p_pedido_id text)
returns public.pedidos language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_p public.pedidos; v_activas int;
begin
  if not exists (select 1 from public.repartidores r where r.usuario_id = v_uid and r.estado = 'aprobado' and r.disponible) then
    raise exception 'Ponete disponible para tomar entregas' using errcode = '42501';
  end if;
  select count(*) into v_activas from public.pedidos where repartidor_id = v_uid and estado in ('preparacion', 'listo_reparto', 'en_camino');
  if v_activas >= 3 then raise exception 'Ya tenés 3 entregas en curso' using errcode = 'P0001'; end if;
  update public.pedidos set repartidor_id = v_uid, tomado_en = now(), actualizado_en = now()
  where id = p_pedido_id and repartidor_id is null and entrega = 'envio' and estado in ('preparacion', 'listo_reparto')
  returning * into v_p;
  if not found then raise exception 'Otro repartidor ya tomó esta entrega o dejó de estar disponible' using errcode = 'P0001'; end if;
  insert into public.pedido_eventos (pedido_id, ocurrido_en, autor, texto) values (v_p.id, now(), 'Tuki', 'Un repartidor tomó la entrega');
  return v_p;
end; $$;

-- Liberar antes de retirar (090/142).
create or replace function public.liberar_entrega(p_pedido_id text)
returns public.pedidos language plpgsql security definer set search_path = '' as $$
declare v_p public.pedidos;
begin
  update public.pedidos set repartidor_id = null, tomado_en = null, actualizado_en = now()
  where id = p_pedido_id and repartidor_id = (select auth.uid()) and estado in ('preparacion', 'listo_reparto')
  returning * into v_p;
  if not found then raise exception 'No podés liberar esta entrega' using errcode = 'P0001'; end if;
  insert into public.pedido_eventos (pedido_id, ocurrido_en, autor, texto) values (v_p.id, now(), 'Tuki', 'El repartidor liberó la entrega; buscamos otro');
  return v_p;
end; $$;

-- Retiro y entrega por el repartidor asignado (094, 098).
create or replace function public.avanzar_entrega(p_pedido_id text, p_desde text)
returns public.pedidos language plpgsql security definer set search_path = '' as $$
declare v_p public.pedidos; v_sig text;
begin
  select * into v_p from public.pedidos where id = p_pedido_id for update;
  if not found or v_p.repartidor_id is distinct from (select auth.uid()) then
    raise exception 'Esta entrega no es tuya' using errcode = '42501';
  end if;
  if v_p.estado <> p_desde then return v_p; end if;
  v_sig := case v_p.estado when 'listo_reparto' then 'en_camino' when 'en_camino' then 'entregado' end;
  if v_sig is null then raise exception 'El comercio todavía no la tiene lista' using errcode = 'P0001'; end if;
  update public.pedidos set estado = v_sig,
    pago_estado = case when v_sig = 'entregado' then 'cobrado' else pago_estado end, actualizado_en = now()
  where id = v_p.id returning * into v_p;
  insert into public.pedido_eventos (pedido_id, ocurrido_en, autor, texto)
  values (v_p.id, now(), 'Repartidor', public.etiqueta_estado_pedido(v_sig));
  return v_p;
end; $$;

-- Asignación manual por Atención (092, 228).
create or replace function public.asignar_entrega(p_pedido_id text, p_usuario uuid)
returns public.pedidos language plpgsql security definer set search_path = '' as $$
declare v_p public.pedidos;
begin
  if not privado.es_operador() then raise exception 'Solo Atención asigna entregas' using errcode = '42501'; end if;
  if not exists (select 1 from public.repartidores where usuario_id = p_usuario and estado = 'aprobado') then
    raise exception 'Ese repartidor no está aprobado' using errcode = 'P0001';
  end if;
  update public.pedidos set repartidor_id = p_usuario, tomado_en = now(), actualizado_en = now()
  where id = p_pedido_id and entrega = 'envio' and estado in ('confirmado', 'preparacion', 'listo_reparto')
  returning * into v_p;
  if not found then raise exception 'Ese pedido no se puede asignar' using errcode = 'P0001'; end if;
  insert into public.pedido_eventos (pedido_id, ocurrido_en, autor, texto) values (v_p.id, now(), 'Atención Tuki', 'Asignamos un repartidor');
  insert into public.auditoria_admin (autor_id, autor_rol, accion, detalle)
  values ((select auth.uid()), 'operador', 'asignar_entrega', jsonb_build_object('pedido', p_pedido_id, 'repartidor', p_usuario));
  return v_p;
end; $$;

do $$
declare f text;
begin
  foreach f in array array[
    'solicitar_repartidor(text,text,text)', 'listar_repartidores(text)', 'resolver_repartidor(uuid,text,text)',
    'fijar_disponible(boolean)', 'entregas_disponibles()', 'tomar_entrega(text)', 'liberar_entrega(text)',
    'avanzar_entrega(text,text)', 'asignar_entrega(text,uuid)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
revoke all on function privado.es_repartidor_activo() from public, anon;
