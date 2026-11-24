-- Tuki · núcleo operativo real.
-- Roles (vecino dueño, personal de local, operador de atención), RLS de lectura y escrituras
-- exclusivamente por funciones del servidor que calculan precios, totales y estados.
-- Pago: efectivo al recibir o retirar (no hay proveedor de pagos integrado todavía).

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------- roles
create table if not exists public.operadores (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null check (length(nombre) between 2 and 80),
  creado_en timestamptz not null default now()
);

create table if not exists public.miembros_local (
  user_id uuid not null references auth.users(id) on delete cascade,
  local_id text not null references public.locales(id) on delete cascade,
  rol text not null default 'staff' check (rol in ('encargado', 'staff')),
  creado_en timestamptz not null default now(),
  primary key (user_id, local_id)
);
create index if not exists miembros_local_local_idx on public.miembros_local(local_id);

-- Códigos de invitación: solo se guarda el hash SHA-256 del código.
create table if not exists public.invitaciones (
  codigo_hash text primary key,
  tipo text not null check (tipo in ('local', 'operador')),
  local_id text references public.locales(id) on delete cascade,
  nombre_operador text,
  usos_restantes integer not null default 1 check (usos_restantes >= 0),
  expira_en timestamptz not null,
  creada_en timestamptz not null default now(),
  constraint invitaciones_destino check (
    (tipo = 'local' and local_id is not null) or (tipo = 'operador' and nombre_operador is not null)
  )
);

-- Intentos de canje para limitar fuerza bruta.
create table if not exists public.intentos_codigo (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  intentado_en timestamptz not null default now()
);
create index if not exists intentos_codigo_user_idx on public.intentos_codigo(user_id, intentado_en);

alter table public.operadores enable row level security;
alter table public.miembros_local enable row level security;
alter table public.invitaciones enable row level security;
alter table public.intentos_codigo enable row level security;

-- ---------------------------------------------------------------- pedidos y casos con dueño
create sequence if not exists public.pedidos_numero_seq;
create sequence if not exists public.casos_numero_seq;

alter table public.pedidos add column if not exists cliente_id uuid not null references auth.users(id);
alter table public.pedidos drop constraint if exists pedidos_pago_estado_check;
alter table public.pedidos alter column pago_estado set default 'pendiente';
alter table public.pedidos add constraint pedidos_pago_estado_check check (pago_estado in ('pendiente', 'cobrado'));
alter table public.pedidos alter column pago_medio set default 'efectivo';
alter table public.pedidos add constraint pedidos_pago_medio_check check (pago_medio in ('efectivo'));
create index if not exists pedidos_cliente_idx on public.pedidos(cliente_id, creado_en desc);

alter table public.casos add column if not exists cliente_id uuid not null references auth.users(id);
alter table public.casos add column if not exists solucion_devuelto_por text;
create index if not exists casos_cliente_idx on public.casos(cliente_id, creado_en desc);

alter table public.solicitudes_alta add column if not exists solicitante_id uuid not null references auth.users(id);
create index if not exists solicitudes_alta_solicitante_idx on public.solicitudes_alta(solicitante_id, created_at desc);

-- ---------------------------------------------------------------- utilidades
create or replace function public.formato_pesos(p_centavos integer)
returns text language sql immutable set search_path = '' as $$
  select '$' || replace(to_char(p_centavos / 100, 'FM999,999,999,990'), ',', '.');
$$;

create or replace function public.ahora_rafaela()
returns timestamp language sql stable set search_path = '' as $$
  select now() at time zone 'America/Argentina/Buenos_Aires';
$$;

-- Horario: [{"dias":[0..6],"desde":"HH:MM","hasta":"HH:MM"}], días en hora de Rafaela (0 = domingo).
create or replace function public.local_abierto(p_horario jsonb, p_momento timestamptz default now())
returns boolean language sql stable set search_path = '' as $$
  select exists (
    select 1
    from jsonb_array_elements(p_horario) as f
    where (f -> 'dias') @> to_jsonb(extract(dow from (p_momento at time zone 'America/Argentina/Buenos_Aires'))::int)
      and (p_momento at time zone 'America/Argentina/Buenos_Aires')::time >= (f ->> 'desde')::time
      and (p_momento at time zone 'America/Argentina/Buenos_Aires')::time < (f ->> 'hasta')::time
  );
$$;

create or replace function public.es_operador()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.operadores o where o.user_id = (select auth.uid()));
$$;

create or replace function public.es_staff(p_local_id text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.miembros_local m
    where m.user_id = (select auth.uid()) and m.local_id = p_local_id
  );
$$;

create or replace function public.puede_ver_pedido(p_pedido_id text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.pedidos p
    where p.id = p_pedido_id
      and (p.cliente_id = (select auth.uid()) or public.es_staff(p.local_id) or public.es_operador())
  );
$$;

create or replace function public.puede_ver_caso(p_caso_id text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.casos c
    join public.pedidos p on p.id = c.pedido_id
    where c.id = p_caso_id
      and (c.cliente_id = (select auth.uid()) or public.es_operador() or public.es_staff(p.local_id))
  );
$$;

create or replace function public.etiqueta_estado_pedido(p_estado text)
returns text language sql immutable set search_path = '' as $$
  select case p_estado
    when 'confirmado' then 'Pedido confirmado'
    when 'preparacion' then 'En preparación'
    when 'listo_reparto' then 'Listo, esperando repartidor'
    when 'en_camino' then 'En camino'
    when 'entregado' then 'Entregado'
    when 'listo_retiro' then 'Listo para retirar'
    when 'retirado' then 'Retirado'
    else p_estado end;
$$;

-- ---------------------------------------------------------------- políticas de lectura
drop policy if exists "catalogo visible" on public.locales;
create policy "catalogo visible" on public.locales for select to anon, authenticated using (true);
drop policy if exists "menu visible" on public.menu_items;
create policy "menu visible" on public.menu_items for select to anon, authenticated using (true);

drop policy if exists "pedidos visibles" on public.pedidos;
create policy "pedidos visibles" on public.pedidos for select to authenticated
  using (cliente_id = (select auth.uid()) or public.es_staff(local_id) or public.es_operador());
drop policy if exists "lineas visibles" on public.pedido_lineas;
create policy "lineas visibles" on public.pedido_lineas for select to authenticated
  using (public.puede_ver_pedido(pedido_id));
drop policy if exists "eventos de pedido visibles" on public.pedido_eventos;
create policy "eventos de pedido visibles" on public.pedido_eventos for select to authenticated
  using (public.puede_ver_pedido(pedido_id));

drop policy if exists "casos visibles" on public.casos;
create policy "casos visibles" on public.casos for select to authenticated
  using (public.puede_ver_caso(id));
drop policy if exists "items de caso visibles" on public.caso_items;
create policy "items de caso visibles" on public.caso_items for select to authenticated
  using (public.puede_ver_caso(caso_id));
drop policy if exists "eventos de caso visibles" on public.caso_eventos;
create policy "eventos de caso visibles" on public.caso_eventos for select to authenticated
  using (public.puede_ver_caso(caso_id));

drop policy if exists "operador propio" on public.operadores;
create policy "operador propio" on public.operadores for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists "membresia propia" on public.miembros_local;
create policy "membresia propia" on public.miembros_local for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists "solicitudes propias" on public.solicitudes_alta;
create policy "solicitudes propias" on public.solicitudes_alta for select to authenticated
  using (solicitante_id = (select auth.uid()) or public.es_operador());

-- Los clientes no escriben tablas directamente: solo por funciones.
revoke insert, update, delete, truncate on all tables in schema public from anon, authenticated;
revoke all on public.invitaciones, public.intentos_codigo from anon, authenticated;

-- ---------------------------------------------------------------- pedidos
create or replace function public.crear_pedido(
  p_intento_id text,
  p_local_id text,
  p_lineas jsonb,
  p_entrega text,
  p_barrio text,
  p_propina_centavos integer default 0
) returns public.pedidos
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_local public.locales;
  v_pedido public.pedidos;
  v_linea jsonb;
  v_item public.menu_items;
  v_cant integer;
  v_comida integer := 0;
  v_envio integer;
  v_num bigint;
  v_ahora timestamptz := now();
  v_hora timestamp := now() at time zone 'America/Argentina/Buenos_Aires';
  v_recientes integer;
begin
  if v_uid is null then
    raise exception 'Necesitás una sesión para pedir' using errcode = '28000';
  end if;
  if p_intento_id is null or length(p_intento_id) not between 8 and 80 then
    raise exception 'Identificador de intento inválido' using errcode = '22023';
  end if;

  -- Idempotencia: el mismo intento devuelve el mismo pedido.
  select * into v_pedido from public.pedidos where intento_id = p_intento_id;
  if found then
    if v_pedido.cliente_id <> v_uid then
      raise exception 'Identificador de intento inválido' using errcode = '22023';
    end if;
    return v_pedido;
  end if;

  select count(*) into v_recientes from public.pedidos
  where cliente_id = v_uid and creado_en > v_ahora - interval '1 hour';
  if v_recientes >= 10 then
    raise exception 'Hiciste muchos pedidos en poco tiempo. Probá de nuevo en un rato.' using errcode = 'P0001';
  end if;

  if p_entrega is null or p_entrega not in ('envio', 'retiro') then
    raise exception 'Elegí envío o retiro' using errcode = '22023';
  end if;

  select * into v_local from public.locales where id = p_local_id;
  if not found then
    raise exception 'Ese local no existe' using errcode = 'P0002';
  end if;
  if not public.local_abierto(v_local.horario, v_ahora) then
    raise exception '% está cerrado ahora', v_local.nombre using errcode = 'P0001';
  end if;
  if p_entrega = 'envio' and (p_barrio is null or not (p_barrio = any (v_local.barrios_envio))) then
    raise exception '% no entrega en %. Podés retirarlo en el local.', v_local.nombre, coalesce(p_barrio, 'esa zona')
      using errcode = 'P0001';
  end if;
  if p_propina_centavos is null or p_propina_centavos < 0 or p_propina_centavos > 2000000 then
    raise exception 'Propina inválida' using errcode = '22023';
  end if;
  if p_lineas is null or jsonb_typeof(p_lineas) <> 'array' or jsonb_array_length(p_lineas) = 0 then
    raise exception 'El pedido está vacío' using errcode = '22023';
  end if;
  if jsonb_array_length(p_lineas) > 30 then
    raise exception 'Demasiados productos en un pedido' using errcode = '22023';
  end if;
  if (select count(distinct l ->> 'item_id') from jsonb_array_elements(p_lineas) l) <> jsonb_array_length(p_lineas) then
    raise exception 'Hay productos repetidos en el pedido' using errcode = '22023';
  end if;

  -- Precios del servidor, nunca del cliente.
  for v_linea in select * from jsonb_array_elements(p_lineas) loop
    begin
      v_cant := (v_linea ->> 'cantidad')::integer;
    exception when others then
      raise exception 'Cantidad inválida' using errcode = '22023';
    end;
    if v_cant is null or v_cant < 1 or v_cant > 20 then
      raise exception 'Cantidad inválida' using errcode = '22023';
    end if;
    select * into v_item from public.menu_items where id = v_linea ->> 'item_id' and local_id = v_local.id;
    if not found then
      raise exception 'Hay un producto que no es de este local' using errcode = '22023';
    end if;
    if not v_item.disponible then
      raise exception '% no está disponible ahora', v_item.nombre using errcode = 'P0001';
    end if;
    v_comida := v_comida + v_item.precio_centavos * v_cant;
  end loop;

  v_envio := case when p_entrega = 'retiro' then 0 else v_local.envio_centavos end;
  v_num := nextval('public.pedidos_numero_seq');

  begin
    insert into public.pedidos (
      id, intento_id, cliente_id, local_id, entrega, barrio, punto_retiro,
      comida_centavos, envio_centavos, propina_centavos, total_centavos,
      demora_min_min, demora_max_min, ventana_desde, ventana_hasta,
      estado, pago_id, pago_estado, pago_medio, creado_en, actualizado_en
    ) values (
      'PED-' || lpad(v_num::text, 6, '0'), p_intento_id, v_uid, v_local.id, p_entrega,
      case when p_entrega = 'envio' then p_barrio else v_local.barrio end, v_local.punto_retiro,
      v_comida, v_envio, p_propina_centavos, v_comida + v_envio + p_propina_centavos,
      v_local.demora_min_min, v_local.demora_max_min,
      (v_hora + make_interval(mins => v_local.demora_min_min))::time,
      (v_hora + make_interval(mins => v_local.demora_max_min))::time,
      'confirmado', 'PAG-' || lpad(v_num::text, 6, '0'), 'pendiente', 'efectivo', v_ahora, v_ahora
    ) returning * into v_pedido;
  exception when unique_violation then
    -- Dos toques simultáneos con el mismo intento: devolver el que ganó.
    select * into v_pedido from public.pedidos where intento_id = p_intento_id and cliente_id = v_uid;
    if found then
      return v_pedido;
    end if;
    raise;
  end;

  insert into public.pedido_lineas (pedido_id, item_id, nombre, cantidad, precio_centavos, subtotal_centavos)
  select v_pedido.id, m.id, m.nombre, (l ->> 'cantidad')::integer, m.precio_centavos,
         m.precio_centavos * (l ->> 'cantidad')::integer
  from jsonb_array_elements(p_lineas) l
  join public.menu_items m on m.id = l ->> 'item_id' and m.local_id = v_local.id;

  insert into public.pedido_eventos (pedido_id, ocurrido_en, autor, texto) values (
    v_pedido.id, v_ahora, 'Tuki',
    'Pedido enviado a ' || v_local.nombre || ' · pagás ' || public.formato_pesos(v_pedido.total_centavos)
      || ' en efectivo al ' || case when p_entrega = 'retiro' then 'retirar' else 'recibir' end
  );

  return v_pedido;
end;
$$;

-- El local avanza su propio pedido. p_desde evita que un doble toque salte dos estados.
create or replace function public.avanzar_pedido(p_pedido_id text, p_desde text)
returns public.pedidos
language plpgsql security definer set search_path = '' as $$
declare
  v_p public.pedidos;
  v_pasos text[];
  v_sig text;
  v_local_nombre text;
begin
  if (select auth.uid()) is null then
    raise exception 'Necesitás una sesión' using errcode = '28000';
  end if;
  select * into v_p from public.pedidos where id = p_pedido_id for update;
  if not found or not public.es_staff(v_p.local_id) then
    raise exception 'No podés operar este pedido' using errcode = '42501';
  end if;
  if v_p.estado <> p_desde then
    return v_p;
  end if;
  v_pasos := case when v_p.entrega = 'retiro'
    then array['confirmado', 'preparacion', 'listo_retiro', 'retirado']
    else array['confirmado', 'preparacion', 'listo_reparto', 'en_camino', 'entregado'] end;
  v_sig := v_pasos[array_position(v_pasos, v_p.estado) + 1];
  if v_sig is null then
    return v_p;
  end if;
  update public.pedidos set
    estado = v_sig,
    pago_estado = case when v_sig in ('entregado', 'retirado') then 'cobrado' else pago_estado end,
    actualizado_en = now()
  where id = v_p.id
  returning * into v_p;
  select nombre into v_local_nombre from public.locales where id = v_p.local_id;
  insert into public.pedido_eventos (pedido_id, ocurrido_en, autor, texto)
  values (v_p.id, now(), v_local_nombre, public.etiqueta_estado_pedido(v_sig));
  return v_p;
end;
$$;

-- ---------------------------------------------------------------- reclamos
create or replace function public.abrir_caso(
  p_pedido_id text,
  p_faltantes jsonb,
  p_solicitud text,
  p_explicacion text default ''
) returns public.casos
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_p public.pedidos;
  v_caso public.casos;
  v_num bigint;
  v_monto integer;
  v_detalle text;
  v_hora timestamp := now() at time zone 'America/Argentina/Buenos_Aires';
begin
  if v_uid is null then
    raise exception 'Necesitás una sesión' using errcode = '28000';
  end if;
  select * into v_p from public.pedidos where id = p_pedido_id;
  if not found or v_p.cliente_id <> v_uid then
    raise exception 'No encontramos ese pedido' using errcode = '42501';
  end if;
  if v_p.estado not in ('entregado', 'retirado') then
    raise exception 'Podés reclamar un faltante cuando el pedido ya fue entregado' using errcode = 'P0001';
  end if;
  if p_solicitud is null or p_solicitud not in ('reposicion', 'reintegro') then
    raise exception 'Elegí reposición o reintegro' using errcode = '22023';
  end if;
  if length(coalesce(p_explicacion, '')) > 500 then
    raise exception 'La explicación puede tener hasta 500 caracteres' using errcode = '22023';
  end if;

  select * into v_caso from public.casos where pedido_id = v_p.id and estado <> 'resuelto';
  if found then
    return v_caso;
  end if;

  if p_faltantes is null or jsonb_typeof(p_faltantes) <> 'array' or jsonb_array_length(p_faltantes) = 0 then
    raise exception 'Marcá qué faltó' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_faltantes) f
    left join public.pedido_lineas l on l.pedido_id = v_p.id and l.item_id = f ->> 'item_id'
    where l.item_id is null
       or (f ->> 'cantidad') is null
       or (f ->> 'cantidad') !~ '^[0-9]+$'
       or (f ->> 'cantidad')::integer < 1
       or (f ->> 'cantidad')::integer > l.cantidad
  ) then
    raise exception 'La cantidad reclamada no coincide con lo que compraste' using errcode = '22023';
  end if;

  v_num := nextval('public.casos_numero_seq');
  begin
    insert into public.casos (id, pedido_id, cliente_id, estado, solicitud, explicacion, creado_en, actualizado_en)
    values ('CAS-' || lpad(v_num::text, 6, '0'), v_p.id, v_uid, 'abierto', p_solicitud,
            trim(coalesce(p_explicacion, '')), now(), now())
    returning * into v_caso;
  exception when unique_violation then
    select * into v_caso from public.casos where pedido_id = v_p.id and estado <> 'resuelto';
    return v_caso;
  end;

  insert into public.caso_items (caso_id, item_id, nombre, cantidad, subtotal_centavos)
  select v_caso.id, l.item_id, l.nombre, (f ->> 'cantidad')::integer, l.precio_centavos * (f ->> 'cantidad')::integer
  from jsonb_array_elements(p_faltantes) f
  join public.pedido_lineas l on l.pedido_id = v_p.id and l.item_id = f ->> 'item_id';

  select sum(subtotal_centavos), string_agg(cantidad || ' × ' || nombre, ', ')
  into v_monto, v_detalle from public.caso_items where caso_id = v_caso.id;

  insert into public.caso_eventos (caso_id, ocurrido_en, autor, texto) values
    (v_caso.id, now(), 'Vos', 'Reclamo: falta ' || v_detalle),
    (v_caso.id, now(), 'Tuki', case when p_solicitud = 'reposicion'
      then 'Pediste la reposición'
      else 'Pediste el reintegro de ' || public.formato_pesos(v_monto) end);

  if not (extract(dow from v_hora) between 1 and 6 and v_hora::time >= time '09:00' and v_hora::time < time '21:00') then
    insert into public.caso_eventos (caso_id, ocurrido_en, autor, texto) values
      (v_caso.id, now(), 'Tuki', 'Atención trabaja de lunes a sábado de 9 a 21. Tu reclamo quedó guardado y lo retomamos en el próximo turno.');
  end if;

  return v_caso;
end;
$$;

create or replace function public.tomar_caso(p_caso_id text)
returns public.casos
language plpgsql security definer set search_path = '' as $$
declare
  v_caso public.casos;
  v_nombre text;
begin
  if not public.es_operador() then
    raise exception 'Solo atención puede tomar reclamos' using errcode = '42501';
  end if;
  select * into v_caso from public.casos where id = p_caso_id for update;
  if not found then
    raise exception 'No encontramos ese reclamo' using errcode = 'P0002';
  end if;
  if v_caso.estado <> 'abierto' then
    return v_caso;
  end if;
  select nombre into v_nombre from public.operadores where user_id = (select auth.uid());
  update public.casos set
    estado = 'en_atencion',
    operador_nombre = v_nombre,
    operador_rol = 'Atención Tuki',
    proxima_actualizacion = ((now() at time zone 'America/Argentina/Buenos_Aires') + interval '1 hour')::time,
    actualizado_en = now()
  where id = v_caso.id returning * into v_caso;
  insert into public.caso_eventos (caso_id, ocurrido_en, autor, texto)
  values (v_caso.id, now(), v_nombre, 'Tomó tu reclamo. Te actualiza a las ' || to_char(v_caso.proxima_actualizacion, 'HH24:MI'));
  return v_caso;
end;
$$;

-- Aplica la solución pedida una sola vez. El reintegro nunca supera lo cobrado por esas líneas.
create or replace function public.aplicar_solucion(p_caso_id text)
returns public.casos
language plpgsql security definer set search_path = '' as $$
declare
  v_caso public.casos;
  v_p public.pedidos;
  v_monto integer;
  v_cobrado integer;
  v_nombre text;
begin
  if not public.es_operador() then
    raise exception 'Solo atención puede aplicar soluciones' using errcode = '42501';
  end if;
  select * into v_caso from public.casos where id = p_caso_id for update;
  if not found then
    raise exception 'No encontramos ese reclamo' using errcode = 'P0002';
  end if;
  if v_caso.solucion_aplicada_en is not null or v_caso.estado = 'resuelto' then
    return v_caso;
  end if;
  select * into v_p from public.pedidos where id = v_caso.pedido_id;
  select coalesce(sum(subtotal_centavos), 0) into v_monto from public.caso_items where caso_id = v_caso.id;
  select coalesce(sum(l.subtotal_centavos), 0) into v_cobrado
  from public.pedido_lineas l
  where l.pedido_id = v_p.id and l.item_id in (select item_id from public.caso_items where caso_id = v_caso.id);
  if v_monto > v_cobrado then
    raise exception 'El reintegro supera lo cobrado' using errcode = 'P0001';
  end if;
  select nombre into v_nombre from public.operadores where user_id = (select auth.uid());

  update public.casos set
    estado = case when v_caso.solicitud = 'reposicion' then 'reposicion_prometida' else 'reintegro_solicitado' end,
    solucion_tipo = v_caso.solicitud,
    solucion_monto_centavos = v_monto,
    solucion_pago_id = v_p.pago_id,
    solucion_aplicada_en = now(),
    operador_nombre = coalesce(operador_nombre, v_nombre),
    operador_rol = coalesce(operador_rol, 'Atención Tuki'),
    actualizado_en = now()
  where id = v_caso.id returning * into v_caso;

  insert into public.caso_eventos (caso_id, ocurrido_en, autor, texto) values (
    v_caso.id, now(), v_nombre,
    case when v_caso.solicitud = 'reposicion'
      then 'Reposición confirmada con el local. Queda abierta hasta que te llegue.'
      else 'Reintegro de ' || public.formato_pesos(v_monto) || ' aprobado. El local te lo devuelve en efectivo.' end
  );
  return v_caso;
end;
$$;

create or replace function public.confirmar_reposicion(p_caso_id text)
returns public.casos
language plpgsql security definer set search_path = '' as $$
declare
  v_caso public.casos;
  v_local text;
begin
  select p.local_id into v_local
  from public.casos c join public.pedidos p on p.id = c.pedido_id
  where c.id = p_caso_id;
  if not found or not (public.es_operador() or public.es_staff(v_local)) then
    raise exception 'No podés operar este reclamo' using errcode = '42501';
  end if;
  select * into v_caso from public.casos where id = p_caso_id for update;
  if v_caso.estado <> 'reposicion_prometida' then
    return v_caso;
  end if;
  update public.casos set estado = 'resuelto', actualizado_en = now()
  where id = v_caso.id returning * into v_caso;
  insert into public.caso_eventos (caso_id, ocurrido_en, autor, texto)
  values (v_caso.id, now(), 'Tuki', 'Reposición entregada. Reclamo resuelto.');
  return v_caso;
end;
$$;

create or replace function public.registrar_reintegro(p_caso_id text, p_devuelto_por text)
returns public.casos
language plpgsql security definer set search_path = '' as $$
declare
  v_caso public.casos;
begin
  if not public.es_operador() then
    raise exception 'Solo atención registra reintegros' using errcode = '42501';
  end if;
  if p_devuelto_por is null or length(trim(p_devuelto_por)) not between 2 and 80 then
    raise exception 'Indicá quién devolvió el dinero' using errcode = '22023';
  end if;
  select * into v_caso from public.casos where id = p_caso_id for update;
  if not found then
    raise exception 'No encontramos ese reclamo' using errcode = 'P0002';
  end if;
  if v_caso.estado <> 'reintegro_solicitado' or v_caso.solucion_acreditada_en is not null then
    return v_caso;
  end if;
  update public.casos set
    estado = 'resuelto',
    solucion_acreditada_en = now(),
    solucion_devuelto_por = trim(p_devuelto_por),
    actualizado_en = now()
  where id = v_caso.id returning * into v_caso;
  insert into public.caso_eventos (caso_id, ocurrido_en, autor, texto) values (
    v_caso.id, now(), 'Tuki',
    'Te devolvieron ' || public.formato_pesos(v_caso.solucion_monto_centavos) || ' en efectivo (' || v_caso.solucion_devuelto_por
      || ') · asociado a ' || v_caso.solucion_pago_id
  );
  return v_caso;
end;
$$;

create or replace function public.reabrir_caso(p_caso_id text)
returns public.casos
language plpgsql security definer set search_path = '' as $$
declare
  v_caso public.casos;
begin
  select * into v_caso from public.casos where id = p_caso_id for update;
  if not found or v_caso.cliente_id <> (select auth.uid()) then
    raise exception 'No encontramos ese reclamo' using errcode = '42501';
  end if;
  if v_caso.estado <> 'resuelto' then
    return v_caso;
  end if;
  if exists (select 1 from public.casos where pedido_id = v_caso.pedido_id and estado <> 'resuelto' and id <> v_caso.id) then
    raise exception 'Ya hay otro reclamo abierto para este pedido' using errcode = 'P0001';
  end if;
  update public.casos set
    estado = case when operador_nombre is null then 'abierto' else 'en_atencion' end,
    actualizado_en = now()
  where id = v_caso.id returning * into v_caso;
  insert into public.caso_eventos (caso_id, ocurrido_en, autor, texto)
  values (v_caso.id, now(), 'Vos', 'Sigo con el problema. Reclamo reabierto.');
  return v_caso;
end;
$$;

-- ---------------------------------------------------------------- vinculación de equipo
create or replace function public.canjear_invitacion(p_codigo text)
returns table (tipo text, local_id text, nombre text)
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_inv public.invitaciones;
  v_hash text;
  v_intentos integer;
begin
  if v_uid is null then
    raise exception 'Necesitás una sesión' using errcode = '28000';
  end if;
  select count(*) into v_intentos from public.intentos_codigo
  where user_id = v_uid and intentado_en > now() - interval '1 hour';
  if v_intentos >= 10 then
    raise exception 'Demasiados intentos. Probá de nuevo en una hora.' using errcode = 'P0001';
  end if;
  insert into public.intentos_codigo (user_id) values (v_uid);

  v_hash := encode(extensions.digest(upper(regexp_replace(coalesce(p_codigo, ''), '[^A-Za-z0-9]', '', 'g')), 'sha256'), 'hex');
  select * into v_inv from public.invitaciones where codigo_hash = v_hash for update;
  if not found or v_inv.expira_en < now() or v_inv.usos_restantes < 1 then
    raise exception 'El código no es válido o ya venció' using errcode = 'P0001';
  end if;

  if v_inv.tipo = 'local' then
    insert into public.miembros_local (user_id, local_id, rol)
    values (v_uid, v_inv.local_id, 'staff') on conflict do nothing;
    update public.invitaciones set usos_restantes = usos_restantes - 1 where codigo_hash = v_hash;
    return query select 'local'::text, l.id, l.nombre from public.locales l where l.id = v_inv.local_id;
  else
    insert into public.operadores (user_id, nombre)
    values (v_uid, v_inv.nombre_operador) on conflict (user_id) do nothing;
    update public.invitaciones set usos_restantes = usos_restantes - 1 where codigo_hash = v_hash;
    return query select 'operador'::text, null::text, v_inv.nombre_operador;
  end if;
end;
$$;

create or replace function public.mis_roles()
returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'operador', public.es_operador(),
    'locales', coalesce((
      select jsonb_agg(jsonb_build_object('id', l.id, 'nombre', l.nombre) order by l.nombre)
      from public.miembros_local m join public.locales l on l.id = m.local_id
      where m.user_id = (select auth.uid())
    ), '[]'::jsonb)
  );
$$;

-- ---------------------------------------------------------------- alta de comercios
create or replace function public.solicitar_alta(
  p_nombre_comercial text,
  p_rubro text,
  p_barrio text,
  p_direccion text,
  p_referencia text,
  p_horario_texto text,
  p_responsable_nombre text,
  p_metodo_titularidad text
) returns public.solicitudes_alta
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_s public.solicitudes_alta;
begin
  if v_uid is null then
    raise exception 'Necesitás una sesión' using errcode = '28000';
  end if;
  if (select count(*) from public.solicitudes_alta where solicitante_id = v_uid and estado = 'pendiente') >= 3 then
    raise exception 'Ya tenés 3 solicitudes pendientes. Esperá a que las revisemos.' using errcode = 'P0001';
  end if;
  if length(trim(coalesce(p_nombre_comercial, ''))) not between 3 and 80
     or length(trim(coalesce(p_rubro, ''))) not between 3 and 80
     or length(trim(coalesce(p_barrio, ''))) not between 2 and 40
     or length(trim(coalesce(p_direccion, ''))) not between 5 and 120
     or length(coalesce(p_referencia, '')) > 120
     or length(trim(coalesce(p_horario_texto, ''))) not between 5 and 200
     or length(trim(coalesce(p_responsable_nombre, ''))) not between 3 and 80 then
    raise exception 'Revisá los datos del formulario' using errcode = '22023';
  end if;
  insert into public.solicitudes_alta (
    nombre_comercial, rubro, barrio, direccion, referencia, horario_texto,
    responsable_nombre, metodo_titularidad, solicitante_id
  ) values (
    trim(p_nombre_comercial), trim(p_rubro), trim(p_barrio), trim(p_direccion), trim(coalesce(p_referencia, '')),
    trim(p_horario_texto), trim(p_responsable_nombre), p_metodo_titularidad, v_uid
  ) returning * into v_s;
  return v_s;
end;
$$;

-- ---------------------------------------------------------------- permisos de ejecución
revoke execute on all functions in schema public from public, anon;
grant execute on function
  public.es_operador(), public.es_staff(text), public.puede_ver_pedido(text), public.puede_ver_caso(text),
  public.local_abierto(jsonb, timestamptz), public.formato_pesos(integer), public.ahora_rafaela(),
  public.etiqueta_estado_pedido(text),
  public.crear_pedido(text, text, jsonb, text, text, integer),
  public.avanzar_pedido(text, text),
  public.abrir_caso(text, jsonb, text, text),
  public.tomar_caso(text), public.aplicar_solucion(text), public.confirmar_reposicion(text),
  public.registrar_reintegro(text, text), public.reabrir_caso(text),
  public.canjear_invitacion(text), public.mis_roles(),
  public.solicitar_alta(text, text, text, text, text, text, text, text)
to authenticated;
grant execute on function public.local_abierto(jsonb, timestamptz) to anon;

-- ---------------------------------------------------------------- tiempo real
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.pedidos, public.casos, public.pedido_eventos, public.caso_eventos;
    exception when duplicate_object then null;
    end;
  end if;
end;
$$;
