-- Operación en vivo: ubicación de repartidores, instantánea para el mapa y reasignación con auditoría.

-- Permiso efectivo: staff con el permiso, o un operador histórico sin fila en ops.staff (ya tenía acceso total).
create or replace function privado.puede_admin(p text) returns boolean
language sql stable security definer set search_path = '' as $$
  select ops.has_permission(p)
      or (privado.es_operador() and not exists (select 1 from ops.staff s where s.user_id = (select auth.uid())));
$$;
revoke all on function privado.puede_admin(text) from public, anon, authenticated;

-- Perfil operativo de cada repartidor aprobado (vehículo, tope de efectivo, calificación).
create or replace function ops.tg_rider_profile() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.estado = 'aprobado' then
    insert into ops.rider_profiles (rider_id, vehicle)
    values (new.usuario_id, case new.vehiculo when 'bicicleta' then 'bicycle' when 'moto' then 'motorcycle' when 'auto' then 'car' else 'on_foot' end::ops.vehicle_type)
    on conflict (rider_id) do nothing;
  end if;
  return null;
end $$;
create trigger repartidores_perfil_ops after insert or update of estado on public.repartidores for each row execute function ops.tg_rider_profile();

insert into ops.rider_profiles (rider_id, vehicle)
select usuario_id, case vehiculo when 'bicicleta' then 'bicycle' when 'moto' then 'motorcycle' when 'auto' then 'car' else 'on_foot' end::ops.vehicle_type
from public.repartidores where estado = 'aprobado' on conflict do nothing;

-- El repartidor informa su posición. Solo se guarda mientras está disponible o con una entrega activa.
create or replace function public.reportar_ubicacion(p_lat double precision, p_lng double precision, p_precision real default null, p_rumbo integer default null, p_velocidad real default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_disp boolean; v_activo text; v_pres ops.rider_presence; v_prev ops.rider_positions; v_loc extensions.geography;
  v_parado timestamptz;
begin
  if v_uid is null then raise exception 'Iniciá sesión' using errcode = '42501'; end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'Ubicación inválida' using errcode = '22023';
  end if;
  select disponible into v_disp from public.repartidores where usuario_id = v_uid and estado = 'aprobado';
  if not found then raise exception 'Solo repartidores aprobados' using errcode = '42501'; end if;
  insert into ops.rider_profiles (rider_id, vehicle) select usuario_id, case vehiculo when 'bicicleta' then 'bicycle' when 'moto' then 'motorcycle' when 'auto' then 'car' else 'on_foot' end::ops.vehicle_type
    from public.repartidores where usuario_id = v_uid on conflict (rider_id) do nothing;
  select id into v_activo from public.pedidos where repartidor_id = v_uid and estado in ('preparacion','listo_reparto','en_camino') order by tomado_en desc limit 1;
  v_pres := case when v_activo is not null then 'online_busy' when v_disp then 'online_free' else 'offline' end;
  if v_pres = 'offline' then
    update ops.rider_positions set presence = 'offline', location = null, stopped_since = null, updated_at = now() where rider_id = v_uid;
    return;
  end if;
  v_loc := extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography;
  select * into v_prev from ops.rider_positions where rider_id = v_uid;
  v_parado := case
    when p_velocidad is not null and p_velocidad < 0.5 then coalesce(v_prev.stopped_since, now())
    when p_velocidad is null and v_prev.location is not null and extensions.st_distance(v_prev.location, v_loc) < 25 then coalesce(v_prev.stopped_since, now())
    else null end;
  insert into ops.rider_positions (rider_id, presence, location, heading, speed_mps, accuracy_m, stopped_since, updated_at)
  values (v_uid, v_pres, v_loc, case when p_rumbo is null then null else least(greatest(p_rumbo, 0), 359) end, p_velocidad, p_precision, v_parado, now())
  on conflict (rider_id) do update set presence = excluded.presence, location = excluded.location, heading = excluded.heading,
    speed_mps = excluded.speed_mps, accuracy_m = excluded.accuracy_m, stopped_since = excluded.stopped_since, updated_at = now();
  if v_activo is not null and not exists (select 1 from ops.rider_route_points where order_id = v_activo and recorded_at > now() - interval '15 seconds') then
    insert into ops.rider_route_points (order_id, rider_id, location) values (v_activo, v_uid, v_loc);
  end if;
end $$;

create or replace function public.dejar_de_compartir_ubicacion() returns void language sql security definer set search_path = '' as $$
  update ops.rider_positions set presence = 'offline', location = null, stopped_since = null, updated_at = now() where rider_id = (select auth.uid());
$$;

-- Instantánea para el mapa y las excepciones. Una sola consulta, solo para quien tenga live.view.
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
    'repartidores_aprobados', (select count(*) from public.repartidores where estado = 'aprobado'),
    'fuegos', coalesce((select jsonb_agg(jsonb_build_object('tipo', e.kind, 'gravedad', e.severity, 'entidad', e.entity_type, 'id', e.entity_id, 'desde', e.since, 'minutos', e.minutes) order by e.minutes desc)
      from ops.v_live_exceptions e), '[]'::jsonb)
  ) into v_res;
  return v_res;
end $$;

-- Reasignar la entrega de un pedido a otro repartidor aprobado. Deja constancia en el pedido y en la auditoría.
create or replace function public.ops_reasignar_repartidor(p_pedido text, p_repartidor uuid, p_motivo text) returns public.pedidos
language plpgsql security definer set search_path = '' as $$
declare v_p public.pedidos; v_ant uuid; v_activas int;
begin
  if not privado.puede_admin('live.intervene') then raise exception 'Sin permiso para intervenir pedidos' using errcode = '42501'; end if;
  if p_motivo is null or char_length(trim(p_motivo)) < 3 then raise exception 'Escribí el motivo de la reasignación' using errcode = '22023'; end if;
  if not exists (select 1 from public.repartidores where usuario_id = p_repartidor and estado = 'aprobado') then
    raise exception 'Ese repartidor no está aprobado' using errcode = 'P0001';
  end if;
  select count(*) into v_activas from public.pedidos where repartidor_id = p_repartidor and estado in ('preparacion','listo_reparto','en_camino') and id <> p_pedido;
  if v_activas >= 3 then raise exception 'Ese repartidor ya tiene 3 entregas en curso' using errcode = 'P0001'; end if;
  select repartidor_id into v_ant from public.pedidos where id = p_pedido for update;
  update public.pedidos set repartidor_id = p_repartidor, tomado_en = now(), actualizado_en = now()
  where id = p_pedido and entrega = 'envio' and estado in ('confirmado','preparacion','listo_reparto','en_camino')
  returning * into v_p;
  if not found then raise exception 'Ese pedido no se puede reasignar' using errcode = 'P0001'; end if;
  insert into public.pedido_eventos (pedido_id, ocurrido_en, autor, texto) values (v_p.id, now(), 'Atención Tuki', 'Cambiamos el repartidor de tu pedido');
  insert into public.auditoria_admin (autor_id, autor_rol, accion, detalle)
  values ((select auth.uid()), 'operador', 'reasignar_repartidor', jsonb_build_object('pedido', p_pedido, 'antes', v_ant, 'despues', p_repartidor, 'motivo', trim(p_motivo)));
  insert into ops.audit_logs (user_id, action, entity_type, entity_id, old_values, new_values)
  values ((select auth.uid()), 'reassign_rider', 'public.pedidos', p_pedido, jsonb_build_object('repartidor_id', v_ant), jsonb_build_object('repartidor_id', p_repartidor, 'motivo', trim(p_motivo)));
  return v_p;
end $$;

revoke all on function public.reportar_ubicacion(double precision, double precision, real, integer, real), public.dejar_de_compartir_ubicacion(),
  public.ops_live_snapshot(), public.ops_reasignar_repartidor(text, uuid, text) from public, anon;
grant execute on function public.reportar_ubicacion(double precision, double precision, real, integer, real), public.dejar_de_compartir_ubicacion(),
  public.ops_live_snapshot(), public.ops_reasignar_repartidor(text, uuid, text) to authenticated;
