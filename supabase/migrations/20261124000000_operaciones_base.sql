-- Tuki · modelo base de operaciones (cena y reclamos).
-- Montos en centavos enteros. Ids de texto iguales a los del dominio (PED-0001, CAS-0001, …).
-- RLS activado sin políticas: nadie accede directo desde las apps hasta definir la autorización
-- en funciones del servidor (pedidos, stock, cobros y reintegros se resuelven ahí).

create table if not exists public.locales (
  id text primary key,
  nombre text not null,
  rubro text not null default 'Comida preparada',
  barrio text not null,
  referencia text not null,
  ficticio boolean not null default true,
  barrios_envio text[] not null default '{}',
  envio_centavos integer not null check (envio_centavos >= 0),
  demora_min_min integer not null check (demora_min_min >= 0),
  demora_max_min integer not null check (demora_max_min >= demora_min_min),
  punto_retiro text not null,
  horario jsonb not null default '[]'::jsonb,
  fuente text not null,
  verificado_el date not null,
  created_at timestamptz not null default now()
);

create table if not exists public.menu_items (
  id text primary key,
  local_id text not null references public.locales(id) on delete cascade,
  nombre text not null,
  descripcion text not null default '',
  precio_centavos integer not null check (precio_centavos >= 0),
  vegetariano boolean not null default false,
  porciones integer not null check (porciones > 0),
  disponible boolean not null default true
);
create index if not exists menu_items_local_idx on public.menu_items(local_id);

create table if not exists public.pedidos (
  id text primary key,
  intento_id text not null unique,
  local_id text not null references public.locales(id),
  entrega text not null check (entrega in ('envio', 'retiro')),
  barrio text not null,
  punto_retiro text not null,
  comida_centavos integer not null check (comida_centavos >= 0),
  envio_centavos integer not null check (envio_centavos >= 0),
  propina_centavos integer not null default 0 check (propina_centavos >= 0),
  total_centavos integer not null check (total_centavos >= 0),
  demora_min_min integer not null,
  demora_max_min integer not null,
  ventana_desde time not null,
  ventana_hasta time not null,
  estado text not null check (estado in (
    'confirmado', 'preparacion', 'listo_reparto', 'en_camino', 'entregado', 'listo_retiro', 'retirado'
  )),
  pago_id text not null unique,
  pago_estado text not null default 'aprobado' check (pago_estado in ('aprobado')),
  pago_medio text not null default 'Medio de prueba',
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create index if not exists pedidos_local_estado_idx on public.pedidos(local_id, estado);

create table if not exists public.pedido_lineas (
  pedido_id text not null references public.pedidos(id) on delete cascade,
  item_id text not null,
  nombre text not null,
  cantidad integer not null check (cantidad > 0),
  precio_centavos integer not null check (precio_centavos >= 0),
  subtotal_centavos integer not null check (subtotal_centavos >= 0),
  primary key (pedido_id, item_id)
);

create table if not exists public.pedido_eventos (
  id bigint generated always as identity primary key,
  pedido_id text not null references public.pedidos(id) on delete cascade,
  ocurrido_en timestamptz not null,
  autor text not null,
  texto text not null
);
create index if not exists pedido_eventos_pedido_idx on public.pedido_eventos(pedido_id, ocurrido_en);

create table if not exists public.casos (
  id text primary key,
  pedido_id text not null references public.pedidos(id),
  motivo text not null default 'faltante' check (motivo in ('faltante')),
  estado text not null check (estado in (
    'abierto', 'en_atencion', 'reposicion_prometida', 'reintegro_solicitado', 'resuelto'
  )),
  solicitud text not null check (solicitud in ('reposicion', 'reintegro')),
  explicacion text not null default '',
  operador_nombre text,
  operador_rol text,
  proxima_actualizacion time,
  -- Solución aplicada una sola vez: el reintegro guarda monto, pago y momento de acreditación.
  solucion_tipo text check (solucion_tipo in ('reposicion', 'reintegro')),
  solucion_monto_centavos integer check (solucion_monto_centavos >= 0),
  solucion_pago_id text,
  solucion_aplicada_en timestamptz,
  solucion_acreditada_en timestamptz,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  constraint casos_solucion_unica check (solucion_aplicada_en is null or solucion_tipo is not null)
);
-- Un solo reclamo abierto por pedido.
create unique index if not exists casos_un_abierto_por_pedido
  on public.casos(pedido_id) where estado <> 'resuelto';

create table if not exists public.caso_items (
  caso_id text not null references public.casos(id) on delete cascade,
  item_id text not null,
  nombre text not null,
  cantidad integer not null check (cantidad > 0),
  subtotal_centavos integer not null check (subtotal_centavos >= 0),
  primary key (caso_id, item_id)
);

create table if not exists public.caso_eventos (
  id bigint generated always as identity primary key,
  caso_id text not null references public.casos(id) on delete cascade,
  ocurrido_en timestamptz not null,
  autor text not null,
  texto text not null
);
create index if not exists caso_eventos_caso_idx on public.caso_eventos(caso_id, ocurrido_en);

-- Deny by default: RLS sin políticas.
alter table public.locales enable row level security;
alter table public.menu_items enable row level security;
alter table public.pedidos enable row level security;
alter table public.pedido_lineas enable row level security;
alter table public.pedido_eventos enable row level security;
alter table public.casos enable row level security;
alter table public.caso_items enable row level security;
alter table public.caso_eventos enable row level security;
