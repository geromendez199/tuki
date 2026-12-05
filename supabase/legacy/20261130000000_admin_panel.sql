-- Panel de administración: lecturas agregadas y listados para Atención. Solo operadores (es_operador()).
create or replace function public.admin_resumen()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v jsonb;
begin
  if not privado.es_operador() then raise exception 'Solo Atención' using errcode = '42501'; end if;
  select jsonb_build_object(
    'pedidos_hoy', (select count(*) from public.pedidos where creado_en >= date_trunc('day', now() at time zone 'America/Argentina/Buenos_Aires') at time zone 'America/Argentina/Buenos_Aires'),
    'ventas_hoy_centavos', (select coalesce(sum(total_centavos),0) from public.pedidos where creado_en >= date_trunc('day', now() at time zone 'America/Argentina/Buenos_Aires') at time zone 'America/Argentina/Buenos_Aires' and estado <> 'cancelado'),
    'pedidos_activos', (select count(*) from public.pedidos where estado in ('confirmado','preparacion','listo_reparto','en_camino','listo_retiro')),
    'pedidos_sin_repartidor', (select count(*) from public.pedidos where entrega='envio' and repartidor_id is null and estado in ('preparacion','listo_reparto')),
    'reclamos_abiertos', (select count(*) from public.casos where estado not in ('resuelto','cerrado')),
    'altas_pendientes', (select count(*) from public.solicitudes_alta where estado in ('pendiente','documentos_recibidos')),
    'repartidores_pendientes', (select count(*) from public.repartidores where estado = 'pendiente'),
    'repartidores_disponibles', (select count(*) from public.repartidores where estado = 'aprobado' and disponible),
    'locales', (select count(*) from public.locales where not ficticio),
    'locales_prueba', (select count(*) from public.locales where ficticio)
  ) into v;
  return v;
end; $$;

create or replace function public.admin_pedidos(p_grupo text default 'activos', p_limite int default 50)
returns table (id text, local_nombre text, estado text, entrega text, barrio text, total_centavos integer, repartidor_asignado boolean, creado_en timestamptz, actualizado_en timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.es_operador() then raise exception 'Solo Atención' using errcode = '42501'; end if;
  return query
    select p.id, l.nombre, p.estado, p.entrega, p.barrio, p.total_centavos, p.repartidor_id is not null, p.creado_en, p.actualizado_en
    from public.pedidos p join public.locales l on l.id = p.local_id
    where case p_grupo
            when 'activos' then p.estado in ('confirmado','preparacion','listo_reparto','en_camino','listo_retiro')
            when 'hoy' then p.creado_en >= date_trunc('day', now() at time zone 'America/Argentina/Buenos_Aires') at time zone 'America/Argentina/Buenos_Aires'
            else true end
    order by p.creado_en desc
    limit least(greatest(p_limite,1),100);
end; $$;

create or replace function public.admin_auditoria(p_limite int default 50)
returns table (id bigint, autor_rol text, accion text, detalle jsonb, creado_en timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.es_operador() then raise exception 'Solo Atención' using errcode = '42501'; end if;
  return query select a.id, a.autor_rol, a.accion, a.detalle, a.creado_en from public.auditoria_admin a
    order by a.creado_en desc limit least(greatest(p_limite,1),100);
end; $$;

create or replace function public.admin_reclamos(p_limite int default 50)
returns table (id text, pedido_id text, local_nombre text, motivo text, estado text, creado_en timestamptz, actualizado_en timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.es_operador() then raise exception 'Solo Atención' using errcode = '42501'; end if;
  return query select c.id, c.pedido_id, l.nombre, c.motivo, c.estado, c.creado_en, c.actualizado_en
    from public.casos c join public.pedidos p on p.id = c.pedido_id join public.locales l on l.id = p.local_id
    where c.estado not in ('resuelto','cerrado')
    order by c.creado_en desc limit least(greatest(p_limite,1),100);
end; $$;

do $$ declare f text; begin
  foreach f in array array['admin_resumen()','admin_pedidos(text,integer)','admin_auditoria(integer)','admin_reclamos(integer)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
