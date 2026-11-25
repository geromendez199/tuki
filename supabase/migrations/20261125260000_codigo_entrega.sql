-- Código de entrega: el cliente recibe un código de 4 dígitos y el repartidor se lo pide para confirmar la entrega.
-- El código no vive en `pedidos` (lo verían el comercio y el repartidor al consultar la fila): está en una tabla privada.
create table if not exists ops.delivery_codes (
  order_id   text primary key references public.pedidos(id) on delete cascade,
  code       text not null check (code ~ '^[0-9]{4}$'),
  attempts   smallint not null default 0,
  locked_at  timestamptz,
  created_at timestamptz not null default now()
);
alter table ops.delivery_codes enable row level security;
revoke all on ops.delivery_codes from public, anon, authenticated;

-- crear_pedido: los envíos nacen con su código.
do $$ declare d text;
begin
  d := pg_get_functiondef('public.crear_pedido(text,text,jsonb,text,text,text,text,integer,text)'::regprocedure);
  if position('if v_promo_id is not null then' in d) = 0 or position('insert into public.pedido_lineas' in d) = 0 then raise exception 'anclas de crear_pedido no encontradas'; end if;
  d := replace(d, 'insert into public.pedido_lineas', $q$if p_entrega = 'envio' then
    insert into ops.delivery_codes (order_id, code) values (v_pedido.id, lpad(floor(random() * 10000)::integer::text, 4, '0'));
  end if;
  insert into public.pedido_lineas$q$);
  execute d;
end $$;

-- Solo el cliente del pedido ve su código, mientras el envío está en marcha.
create or replace function public.mi_codigo_entrega(p_pedido text) returns text
language sql stable security definer set search_path = '' as $$
  select c.code from ops.delivery_codes c join public.pedidos p on p.id = c.order_id
  where c.order_id = p_pedido and p.cliente_id = (select auth.uid()) and p.estado in ('preparacion', 'listo_reparto', 'en_camino');
$$;

-- El repartidor confirma la entrega con el código del cliente. Un código equivocado no lanza error (si no, el intento
-- no quedaría contado): devuelve ok = false. A los 5 intentos fallidos se bloquea y hay que pedir ayuda a Atención.
create or replace function public.entregar_con_codigo(p_pedido text, p_codigo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_p public.pedidos; c ops.delivery_codes; v_n smallint;
begin
  select * into v_p from public.pedidos where id = p_pedido for update;
  if not found or v_p.repartidor_id is distinct from v_uid then raise exception 'Esta entrega no es tuya' using errcode = '42501'; end if;
  if v_p.estado = 'entregado' then return jsonb_build_object('ok', true); end if;
  if v_p.estado = 'cancelado' then raise exception 'Atención canceló este pedido' using errcode = 'P0001'; end if;
  if v_p.estado <> 'en_camino' then raise exception 'Primero marcá que retiraste el pedido' using errcode = 'P0001'; end if;
  select * into c from ops.delivery_codes where order_id = p_pedido for update;
  if not found then raise exception 'Este pedido no tiene código: pedí ayuda a Atención' using errcode = 'P0001'; end if;
  if c.locked_at is not null then return jsonb_build_object('ok', false, 'bloqueado', true, 'restantes', 0); end if;
  if trim(coalesce(p_codigo, '')) = c.code then
    update public.pedidos set estado = 'entregado', pago_estado = 'cobrado', actualizado_en = now() where id = p_pedido;
    insert into public.pedido_eventos (pedido_id, ocurrido_en, autor, texto) values (p_pedido, now(), 'Repartidor', public.etiqueta_estado_pedido('entregado'));
    return jsonb_build_object('ok', true);
  end if;
  v_n := c.attempts + 1;
  update ops.delivery_codes set attempts = v_n, locked_at = case when v_n >= 5 then now() end where order_id = p_pedido;
  return jsonb_build_object('ok', false, 'bloqueado', v_n >= 5, 'restantes', greatest(0, 5 - v_n));
end $$;

-- avanzar_entrega ya no entrega: "en camino" → "entregado" pasa solo por el código.
do $$ declare d text;
begin
  d := pg_get_functiondef('public.avanzar_entrega(text,text)'::regprocedure);
  if position($q$v_sig := case v_p.estado when 'listo_reparto' then 'en_camino' when 'en_camino' then 'entregado' end;$q$ in d) = 0 then raise exception 'ancla de avanzar_entrega no encontrada'; end if;
  d := replace(d, $q$v_sig := case v_p.estado when 'listo_reparto' then 'en_camino' when 'en_camino' then 'entregado' end;$q$,
    $q$if v_p.estado = 'en_camino' then raise exception 'Para entregar, pedile al cliente el código de 4 dígitos' using errcode = 'P0001'; end if;
  v_sig := case v_p.estado when 'listo_reparto' then 'en_camino' end;$q$);
  execute d;
end $$;

-- Atención puede confirmar una entrega sin código (el cliente no lo encuentra, el teléfono se descargó…). Queda con motivo.
create or replace function public.ops_forzar_entrega(p_pedido text, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_p public.pedidos; v_motivo text := trim(coalesce(p_motivo, ''));
begin
  if not privado.puede_admin('live.intervene') then raise exception 'Sin permiso para intervenir pedidos' using errcode = '42501'; end if;
  if char_length(v_motivo) < 3 then raise exception 'Escribí el motivo' using errcode = '22023'; end if;
  select * into v_p from public.pedidos where id = p_pedido for update;
  if not found then raise exception 'No encontramos ese pedido' using errcode = 'P0002'; end if;
  if v_p.entrega <> 'envio' or v_p.estado <> 'en_camino' or v_p.repartidor_id is null then raise exception 'Solo se puede confirmar un envío que está en camino con repartidor' using errcode = 'P0001'; end if;
  update public.pedidos set estado = 'entregado', pago_estado = 'cobrado', actualizado_en = now() where id = p_pedido;
  insert into public.pedido_eventos (pedido_id, ocurrido_en, autor, texto) values (p_pedido, now(), 'Atención Tuki', 'Entregado (confirmado por Atención)');
  insert into public.auditoria_admin (autor_id, autor_rol, accion, detalle) values ((select auth.uid()), 'operador', 'forzar_entrega', jsonb_build_object('pedido', p_pedido, 'motivo', v_motivo));
  insert into ops.audit_logs (user_id, action, entity_type, entity_id, old_values, new_values)
  values ((select auth.uid()), 'force_delivery', 'public.pedidos', p_pedido, jsonb_build_object('estado', 'en_camino'), jsonb_build_object('estado', 'entregado', 'motivo', v_motivo));
end $$;

revoke all on function public.mi_codigo_entrega(text), public.entregar_con_codigo(text, text), public.ops_forzar_entrega(text, text) from public, anon;
grant execute on function public.mi_codigo_entrega(text), public.entregar_con_codigo(text, text), public.ops_forzar_entrega(text, text) to authenticated;
