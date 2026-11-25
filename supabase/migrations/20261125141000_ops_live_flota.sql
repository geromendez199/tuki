-- La instantánea suma la flota aprobada (disponibilidad y entregas en curso) para elegir a quién reasignar.
create or replace function public.ops_live_snapshot() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_res jsonb;
begin
  if not privado.puede_admin('live.view') then raise exception 'Sin permiso' using errcode = '42501'; end if;
  select jsonb_build_object(
    'generado', now(),
    'pedidos', coalesce((select jsonb_agg(jsonb_build_object(
        'id', p.id, 'estado', p.estado, 'entrega', p.entrega, 'barrio', p.barrio, 'local_id', p.local_id, 'local_nombre', l.nombre,
        'lat', l.lat, 'lng', l.lng, 'cliente_lat', extensions.st_y(p.customer_location::extensions.geometry), 'cliente_lng', extensions.st_x(p.customer_location::extensions.geometry),
        'repartidor_id', p.repartidor_id, 'desde', s.since, 'total_centavos', p.total_centavos) order by s.since)
      from public.pedidos p join public.locales l on l.id = p.local_id join ops.v_order_state_since s on s.order_id = p.id), '[]'::jsonb),
    'repartidores', coalesce((select jsonb_agg(jsonb_build_object(
        'id', rp.rider_id, 'nombre', r.nombre, 'vehiculo', r.vehiculo, 'presencia', rp.presence,
        'lat', extensions.st_y(rp.location::extensions.geometry), 'lng', extensions.st_x(rp.location::extensions.geometry),
        'actualizado', rp.updated_at, 'parado_desde', rp.stopped_since))
      from ops.rider_positions rp join public.repartidores r on r.usuario_id = rp.rider_id
      where rp.presence <> 'offline' and rp.location is not null and rp.updated_at > now() - interval '5 minutes'), '[]'::jsonb),
    'flota', coalesce((select jsonb_agg(jsonb_build_object('id', r.usuario_id, 'nombre', r.nombre, 'vehiculo', r.vehiculo, 'disponible', r.disponible,
        'activas', (select count(*) from public.pedidos p where p.repartidor_id = r.usuario_id and p.estado in ('preparacion','listo_reparto','en_camino'))) order by r.nombre)
      from public.repartidores r where r.estado = 'aprobado'), '[]'::jsonb),
    'fuegos', coalesce((select jsonb_agg(jsonb_build_object('tipo', e.kind, 'gravedad', e.severity, 'entidad', e.entity_type, 'id', e.entity_id, 'desde', e.since, 'minutos', e.minutes) order by e.minutes desc)
      from ops.v_live_exceptions e), '[]'::jsonb)
  ) into v_res;
  return v_res;
end $$;
