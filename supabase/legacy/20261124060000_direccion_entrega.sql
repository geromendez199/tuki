-- Dirección de entrega real (calle y altura + referencia opcional). Visible solo para el vecino y el local (RLS de pedidos).
alter table public.pedidos add column if not exists direccion text;
alter table public.pedidos add column if not exists direccion_referencia text;
alter table public.pedidos drop constraint if exists pedidos_direccion_envio;
alter table public.pedidos add constraint pedidos_direccion_envio check (
  entrega = 'retiro' or (direccion is not null and length(direccion) between 5 and 120)
);

drop function if exists public.crear_pedido(text, text, jsonb, text, text, integer);

create or replace function public.crear_pedido(
  p_intento_id text,
  p_local_id text,
  p_lineas jsonb,
  p_entrega text,
  p_barrio text,
  p_direccion text,
  p_referencia text,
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
  if p_entrega = 'envio' and (p_direccion is null or length(trim(p_direccion)) not between 5 and 120) then
    raise exception 'Escribí la calle y la altura para el envío' using errcode = '22023';
  end if;
  if length(coalesce(p_referencia, '')) > 120 then
    raise exception 'La referencia puede tener hasta 120 caracteres' using errcode = '22023';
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
      id, intento_id, cliente_id, local_id, entrega, barrio, punto_retiro, direccion, direccion_referencia,
      comida_centavos, envio_centavos, propina_centavos, total_centavos,
      demora_min_min, demora_max_min, ventana_desde, ventana_hasta,
      estado, pago_id, pago_estado, pago_medio, creado_en, actualizado_en
    ) values (
      'PED-' || lpad(v_num::text, 6, '0'), p_intento_id, v_uid, v_local.id, p_entrega,
      case when p_entrega = 'envio' then p_barrio else v_local.barrio end, v_local.punto_retiro,
      case when p_entrega = 'envio' then trim(p_direccion) end,
      case when p_entrega = 'envio' then nullif(trim(coalesce(p_referencia, '')), '') end,
      v_comida, v_envio, p_propina_centavos, v_comida + v_envio + p_propina_centavos,
      v_local.demora_min_min, v_local.demora_max_min,
      (v_hora + make_interval(mins => v_local.demora_min_min))::time,
      (v_hora + make_interval(mins => v_local.demora_max_min))::time,
      'confirmado', 'PAG-' || lpad(v_num::text, 6, '0'), 'pendiente', 'efectivo', v_ahora, v_ahora
    ) returning * into v_pedido;
  exception when unique_violation then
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

revoke execute on function public.crear_pedido(text, text, jsonb, text, text, text, text, integer) from public, anon;
grant execute on function public.crear_pedido(text, text, jsonb, text, text, text, text, integer) to authenticated;
