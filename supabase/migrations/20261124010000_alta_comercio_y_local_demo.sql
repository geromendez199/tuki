-- Solicitudes de alta de comercios (mostrador y teléfono) y local ficticio de prueba.
-- RLS activado sin políticas: las solicitudes entran por una función del servidor.

create table if not exists public.solicitudes_alta (
  id uuid primary key default gen_random_uuid(),
  numero bigint generated always as identity unique,
  nombre_comercial text not null,
  rubro text not null,
  barrio text not null,
  direccion text not null,
  referencia text not null default '',
  horario_texto text not null,
  responsable_nombre text not null,
  metodo_titularidad text not null check (metodo_titularidad in ('constancia_inscripcion', 'visita_presencial', 'cbu_titular')),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'documentos_recibidos', 'verificada', 'rechazada')),
  motivo_rechazo text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.solicitudes_alta enable row level security;

insert into public.locales (id, nombre, rubro, barrio, referencia, ficticio, barrios_envio, envio_centavos, demora_min_min, demora_max_min, punto_retiro, horario, fuente, verificado_el)
values ('loc-libreria-roca', 'Librería Demo Roca', 'Libros, regalos e infancias', 'Centro', 'Sobre Paseo Roca (ficticia)', true,
  array['Centro','Norte'], 150000, 60, 90, 'Mostrador · Paseo Roca (ficticio)',
  '[{"dias":[1,2,3,4,5],"desde":"09:00","hasta":"13:00"},{"dias":[1,2,3,4,5],"desde":"17:00","hasta":"21:00"},{"dias":[6],"desde":"09:00","hasta":"13:00"}]'::jsonb,
  'Catálogo de prueba ficticio', '2026-11-24')
on conflict (id) do nothing;

insert into public.menu_items (id, local_id, nombre, descripcion, precio_centavos, vegetariano, porciones, disponible) values
  ('lib-cuad-a4', 'loc-libreria-roca', 'Cuaderno A4 rayado', '80 hojas · tapa dura', 150000, false, 1, true),
  ('lib-lapi-gel', 'loc-libreria-roca', 'Lapicera gel negra', 'Trazo 0,5 mm', 80000, false, 1, true),
  ('lib-regalo-papel', 'loc-libreria-roca', 'Papel de regalo (pliego)', 'Diseño de temporada', 40000, false, 1, false)
on conflict (id) do nothing;
