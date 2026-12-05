-- Portal de Comercio: resumen, historial de pedidos y reportes. Solo lectura, por local, con permiso del servidor.
create or replace function privado.puede_ver_local(p_local text) returns boolean
language sql stable security definer set search_path = '' as $$
  select privado.es_staff(p_local) or privado.es_operador();
$$;
revoke all on function privado.puede_ver_local(text) from public, anon, authenticated;

-- Cifras de un rango de días (hora de Rafaela). Ventas = importe de productos (sin envío ni propina).
create or replace function privado.metricas_local(p_local text, p_desde date, p_hasta date) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'pedidos', count(*) filter (where estado <> 'cancelado'),
    'ventas_centavos', coalesce(sum(comida_centavos) filter (where estado <> 'cancelado'), 0),
    'ticket_centavos', coalesce(round(avg(comida_centavos) filter (where estado <> 'cancelado')), 0),
    'cancelados', count(*) filter (where estado = 'cancelado'),
    'envios', count(*) filter (where estado <> 'cancelado' and entrega = 'envio'),
    'retiros', count(*) filter (where estado <> 'cancelado' and entrega = 'retiro'),
    'demora_media_min', (select round(avg(extract(epoch from (x.actualizado_en - x.creado_en)) / 60)) from public.pedidos x
       where x.local_id = p_local and x.estado in ('entregado', 'retirado')
         and (x.creado_en at time zone 'America/Argentina/Buenos_Aires')::date between p_desde and p_hasta))
  from public.pedidos
  where local_id = p_local and (creado_en at time zone 'America/Argentina/Buenos_Aires')::date between p_desde and p_hasta;
$$;
revoke all on function privado.metricas_local(text, date, date) from public, anon, authenticated;

create or replace function public.comercio_resumen(p_local text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_hoy date := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
  v_horas jsonb;
begin
  if not privado.puede_ver_local(p_local) then raise exception 'No tenés acceso a este local' using errcode = '42501'; end if;
  select jsonb_agg(coalesce(c.n, 0) order by h.h) into v_horas
  from generate_series(0, 23) h(h)
  left join (select extract(hour from creado_en at time zone 'America/Argentina/Buenos_Aires')::int hora, count(*) n
             from public.pedidos where local_id = p_local and estado <> 'cancelado'
               and (creado_en at time zone 'America/Argentina/Buenos_Aires')::date = v_hoy group by 1) c on c.hora = h.h;
  return jsonb_build_object(
    'hoy', privado.metricas_local(p_local, v_hoy, v_hoy),
    'ayer', privado.metricas_local(p_local, v_hoy - 1, v_hoy - 1),
    'siete', privado.metricas_local(p_local, v_hoy - 6, v_hoy),
    'treinta', privado.metricas_local(p_local, v_hoy - 29, v_hoy),
    'por_hora_hoy', v_horas,
    'alertas', (select jsonb_build_object(
        'cancelados_hoy', count(*) filter (where estado = 'cancelado' and (creado_en at time zone 'America/Argentina/Buenos_Aires')::date = v_hoy),
        'activos', count(*) filter (where estado in ('confirmado','preparacion','listo_reparto','listo_retiro','en_camino')),
        'sin_aceptar', count(*) filter (where estado = 'confirmado' and creado_en < now() - interval '5 minutes'),
        'con_demora', count(*) filter (where estado in ('confirmado','preparacion','listo_reparto','listo_retiro','en_camino') and creado_en < now() - make_interval(mins => demora_max_min)),
        'reclamos_abiertos', (select count(*) from public.casos c join public.pedidos x on x.id = c.pedido_id where x.local_id = p_local and c.estado <> 'resuelto'))
      from public.pedidos where local_id = p_local));
end $$;

create or replace function public.comercio_pedidos(p_local text, p_desde date, p_hasta date, p_grupo text default 'todos', p_busqueda text default null, p_pagina integer default 0, p_tamano integer default 25)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_tam int := least(greatest(coalesce(p_tamano, 25), 1), 50); v_pag int := greatest(coalesce(p_pagina, 0), 0); v_q text := nullif(trim(coalesce(p_busqueda, '')), '');
begin
  if not privado.puede_ver_local(p_local) then raise exception 'No tenés acceso a este local' using errcode = '42501'; end if;
  if p_desde is null or p_hasta is null or p_hasta < p_desde then raise exception 'Revisá el rango de fechas' using errcode = '22023'; end if;
  if p_hasta - p_desde > 365 then raise exception 'El rango máximo es de un año' using errcode = '22023'; end if;
  return (
    with f as (
      select p.*, count(*) over () as total_filas,
        array_remove(array[
          case when p.estado = 'cancelado' then 'cancelado' end,
          case when p.estado in ('confirmado','preparacion','listo_reparto','listo_retiro','en_camino') and p.creado_en < now() - make_interval(mins => p.demora_max_min) then 'demora'
               when p.estado in ('entregado','retirado') and p.actualizado_en - p.creado_en > make_interval(mins => p.demora_max_min) then 'demora' end,
          case when exists (select 1 from public.casos c where c.pedido_id = p.id) then 'reclamo' end], null) as problemas
      from public.pedidos p
      where p.local_id = p_local
        and (p.creado_en at time zone 'America/Argentina/Buenos_Aires')::date between p_desde and p_hasta
        and (p_grupo is null or p_grupo = 'todos'
             or (p_grupo = 'activos' and p.estado in ('confirmado','preparacion','listo_reparto','listo_retiro','en_camino'))
             or (p_grupo = 'entregados' and p.estado in ('entregado','retirado'))
             or (p_grupo = 'cancelados' and p.estado = 'cancelado'))
        and (v_q is null or p.id ilike '%' || v_q || '%')
      order by p.creado_en desc limit v_tam offset v_pag * v_tam)
    select jsonb_build_object('total', coalesce(max(total_filas), 0), 'filas', coalesce(jsonb_agg(jsonb_build_object(
      'id', id, 'estado', estado, 'entrega', entrega, 'creado_en', creado_en, 'comida_centavos', comida_centavos, 'total_centavos', total_centavos, 'problemas', to_jsonb(problemas)) order by creado_en desc), '[]'::jsonb)) from f);
end $$;

create or replace function public.comercio_reporte(p_local text, p_desde date, p_hasta date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_dias int; v_ant_hasta date; v_ant_desde date;
begin
  if not privado.puede_ver_local(p_local) then raise exception 'No tenés acceso a este local' using errcode = '42501'; end if;
  if p_desde is null or p_hasta is null or p_hasta < p_desde then raise exception 'Revisá el rango de fechas' using errcode = '22023'; end if;
  v_dias := p_hasta - p_desde + 1;
  if v_dias > 366 then raise exception 'El rango máximo es de un año' using errcode = '22023'; end if;
  v_ant_hasta := p_desde - 1; v_ant_desde := p_desde - v_dias;
  return jsonb_build_object(
    'dias', v_dias,
    'actual', privado.metricas_local(p_local, p_desde, p_hasta),
    'anterior', privado.metricas_local(p_local, v_ant_desde, v_ant_hasta),
    'anterior_desde', v_ant_desde, 'anterior_hasta', v_ant_hasta,
    'serie', (select jsonb_agg(jsonb_build_object('dia', d.d, 'pedidos', coalesce(s.n, 0), 'ventas_centavos', coalesce(s.v, 0)) order by d.d)
      from generate_series(p_desde, p_hasta, interval '1 day') d(d)
      left join (select (creado_en at time zone 'America/Argentina/Buenos_Aires')::date dia, count(*) n, sum(comida_centavos) v
                 from public.pedidos where local_id = p_local and estado <> 'cancelado'
                   and (creado_en at time zone 'America/Argentina/Buenos_Aires')::date between p_desde and p_hasta group by 1) s on s.dia = d.d::date));
end $$;

revoke all on function public.comercio_resumen(text), public.comercio_pedidos(text, date, date, text, text, integer, integer), public.comercio_reporte(text, date, date) from public, anon;
grant execute on function public.comercio_resumen(text), public.comercio_pedidos(text, date, date, text, text, integer, integer), public.comercio_reporte(text, date, date) to authenticated;
