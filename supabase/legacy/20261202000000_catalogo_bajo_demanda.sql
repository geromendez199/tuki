-- Catálogo bajo demanda. La lista de locales ya no trae cartas: cada ficha pide sus productos por página,
-- la búsqueda va al servidor (índice trigram) y el carrito/plato/repetir piden solo los productos que usa.
-- Talles: un producto tiene una lista de talles (menu_items.talles); el talle elegido viaja en la línea del pedido.

create extension if not exists pg_trgm;

alter table public.menu_items add column if not exists talles text[] not null default '{}';
alter table public.pedido_lineas add column if not exists talle text;

create index if not exists menu_items_nombre_trgm on public.menu_items using gin (nombre gin_trgm_ops);
create index if not exists menu_items_descripcion_trgm on public.menu_items using gin (descripcion gin_trgm_ops);
create index if not exists menu_items_local_categoria_idx on public.menu_items (local_id, categoria);

-- Locales con datos livianos: sin cartas. Trae cantidad de productos, una foto y los turnos.
create or replace function public.catalogo_locales() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(x) order by x.nombre), '[]'::jsonb) from (
    select l.id, l.nombre, l.rubro, l.barrio, l.referencia, l.ficticio, l.envio_propio, l.barrios_envio, l.envio_centavos,
           l.demora_min_min, l.demora_max_min, l.punto_retiro, l.horario, l.pausado_hasta, l.fuente, l.verificado_el,
           l.lat, l.lng, l.logo_url, l.contactos,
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

-- Una página de la carta de un local. Categoría incluye sus subcategorías ("Bebidas" trae "Bebidas › Gaseosas").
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
        select id, local_id, nombre, descripcion, precio_centavos, vegetariano, porciones, disponible, imagen_url, categoria, talles
        from f order by precio_centavos, nombre
        offset greatest(p_desde, 0) limit least(greatest(p_limite, 1), 60)
      ) x
    ), '[]'::jsonb)
  );
$$;

-- Categorías de un local con cantidad de productos (para armar los filtros sin bajar la carta).
create or replace function public.categorias_de_local(p_local text) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('categoria', c.categoria, 'total', c.total, 'vegetarianos', c.veg) order by c.categoria), '[]'::jsonb)
  from (
    select m.categoria, count(*) as total, count(*) filter (where m.vegetariano) as veg
    from public.menu_items m
    where m.local_id = p_local and m.categoria is not null
    group by m.categoria
  ) c;
$$;

-- Productos puntuales por id: carrito, plato, pedido para repetir.
create or replace function public.productos_por_id(p_ids text[]) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from (
    select id, local_id, nombre, descripcion, precio_centavos, vegetariano, porciones, disponible, imagen_url, categoria, talles
    from public.menu_items where id = any (p_ids)
  ) x;
$$;

-- Búsqueda de productos en todos los locales. Devuelve solo lo que coincide.
create or replace function public.buscar_productos(p_texto text, p_limite integer default 60) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from (
    select m.id, m.local_id, m.nombre, m.descripcion, m.precio_centavos, m.vegetariano, m.porciones, m.disponible,
           m.imagen_url, m.categoria, m.talles
    from public.menu_items m
    where length(trim(coalesce(p_texto, ''))) >= 2
      and (m.nombre ilike '%' || trim(p_texto) || '%' or m.descripcion ilike '%' || trim(p_texto) || '%')
    order by m.nombre
    limit least(greatest(p_limite, 1), 100)
  ) x;
$$;

grant execute on function public.catalogo_locales(), public.menu_de_local(text, text, text, boolean, integer, integer),
  public.categorias_de_local(text), public.productos_por_id(text[]), public.buscar_productos(text, integer)
  to anon, authenticated;

-- crear_pedido: acepta talle por línea. Si el producto tiene talles, el talle es obligatorio y debe estar en la lista.
-- Un mismo producto puede pedirse en varios talles (una línea por producto y talle).
do $$ declare d text;
begin
  d := pg_get_functiondef('public.crear_pedido(text,text,jsonb,text,text,text,text,integer,text)'::regprocedure);

  if position($q$if (select count(distinct l ->> 'item_id') from jsonb_array_elements(p_lineas) l) <> jsonb_array_length(p_lineas) then$q$ in d) = 0
     or position($q$    v_comida := v_comida + v_item.precio_centavos * v_cant;$q$ in d) = 0
     or position($q$(pedido_id, item_id, nombre, cantidad, precio_centavos, subtotal_centavos)$q$ in d) = 0
     or position($q$m.precio_centavos * (l ->> 'cantidad')::integer$q$ in d) = 0 then
    raise exception 'anclas de crear_pedido (talles) no encontradas';
  end if;

  d := replace(d,
    $q$if (select count(distinct l ->> 'item_id') from jsonb_array_elements(p_lineas) l) <> jsonb_array_length(p_lineas) then$q$,
    $q$if (select count(distinct (l ->> 'item_id') || '|' || coalesce(l ->> 'talle', '')) from jsonb_array_elements(p_lineas) l) <> jsonb_array_length(p_lineas) then$q$);

  d := replace(d,
    $q$    v_comida := v_comida + v_item.precio_centavos * v_cant;$q$,
    $q$    if coalesce(cardinality(v_item.talles), 0) > 0 then
      if nullif(trim(coalesce(v_linea ->> 'talle', '')), '') is null or not (trim(v_linea ->> 'talle') = any (v_item.talles)) then
        raise exception 'Elegí el talle de %', v_item.nombre using errcode = '22023';
      end if;
    elsif nullif(trim(coalesce(v_linea ->> 'talle', '')), '') is not null then
      raise exception 'Ese producto no tiene talles' using errcode = '22023';
    end if;
    v_comida := v_comida + v_item.precio_centavos * v_cant;$q$);

  d := replace(d,
    $q$(pedido_id, item_id, nombre, cantidad, precio_centavos, subtotal_centavos)$q$,
    $q$(pedido_id, item_id, nombre, cantidad, precio_centavos, subtotal_centavos, talle)$q$);

  d := replace(d,
    $q$m.precio_centavos * (l ->> 'cantidad')::integer$q$,
    $q$m.precio_centavos * (l ->> 'cantidad')::integer, nullif(trim(coalesce(l ->> 'talle', '')), '')$q$);

  execute d;
end $$;
