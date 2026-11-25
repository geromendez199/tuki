-- Estado "cancelado" de pedido y cancelación desde Atención con motivo y responsable.
alter table public.pedidos drop constraint pedidos_estado_check;
alter table public.pedidos add constraint pedidos_estado_check
  check (estado = any (array['confirmado','preparacion','listo_reparto','en_camino','entregado','listo_retiro','retirado','cancelado']));

create or replace function public.etiqueta_estado_pedido(p_estado text) returns text language sql immutable set search_path = '' as $$
  select case p_estado when 'confirmado' then 'Pedido confirmado' when 'preparacion' then 'En preparación' when 'listo_reparto' then 'Listo, esperando repartidor'
    when 'en_camino' then 'En camino' when 'entregado' then 'Entregado' when 'listo_retiro' then 'Listo para retirar' when 'retirado' then 'Retirado'
    when 'cancelado' then 'Pedido cancelado' else p_estado end;
$$;

-- Cancela un pedido que todavía no llegó al cliente. Deja el motivo y el responsable (base de las métricas de falla)
-- y avisa al cliente en la línea de tiempo del pedido. El pago es en efectivo y se cobra al entregar: no hay dinero que devolver.
create or replace function public.ops_cancelar_pedido(p_pedido text, p_motivo text, p_responsable text, p_nota text default null) returns public.pedidos
language plpgsql security definer set search_path = '' as $$
declare v_p public.pedidos; v_ant text; v_texto text; v_nota text := nullif(trim(coalesce(p_nota, '')), '');
begin
  if not privado.puede_admin('orders.cancel') then raise exception 'Sin permiso para cancelar pedidos' using errcode = '42501'; end if;
  if p_motivo is null or p_motivo not in ('merchant_rejected','merchant_closed','no_rider','rider_unreachable','customer_request','platform_error','fraud','other') then
    raise exception 'Elegí el motivo de la cancelación' using errcode = '22023';
  end if;
  if p_responsable is null or p_responsable not in ('merchant','rider','customer','platform') then
    raise exception 'Indicá quién fue el responsable' using errcode = '22023';
  end if;
  if v_nota is not null and char_length(v_nota) > 500 then raise exception 'La nota puede tener hasta 500 caracteres' using errcode = '22023'; end if;
  if p_motivo = 'other' and v_nota is null then raise exception 'Con "otro motivo" escribí una nota' using errcode = '22023'; end if;
  select * into v_p from public.pedidos where id = p_pedido for update;
  if not found then raise exception 'No encontramos ese pedido' using errcode = 'P0002'; end if;
  v_ant := v_p.estado;
  if v_ant not in ('confirmado','preparacion','listo_reparto','listo_retiro','en_camino') then
    raise exception 'Ese pedido ya terminó o ya estaba cancelado' using errcode = 'P0001';
  end if;
  update public.pedidos set estado = 'cancelado', actualizado_en = now() where id = p_pedido returning * into v_p;
  insert into ops.order_cancellations (order_id, reason_code, fault, note, cancelled_by)
  values (p_pedido, p_motivo, p_responsable::ops.cancel_fault, v_nota, (select auth.uid()));
  v_texto := case p_motivo
    when 'merchant_rejected' then 'El comercio no pudo tomar tu pedido'
    when 'merchant_closed' then 'El comercio está cerrado'
    when 'no_rider' then 'No encontramos quién lo lleve'
    when 'rider_unreachable' then 'No pudimos completar la entrega'
    when 'customer_request' then 'Lo cancelamos a pedido tuyo'
    when 'platform_error' then 'Hubo un problema de nuestro lado'
    else 'Tuvimos que cancelarlo' end;
  insert into public.pedido_eventos (pedido_id, ocurrido_en, autor, texto)
  values (p_pedido, now(), 'Atención Tuki', 'Cancelamos tu pedido: ' || v_texto || '. No se cobró nada.');
  insert into public.auditoria_admin (autor_id, autor_rol, accion, detalle)
  values ((select auth.uid()), 'operador', 'cancelar_pedido', jsonb_build_object('pedido', p_pedido, 'estado_anterior', v_ant, 'motivo', p_motivo, 'responsable', p_responsable));
  insert into ops.audit_logs (user_id, action, entity_type, entity_id, old_values, new_values)
  values ((select auth.uid()), 'cancel_order', 'public.pedidos', p_pedido, jsonb_build_object('estado', v_ant),
          jsonb_build_object('estado', 'cancelado', 'motivo', p_motivo, 'responsable', p_responsable, 'nota', v_nota));
  return v_p;
end $$;

revoke all on function public.ops_cancelar_pedido(text, text, text, text) from public, anon;
grant execute on function public.ops_cancelar_pedido(text, text, text, text) to authenticated;

-- El repartidor no puede avanzar un pedido cancelado.
create or replace function public.avanzar_entrega(p_pedido_id text, p_desde text) returns public.pedidos
language plpgsql security definer set search_path = '' as $$
declare v_p public.pedidos; v_sig text;
begin
  select * into v_p from public.pedidos where id = p_pedido_id for update;
  if not found or v_p.repartidor_id is distinct from (select auth.uid()) then raise exception 'Esta entrega no es tuya' using errcode = '42501'; end if;
  if v_p.estado = 'cancelado' then raise exception 'Atención canceló este pedido' using errcode = 'P0001'; end if;
  if v_p.estado <> p_desde then return v_p; end if;
  v_sig := case v_p.estado when 'listo_reparto' then 'en_camino' when 'en_camino' then 'entregado' end;
  if v_sig is null then raise exception 'El comercio todavía no la tiene lista' using errcode = 'P0001'; end if;
  update public.pedidos set estado = v_sig, pago_estado = case when v_sig = 'entregado' then 'cobrado' else pago_estado end, actualizado_en = now() where id = v_p.id returning * into v_p;
  insert into public.pedido_eventos (pedido_id, ocurrido_en, autor, texto) values (v_p.id, now(), 'Repartidor', public.etiqueta_estado_pedido(v_sig));
  return v_p;
end; $$;
