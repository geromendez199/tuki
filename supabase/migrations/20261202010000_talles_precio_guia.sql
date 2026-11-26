-- Talles con precio propio: en el catálogo de Red Sport el mismo producto cambia de precio según el talle.
-- precios_talle: talle -> centavos (si no hay entrada, vale precio_centavos). talles_agotados: talles sin stock.
-- guia_talles: tabla de talles del local (columnas y filas), se muestra junto al selector. Opcional.
alter table public.menu_items add column if not exists precios_talle jsonb not null default '{}'::jsonb;
alter table public.menu_items add column if not exists talles_agotados text[] not null default '{}';
alter table public.locales add column if not exists guia_talles jsonb;

create or replace function public.precio_talle(p public.menu_items, p_talle text) returns integer
language sql immutable set search_path = '' as $$
  select coalesce(nullif(p.precios_talle ->> nullif(trim(coalesce(p_talle, '')), ''), '')::integer, p.precio_centavos);
$$;

create or replace function public.catalogo_locales() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(x) order by x.nombre), '[]'::jsonb) from (
    select l.id, l.nombre, l.rubro, l.barrio, l.referencia, l.ficticio, l.envio_propio, l.barrios_envio, l.envio_centavos,
           l.demora_min_min, l.demora_max_min, l.punto_retiro, l.horario, l.pausado_hasta, l.fuente, l.verificado_el,
           l.lat, l.lng, l.logo_url, l.contactos, l.guia_talles,
           (select count(*) from public.menu_items m where m.local_id = l.id) as productos_total,
           (select m.imagen_url from public.menu_items m
              where m.local_id = l.id and m.disponible and m.imagen_url is not null
              order by m.precio_centavos, m.nombre limit 1) as foto_destacada,
           coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'nombre', s.nombre, 'descripcion', s.descripcion,
                                                          'duracion_min', s.duracion_min, 'precio_centavos', s.precio_centavos,
                                                          'activo', s.activo))
                       from public.servicios s where s.local_id = l.id), '[]'::jsonb) as servicios
      from public.locales l
  ) x;
$$;

create or replace function public.menu_de_local(
  p_local text, p_categoria text default null, p_texto text default null,
  p_vegetariano boolean default false, p_desde integer default 0, p_limite integer default 24
) returns jsonb language sql stable security invoker set search_path = '' as $$
  with f as (
    select m.* from public.menu_items m
    where m.local_id = p_local
      and (p_categoria is null or m.categoria = p_categoria or starts_with(m.categoria, p_categoria || ' › '))
      and (not coalesce(p_vegetariano, false) or m.vegetariano)
      and (nullif(trim(coalesce(p_texto, '')), '') is null
           or m.nombre ilike '%' || trim(p_texto) || '%'
           or m.descripcion ilike '%' || trim(p_texto) || '%')
  )
  select jsonb_build_object(
    'total', (select count(*) from f),
    'items', coalesce((
      select jsonb_agg(to_jsonb(x))
      from (
        select id, local_id, nombre, descripcion, precio_centavos, vegetariano, porciones, disponible, imagen_url, categoria,
               talles, precios_talle, talles_agotados
        from f order by precio_centavos, nombre
        offset greatest(p_desde, 0) limit least(greatest(p_limite, 1), 60)
      ) x
    ), '[]'::jsonb)
  );
$$;

create or replace function public.productos_por_id(p_ids text[]) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from (
    select id, local_id, nombre, descripcion, precio_centavos, vegetariano, porciones, disponible, imagen_url, categoria,
           talles, precios_talle, talles_agotados
    from public.menu_items where id = any (p_ids)
  ) x;
$$;

create or replace function public.buscar_productos(p_texto text, p_limite integer default 60) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from (
    select m.id, m.local_id, m.nombre, m.descripcion, m.precio_centavos, m.vegetariano, m.porciones, m.disponible,
           m.imagen_url, m.categoria, m.talles, m.precios_talle, m.talles_agotados
    from public.menu_items m
    where length(trim(coalesce(p_texto, ''))) >= 2
      and (m.nombre ilike '%' || trim(p_texto) || '%' or m.descripcion ilike '%' || trim(p_texto) || '%')
    order by m.nombre
    limit least(greatest(p_limite, 1), 100)
  ) x;
$$;

-- crear_pedido: el precio de cada línea sale del talle elegido; un talle agotado no se puede pedir.
do $$ declare d text;
begin
  d := pg_get_functiondef('public.crear_pedido(text,text,jsonb,text,text,text,text,integer,text)'::regprocedure);

  if position($q$    if coalesce(cardinality(v_item.talles), 0) > 0 then$q$ in d) = 0
     or position($q$    v_comida := v_comida + v_item.precio_centavos * v_cant;$q$ in d) = 0
     or position($q$(l ->> 'cantidad')::integer, m.precio_centavos,$q$ in d) = 0
     or position($q$m.precio_centavos * (l ->> 'cantidad')::integer, nullif(trim(coalesce(l ->> 'talle', '')), '')$q$ in d) = 0 then
    raise exception 'anclas de crear_pedido (precio por talle) no encontradas';
  end if;

  d := replace(d,
    $q$    if coalesce(cardinality(v_item.talles), 0) > 0 then$q$,
    $q$    if trim(coalesce(v_linea ->> 'talle', '')) = any (coalesce(v_item.talles_agotados, '{}'::text[])) then
      raise exception '% no tiene stock en talle %', v_item.nombre, v_linea ->> 'talle' using errcode = 'P0001';
    end if;
    if coalesce(cardinality(v_item.talles), 0) > 0 then$q$);

  d := replace(d,
    $q$    v_comida := v_comida + v_item.precio_centavos * v_cant;$q$,
    $q$    v_comida := v_comida + public.precio_talle(v_item, v_linea ->> 'talle') * v_cant;$q$);

  d := replace(d,
    $q$(l ->> 'cantidad')::integer, m.precio_centavos,$q$,
    $q$(l ->> 'cantidad')::integer, public.precio_talle(m, l ->> 'talle'),$q$);

  d := replace(d,
    $q$m.precio_centavos * (l ->> 'cantidad')::integer, nullif(trim(coalesce(l ->> 'talle', '')), '')$q$,
    $q$public.precio_talle(m, l ->> 'talle') * (l ->> 'cantidad')::integer, nullif(trim(coalesce(l ->> 'talle', '')), '')$q$);

  execute d;
end $$;

grant execute on function public.precio_talle(public.menu_items, text) to anon, authenticated;
