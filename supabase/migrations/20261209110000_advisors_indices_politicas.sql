-- Hallazgos de los advisors de Supabase (09/12/2026), sólo lo que se puede corregir sin cambiar comportamiento:
-- 1. Índices que cubren las 20 claves foráneas que no tenían.
-- 2. Una sola política de SELECT en venue_extras (antes eran dos permisivas para `authenticated`).
-- 3. Se retira el EXECUTE de puntaje_local: nadie la llama (la ficha usa resenas_local) y no excluye reseñas ocultas.

-- 1. Índices de claves foráneas
create index if not exists booking_extras_extra_id_idx on public.booking_extras (extra_id);
create index if not exists bookings_resource_id_venue_id_idx on public.bookings (resource_id, venue_id);
create index if not exists bookings_sena_registrada_por_idx on public.bookings (sena_registrada_por);
create index if not exists busquedas_category_id_idx on public.busquedas (category_id);
create index if not exists busquedas_ciudad_id_idx on public.busquedas (ciudad_id);
create index if not exists busquedas_venue_id_idx on public.busquedas (venue_id);
create index if not exists commission_rules_creado_por_idx on public.commission_rules (creado_por);
create index if not exists pos_transactions_booking_id_venue_id_idx on public.pos_transactions (booking_id, venue_id);
create index if not exists pos_transactions_registrado_por_idx on public.pos_transactions (registrado_por);
create index if not exists pricing_rules_resource_id_venue_id_idx on public.pricing_rules (resource_id, venue_id);
create index if not exists recurring_bookings_customer_id_idx on public.recurring_bookings (customer_id);
create index if not exists recurring_bookings_resource_id_venue_id_idx on public.recurring_bookings (resource_id, venue_id);
create index if not exists recurring_bookings_venue_id_idx on public.recurring_bookings (venue_id);
create index if not exists reviews_booking_id_venue_id_idx on public.reviews (booking_id, venue_id);
create index if not exists reviews_customer_id_idx on public.reviews (customer_id);
create index if not exists torneo_inscripciones_usuario_id_idx on public.torneo_inscripciones (usuario_id);
create index if not exists torneos_category_id_idx on public.torneos (category_id);
create index if not exists venue_blocks_creado_por_idx on public.venue_blocks (creado_por);
create index if not exists venue_blocks_resource_id_venue_id_idx on public.venue_blocks (resource_id, venue_id);
create index if not exists venue_subscriptions_plan_id_idx on public.venue_subscriptions (plan_id);

-- 2. venue_extras: misma regla de lectura en una sola política.
--    Público: extras activos de locales visibles. Equipo del local y plataforma: también los inactivos.
drop policy "extras activos de locales visibles" on public.venue_extras;
drop policy "extras visibles para el equipo del local" on public.venue_extras;
create policy "extras visibles" on public.venue_extras for select to anon, authenticated
  using ((activo and privado.local_visible(venue_id)) or privado.puede_administrar(venue_id));

-- 3. Función sin uso
revoke all on function public.puntaje_local(uuid) from public, anon, authenticated;
