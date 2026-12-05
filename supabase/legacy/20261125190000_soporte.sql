-- Soporte: el equipo con rol (no solo el operador histórico) puede atender reclamos. Vista 360° de un reclamo.

-- Cualquier integrante activo del equipo (staff) o un operador histórico.
create or replace function privado.es_equipo() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from ops.staff s where s.user_id = (select auth.uid()) and s.is_active) or privado.es_operador();
$$;
revoke all on function privado.es_equipo() from public, anon, authenticated;

-- Cambia el chequeo "es operador" de funciones existentes por el permiso que corresponde a cada rol.
do $$
declare
  r record;
  d text;
  v_nombre_viejo constant text := 'select nombre into v_nombre from public.operadores where user_id = (select auth.uid());';
  v_nombre_nuevo constant text := 'select coalesce((select nombre from public.operadores where user_id = (select auth.uid())), (select full_name from ops.staff where user_id = (select auth.uid()))) into v_nombre;';
begin
  for r in select * from (values
    ('public.tomar_caso(text)', 'if not public.es_operador() then', $q$if not privado.puede_admin('support.resolve') then$q$),
    ('public.aplicar_solucion(text)', 'if not public.es_operador() then', $q$if not privado.puede_admin('support.resolve') then$q$),
    ('public.registrar_reintegro(text,text)', 'if not public.es_operador() then', $q$if not privado.puede_admin('support.compensate') then$q$),
    ('public.confirmar_reposicion(text)', 'public.es_operador() or public.es_staff(v_local)', $q$privado.puede_admin('support.resolve') or public.es_staff(v_local)$q$),
    ('public.admin_reclamos(integer)', 'if not privado.es_operador() then', $q$if not privado.puede_admin('support.view') then$q$),
    ('public.admin_pedidos(text,integer)', 'if not privado.es_operador() then', $q$if not privado.puede_admin('live.view') then$q$),
    ('public.admin_resumen()', 'if not privado.es_operador() then', 'if not privado.es_equipo() then'),
    ('public.admin_semana()', 'if not privado.es_operador() then', 'if not privado.es_equipo() then')
  ) as x(firma, desde, hasta) loop
    d := pg_get_functiondef(r.firma::regprocedure);
    if position(r.desde in d) = 0 then raise exception 'ancla no encontrada en %', r.firma; end if;
    d := replace(d, r.desde, r.hasta);
    if position(v_nombre_viejo in d) > 0 then d := replace(d, v_nombre_viejo, v_nombre_nuevo); end if;
    execute d;
  end loop;
end $$;

-- Lista de reclamos con su antigüedad. Filtro: 'abiertos' (por defecto), 'resueltos' o 'todos'.
create or replace function public.ops_casos_lista(p_filtro text default 'abiertos') returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.puede_admin('support.view') then raise exception 'Sin permiso' using errcode = '42501'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', c.id, 'pedido', c.pedido_id, 'local', l.nombre, 'estado', c.estado, 'solicitud', c.solicitud, 'operador', c.operador_nombre,
      'creado', c.creado_en, 'minutos', round(extract(epoch from now() - c.creado_en) / 60),
      'repetido', (select count(*) from public.casos o where o.cliente_id = c.cliente_id and o.creado_en > now() - interval '30 days') >= 2) order by c.creado_en desc)
    from (select * from public.casos where case coalesce(p_filtro, 'abiertos') when 'abiertos' then estado <> 'resuelto' when 'resueltos' then estado = 'resuelto' else true end order by creado_en desc limit 100) c
    join public.pedidos p on p.id = c.pedido_id join public.locales l on l.id = p.local_id), '[]'::jsonb);
end $$;

-- Vista 360° de un reclamo: reclamo, pedido, tiempos exactos, repartidor, recorrido real y antecedentes del cliente.
create or replace function public.ops_caso_360(p_caso text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare c public.casos; p public.pedidos; l public.locales; r public.repartidores;
begin
  if not privado.puede_admin('support.view') then raise exception 'Sin permiso' using errcode = '42501'; end if;
  select * into c from public.casos where id = p_caso;
  if not found then return null; end if;
  select * into p from public.pedidos where id = c.pedido_id;
  select * into l from public.locales where id = p.local_id;
  select * into r from public.repartidores where usuario_id = p.repartidor_id;
  return jsonb_build_object(
    'caso', jsonb_build_object('id', c.id, 'estado', c.estado, 'solicitud', c.solicitud, 'explicacion', c.explicacion, 'operador', c.operador_nombre, 'solucion', c.solucion_tipo,
      'monto_centavos', c.solucion_monto_centavos, 'aplicada', c.solucion_aplicada_en, 'acreditada', c.solucion_acreditada_en, 'devuelto_por', c.solucion_devuelto_por, 'creado', c.creado_en),
    'items', coalesce((select jsonb_agg(jsonb_build_object('nombre', i.nombre, 'cantidad', i.cantidad, 'subtotal_centavos', i.subtotal_centavos)) from public.caso_items i where i.caso_id = c.id), '[]'::jsonb),
    'eventos', coalesce((select jsonb_agg(jsonb_build_object('en', e.ocurrido_en, 'autor', e.autor, 'texto', e.texto) order by e.ocurrido_en) from public.caso_eventos e where e.caso_id = c.id), '[]'::jsonb),
    'pedido', jsonb_build_object('id', p.id, 'estado', p.estado, 'entrega', p.entrega, 'barrio', p.barrio, 'direccion', p.direccion, 'local', l.nombre, 'local_lat', l.lat, 'local_lng', l.lng,
      'comida_centavos', p.comida_centavos, 'envio_centavos', p.envio_centavos, 'propina_centavos', p.propina_centavos, 'total_centavos', p.total_centavos,
      'pago_estado', p.pago_estado, 'creado', p.creado_en, 'tomado', p.tomado_en),
    'lineas', coalesce((select jsonb_agg(jsonb_build_object('nombre', pl.nombre, 'cantidad', pl.cantidad, 'subtotal_centavos', pl.subtotal_centavos)) from public.pedido_lineas pl where pl.pedido_id = p.id), '[]'::jsonb),
    'tiempos', coalesce((select jsonb_agg(jsonb_build_object('estado', s.to_status, 'en', s.changed_at) order by s.changed_at, s.id) from ops.order_status_log s where s.order_id = p.id), '[]'::jsonb),
    'repartidor', case when r.usuario_id is not null then jsonb_build_object('id', r.usuario_id, 'nombre', r.nombre, 'telefono', r.telefono, 'vehiculo', r.vehiculo) end,
    'ruta', coalesce((select jsonb_agg(jsonb_build_object('lat', extensions.st_y(rp.location::extensions.geometry), 'lng', extensions.st_x(rp.location::extensions.geometry), 'en', rp.recorded_at) order by rp.recorded_at)
      from (select * from ops.rider_route_points where order_id = p.id order by recorded_at limit 500) rp), '[]'::jsonb),
    'cliente', jsonb_build_object(
      'pedidos', (select count(*) from public.pedidos x where x.cliente_id = c.cliente_id),
      'reclamos_30d', (select count(*) from public.casos x where x.cliente_id = c.cliente_id and x.creado_en > now() - interval '30 days'),
      'anonima', coalesce((select u.is_anonymous from auth.users u where u.id = c.cliente_id), true),
      'otros', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'estado', x.estado, 'pedido', x.pedido_id, 'creado', x.creado_en) order by x.creado_en desc)
        from (select * from public.casos where cliente_id = c.cliente_id and id <> c.id order by creado_en desc limit 10) x), '[]'::jsonb)));
end $$;

revoke all on function public.ops_casos_lista(text), public.ops_caso_360(text) from public, anon;
grant execute on function public.ops_casos_lista(text), public.ops_caso_360(text) to authenticated;
