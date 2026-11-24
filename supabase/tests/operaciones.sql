-- Pruebas de reglas, permisos, idempotencia y concurrencia del núcleo operativo.
-- Crea usuarios temporales, se hace pasar por cada rol y al final lanza una excepción a propósito:
-- todo se revierte y el resultado viaja en el mensaje "RESULTADOS ...". Cualquier "FALLA" es un defecto.
do $$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); s uuid := gen_random_uuid(); o uuid := gen_random_uuid();
  log text := '';
  p1 public.pedidos; p1b public.pedidos; p2 public.pedidos; p3 public.pedidos; c1 public.casos; c1b public.casos;
  n int; msg text;
begin
  insert into auth.users (id, email, aud, role) values
    (a, 'a@test.tuki', 'authenticated', 'authenticated'), (b, 'b@test.tuki', 'authenticated', 'authenticated'),
    (s, 's@test.tuki', 'authenticated', 'authenticated'), (o, 'o@test.tuki', 'authenticated', 'authenticated');
  insert into public.miembros_local (user_id, local_id, rol) values (s, 'loc-roca', 'staff');
  insert into public.operadores (user_id, nombre) values (o, 'Operador de prueba');

  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  p1 := public.crear_pedido('intento-A-0001', 'loc-roca', '[{"item_id":"piz-muzza-2","cantidad":1},{"item_id":"tar-veg-1","cantidad":1}]', 'envio', 'Centro', 'Bv. Lehmann 1234', null, 0);
  log := log || format('T1 cena envío total=%s (esperado 2800000) estado=%s pago=%s/%s | ', p1.total_centavos, p1.estado, p1.pago_medio, p1.pago_estado);
  p1b := public.crear_pedido('intento-A-0001', 'loc-roca', '[{"item_id":"piz-muzza-2","cantidad":1},{"item_id":"tar-veg-1","cantidad":1}]', 'envio', 'Centro', 'Bv. Lehmann 1234', null, 0);
  log := log || format('T2 mismo intento → mismo id=%s | ', p1b.id = p1.id);
  p3 := public.crear_pedido('intento-A-0002', 'loc-roca', '[{"item_id":"piz-muzza-2","cantidad":1},{"item_id":"tar-veg-1","cantidad":1}]', 'retiro', null, null, null, 0);
  log := log || format('T3 retiro total=%s (esperado 2600000) | ', p3.total_centavos);
  begin perform public.crear_pedido('intento-A-0003', 'loc-roca', '[{"item_id":"nok-2","cantidad":1}]', 'envio', 'Centro', 'Bv. Lehmann 1234', null, 0); log := log || 'T4 FALLA producto de otro local aceptado | ';
  exception when others then log := log || 'T4 producto de otro local rechazado | '; end;
  begin perform public.crear_pedido('intento-A-0004', 'loc-roca', '[{"item_id":"piz-muzza-2","cantidad":1}]', 'envio', 'Oeste', 'Bv. Lehmann 1234', null, 0); log := log || 'T5 FALLA fuera de zona aceptado | ';
  exception when others then log := log || 'T5 fuera de zona rechazado: ' || sqlerrm || ' | '; end;
  begin perform public.crear_pedido('intento-A-0005', 'loc-roca', '[{"item_id":"piz-muzza-2","cantidad":0}]', 'envio', 'Centro', 'Bv. Lehmann 1234', null, 0); log := log || 'T6 FALLA cantidad 0 aceptada | ';
  exception when others then log := log || 'T6 cantidad 0 rechazada | '; end;
  begin perform public.crear_pedido('intento-A-0007', 'loc-roca', '[{"item_id":"piz-muzza-2","cantidad":1}]', 'envio', 'Centro', '', null, 0); log := log || 'T27 FALLA envío sin dirección aceptado | ';
  exception when others then log := log || 'T27 envío sin dirección rechazado | '; end;
  p2 := public.crear_pedido('intento-A-0006', 'loc-yrigoyen', '[{"item_id":"nok-2","cantidad":1},{"item_id":"tar-yri-1","cantidad":1}]', 'envio', 'Centro', 'Bv. Lehmann 1234', null, 0);
  log := log || format('T7 yrigoyen total=%s (esperado 3100000) | ', p2.total_centavos);
  begin perform public.abrir_caso(p1.id, '[{"item_id":"tar-veg-1","cantidad":1}]', 'reintegro', ''); log := log || 'T8 FALLA reclamo antes de entrega | ';
  exception when others then log := log || 'T8 reclamo antes de entrega rechazado | '; end;
  begin insert into public.pedidos (id) values ('X'); log := log || 'T9 FALLA insert directo | ';
  exception when others then log := log || 'T9 insert directo bloqueado (' || sqlstate || ') | '; end;

  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  select count(*) into n from public.pedidos;
  log := log || format('T10 B ve %s pedidos (esperado 0) | ', n);
  select count(*) into n from public.pedido_lineas where pedido_id = p1.id;
  log := log || format('T11 B ve %s líneas ajenas (esperado 0) | ', n);
  begin perform public.crear_pedido('intento-A-0001', 'loc-roca', '[{"item_id":"piz-muzza-2","cantidad":1}]', 'envio', 'Centro', 'Bv. Lehmann 1234', null, 0); log := log || 'T12 FALLA B reutiliza intento de A | ';
  exception when others then log := log || 'T12 B no puede reutilizar intento ajeno | '; end;

  perform set_config('request.jwt.claims', json_build_object('sub', s, 'role', 'authenticated')::text, true);
  select count(*) into n from public.pedidos;
  log := log || format('T13 staff Roca ve %s pedidos (esperado 2, solo Roca) | ', n);
  select direccion into msg from public.pedidos where id = p1.id;
  log := log || format('T28 staff ve dirección=%s | ', msg);
  begin perform public.avanzar_pedido(p2.id, 'confirmado'); log := log || 'T14 FALLA staff opera otro local | ';
  exception when others then log := log || 'T14 staff no opera pedidos de otro local | '; end;
  perform public.avanzar_pedido(p1.id, 'confirmado');
  perform public.avanzar_pedido(p1.id, 'confirmado');
  select estado into msg from public.pedidos where id = p1.id;
  log := log || format('T15 doble toque deja estado=%s (esperado preparacion) | ', msg);
  perform public.avanzar_pedido(p1.id, 'preparacion');
  perform public.avanzar_pedido(p1.id, 'listo_reparto');
  p1 := public.avanzar_pedido(p1.id, 'en_camino');
  log := log || format('T16 final=%s pago=%s | ', p1.estado, p1.pago_estado);

  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  begin perform public.abrir_caso(p1.id, '[{"item_id":"tar-veg-1","cantidad":2}]', 'reintegro', ''); log := log || 'T17 FALLA cantidad mayor a la comprada | ';
  exception when others then log := log || 'T17 cantidad mayor a la comprada rechazada | '; end;
  c1 := public.abrir_caso(p1.id, '[{"item_id":"tar-veg-1","cantidad":1}]', 'reintegro', 'Llegó la pizza, no la tarta');
  c1b := public.abrir_caso(p1.id, '[{"item_id":"tar-veg-1","cantidad":1}]', 'reintegro', '');
  log := log || format('T18 caso=%s estado=%s; repetir devuelve el mismo=%s | ', c1.id, c1.estado, c1b.id = c1.id);
  begin perform public.tomar_caso(c1.id); log := log || 'T19 FALLA vecino toma caso | ';
  exception when others then log := log || 'T19 vecino no puede tomar casos | '; end;

  perform set_config('request.jwt.claims', json_build_object('sub', o, 'role', 'authenticated')::text, true);
  c1 := public.tomar_caso(c1.id);
  c1 := public.aplicar_solucion(c1.id);
  c1 := public.aplicar_solucion(c1.id);
  log := log || format('T20 tras aplicar x2: estado=%s monto=%s pago=%s | ', c1.estado, c1.solucion_monto_centavos, c1.solucion_pago_id);
  c1 := public.registrar_reintegro(c1.id, 'Encargado de Pizzería Demo Roca');
  c1 := public.registrar_reintegro(c1.id, 'Encargado de Pizzería Demo Roca');
  select count(*) into n from public.caso_eventos where caso_id = c1.id and texto like 'Te devolvieron%';
  log := log || format('T21 estado=%s devoluciones registradas=%s (esperado 1) | ', c1.estado, n);

  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  c1 := public.reabrir_caso(c1.id);
  log := log || format('T22 reabierto estado=%s | ', c1.estado);
  select count(*) into n from public.caso_eventos where caso_id = c1.id;
  log := log || format('T23 A ve %s eventos de su caso | ', n);

  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  select count(*) into n from public.locales;
  log := log || format('T24 anónimo ve %s locales | ', n);
  begin select count(*) into n from public.pedidos; log := log || format('T25 FALLA anónimo ve %s pedidos | ', n);
  exception when others then log := log || 'T25 anónimo sin acceso a pedidos (' || sqlstate || ') | '; end;
  begin perform public.crear_pedido('intento-anon-01', 'loc-roca', '[{"item_id":"piz-muzza-2","cantidad":1}]', 'retiro', null, null, null, 0); log := log || 'T26 FALLA anónimo crea pedido | ';
  exception when others then log := log || 'T26 anónimo no puede crear pedidos (' || sqlstate || ') | '; end;

  perform set_config('role', 'postgres', true);
  raise exception 'RESULTADOS %', log;
end $$;
