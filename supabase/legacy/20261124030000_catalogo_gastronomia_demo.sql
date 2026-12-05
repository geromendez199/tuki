-- Locales gastronómicos de prueba (ficticios, marcados con ficticio = true).
insert into public.locales (id, nombre, rubro, barrio, referencia, ficticio, barrios_envio, envio_centavos, demora_min_min, demora_max_min, punto_retiro, horario, fuente, verificado_el) values
  ('loc-roca', 'Pizzería Demo Roca', 'Comida preparada', 'Centro', 'Sobre Paseo Roca (ficticia)', true, array['Centro','Norte'], 200000, 30, 40, 'Mostrador · Paseo Roca (ficticio)',
   '[{"dias":[0,1,2,3,4,5,6],"desde":"12:00","hasta":"23:30"}]'::jsonb, 'Carta de prueba ficticia', '2026-11-20'),
  ('loc-yrigoyen', 'Cocina Demo Yrigoyen', 'Comida preparada', 'Centro', 'Paseo Yrigoyen (ficticia)', true, array['Centro'], 400000, 30, 40, 'Local · Paseo Yrigoyen (ficticio)',
   '[{"dias":[0,1,2,3,4,5,6],"desde":"12:00","hasta":"23:30"}]'::jsonb, 'Carta de prueba ficticia', '2026-11-20'),
  ('loc-oeste', 'Rotisería Demo Oeste', 'Comida preparada', 'Oeste', 'Comercial Oeste (ficticia)', true, array['Oeste','Centro'], 200000, 55, 65, 'Mostrador · Comercial Oeste (ficticio)',
   '[{"dias":[0,1,2,3,4,5,6],"desde":"12:00","hasta":"23:30"}]'::jsonb, 'Carta de prueba ficticia', '2026-11-20')
on conflict (id) do nothing;

insert into public.menu_items (id, local_id, nombre, descripcion, precio_centavos, vegetariano, porciones, disponible) values
  ('piz-muzza-2', 'loc-roca', 'Pizza muzzarella para dos', 'Masa a la piedra · 2 porciones', 1800000, true, 2, true),
  ('tar-veg-1', 'loc-roca', 'Tarta individual vegetariana', 'Espinaca y queso · 1 porción', 800000, true, 1, true),
  ('piz-lomo-2', 'loc-roca', 'Pizza de lomo para dos', 'Lomo, morrón y aceitunas · 2 porciones', 2100000, false, 2, true),
  ('nok-2', 'loc-yrigoyen', 'Ñoquis para dos', 'Con salsa de tomate · 2 porciones', 1700000, true, 2, true),
  ('tar-yri-1', 'loc-yrigoyen', 'Tarta de verdura individual', 'Zapallito y cebolla · 1 porción', 1000000, true, 1, true),
  ('rot-pollo-3', 'loc-oeste', 'Pollo al horno para tres', '3 porciones', 2000000, false, 3, true),
  ('tar-oes-1', 'loc-oeste', 'Tarta vegetariana individual', '1 porción', 600000, true, 1, true)
on conflict (id) do nothing;
