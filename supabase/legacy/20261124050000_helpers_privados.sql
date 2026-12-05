-- Las funciones auxiliares de permisos no deben ser invocables por la API REST.
-- Se copian a un esquema no expuesto (privado) para las políticas, y se retira EXECUTE de las públicas.
-- Las RPC son security definer: siguen llamando a public.es_* con los privilegios del dueño.
create schema if not exists privado;
revoke all on schema privado from public, anon;
grant usage on schema privado to authenticated;

create or replace function privado.es_operador()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.operadores o where o.user_id = (select auth.uid()));
$$;

create or replace function privado.es_staff(p_local_id text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.miembros_local m
    where m.user_id = (select auth.uid()) and m.local_id = p_local_id
  );
$$;

create or replace function privado.puede_ver_pedido(p_pedido_id text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.pedidos p
    where p.id = p_pedido_id
      and (p.cliente_id = (select auth.uid()) or privado.es_staff(p.local_id) or privado.es_operador())
  );
$$;

create or replace function privado.puede_ver_caso(p_caso_id text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.casos c
    join public.pedidos p on p.id = c.pedido_id
    where c.id = p_caso_id
      and (c.cliente_id = (select auth.uid()) or privado.es_operador() or privado.es_staff(p.local_id))
  );
$$;

revoke execute on all functions in schema privado from public, anon;
grant execute on all functions in schema privado to authenticated;

drop policy if exists "pedidos visibles" on public.pedidos;
create policy "pedidos visibles" on public.pedidos for select to authenticated
  using (cliente_id = (select auth.uid()) or privado.es_staff(local_id) or privado.es_operador());
drop policy if exists "lineas visibles" on public.pedido_lineas;
create policy "lineas visibles" on public.pedido_lineas for select to authenticated
  using (privado.puede_ver_pedido(pedido_id));
drop policy if exists "eventos de pedido visibles" on public.pedido_eventos;
create policy "eventos de pedido visibles" on public.pedido_eventos for select to authenticated
  using (privado.puede_ver_pedido(pedido_id));
drop policy if exists "casos visibles" on public.casos;
create policy "casos visibles" on public.casos for select to authenticated
  using (privado.puede_ver_caso(id));
drop policy if exists "items de caso visibles" on public.caso_items;
create policy "items de caso visibles" on public.caso_items for select to authenticated
  using (privado.puede_ver_caso(caso_id));
drop policy if exists "eventos de caso visibles" on public.caso_eventos;
create policy "eventos de caso visibles" on public.caso_eventos for select to authenticated
  using (privado.puede_ver_caso(caso_id));
drop policy if exists "solicitudes propias" on public.solicitudes_alta;
create policy "solicitudes propias" on public.solicitudes_alta for select to authenticated
  using (solicitante_id = (select auth.uid()) or privado.es_operador());

revoke execute on function
  public.es_operador(), public.es_staff(text), public.puede_ver_pedido(text), public.puede_ver_caso(text),
  public.formato_pesos(integer), public.ahora_rafaela(), public.etiqueta_estado_pedido(text)
from authenticated;
