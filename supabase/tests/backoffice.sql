-- Pruebas del backoffice (altas, catálogo, auditoría) y del borrado de datos.
-- Se hace pasar por cada rol y al final lanza una excepción a propósito: todo se revierte y el resultado viaja en "RESULTADOS ...".
-- Cualquier "FALLA" es un defecto.
do $$
declare
  v uuid := gen_random_uuid();   -- vecino
  o uuid := gen_random_uuid();   -- Atención
  s uuid := gen_random_uuid();   -- personal de Pizzería Roca
  w uuid := gen_random_uuid();   -- otro vecino
  log text := '';
  alta_id uuid;
  p public.pedidos;
  n int;
  msg text;
begin
  insert into auth.users (id, email, aud, role) values
    (v, 'v@test.tuki', 'authenticated', 'authenticated'),
    (o, 'o@test.tuki', 'authenticated', 'authenticated'),
    (s, 's@test.tuki', 'authenticated', 'authenticated'),
    (w, 'w@test.tuki', 'authenticated', 'authenticated');
  insert into public.operadores (user_id, nombre) values (o, 'Operador de prueba');
  insert into public.miembros_local (user_id, local_id, rol) values (s, 'loc-roca', 'staff');

  -- Alta de prueba (insert como postgres: los clientes no insertan en la tabla)
  insert into public.solicitudes_alta (nombre_comercial, rubro, barrio, direccion, referencia, horario_texto,
    responsable_nombre, metodo_titularidad, solicitante_id)
  values ('Almacén de prueba', 'Supermercados y Autoservicios', 'Norte', 'Calle Prueba 1', 'frente', 'lunes a viernes 8 a 20',
    'Responsable de prueba', 'cbu_titular', v);
  select id into alta_id from public.solicitudes_alta where solicitante_id = v limit 1;
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', v, 'role', 'authenticated')::text, true);

  begin perform public.listar_altas('pendiente'); log := log || 'T1 FALLA vecino lista altas | ';
  exception when others then log := log || 'T1 vecino no lista altas | '; end;
  begin perform public.actualizar_producto('piz-muzza-2', 1000, true); log := log || 'T2 FALLA vecino cambia precio | ';
  exception when others then log := log || 'T2 vecino no cambia precios | '; end;

  -- Atención
  perform set_config('request.jwt.claims', json_build_object('sub', o, 'role', 'authenticated')::text, true);
  select count(*) into n from public.listar_altas('pendiente');
  log := log || format('T3 Atención ve %s altas pendientes | ', n);
  begin perform public.resolver_alta(alta_id, 'rechazada', 'no'); log := log || 'T4 FALLA rechazo sin motivo válido | ';
  exception when others then log := log || 'T4 rechazo sin motivo rechazado | '; end;
  perform public.resolver_alta(alta_id, 'verificada', null);
  select estado into msg from public.solicitudes_alta where id = alta_id;
  log := log || format('T5 alta verificada estado=%s | ', msg);
  perform public.actualizar_producto('piz-muzza-2', 1900000, true);
  select precio_centavos into n from public.menu_items where id = 'piz-muzza-2';
  log := log || format('T6 Atención cambia precio a %s | ', n);
  begin perform public.actualizar_producto('piz-muzza-2', -5, true); log := log || 'T7 FALLA precio negativo aceptado | ';
  exception when others then log := log || 'T7 precio negativo rechazado | '; end;

  -- Personal de Roca: solo su local
  perform set_config('request.jwt.claims', json_build_object('sub', s, 'role', 'authenticated')::text, true);
  perform public.actualizar_producto('tar-veg-1', 850000, true);
  select count(*) into n from public.catalogo_editable();
  log := log || format('T8 staff Roca ve %s productos editables (solo Roca) | ', n);
  begin perform public.actualizar_producto('rot-pollo-3', 1, true); log := log || 'T9 FALLA staff cambia otro local | ';
  exception when others then log := log || 'T9 staff no cambia otro local | '; end;
  begin perform public.listar_altas('pendiente'); log := log || 'T10 FALLA staff lista altas | ';
  exception when others then log := log || 'T10 staff no lista altas | '; end;

  -- Auditoría: solo se escribe por funciones
  perform set_config('request.jwt.claims', json_build_object('sub', v, 'role', 'authenticated')::text, true);
  begin select count(*) into n from public.auditoria_admin; log := log || format('T11 FALLA vecino lee auditoría (%s) | ', n);
  exception when others then log := log || 'T11 vecino sin acceso a auditoría | '; end;

  -- Borrado: el personal no puede borrarse así
  perform set_config('request.jwt.claims', json_build_object('sub', s, 'role', 'authenticated')::text, true);
  begin perform public.borrar_mis_datos(); log := log || 'T12 FALLA personal borra su cuenta | ';
  exception when others then log := log || 'T12 personal debe desvincularse antes | '; end;

  -- Borrado de un vecino con pedido y reclamo
  perform set_config('request.jwt.claims', json_build_object('sub', w, 'role', 'authenticated')::text, true);
  p := public.crear_pedido('intento-W-0001', 'loc-roca', '[{"item_id":"piz-muzza-2","cantidad":1}]', 'envio', 'Centro', 'Calle Secreta 99', 'timbre 3', 0);
  log := log || format('T13 pedido con dirección guardada=%s | ', p.direccion is not null);
  perform set_config('role', 'postgres', true);
  update public.pedidos set estado = 'entregado' where id = p.id;
  perform set_config('role', 'authenticated', true);
  perform public.abrir_caso(p.id, '[{"item_id":"piz-muzza-2","cantidad":1}]', 'reposicion', 'Me faltó la pizza');
  perform public.borrar_mis_datos();
  -- Las verificaciones de tablas internas corren como postgres (el vecino ya no existe).
  perform set_config('role', 'postgres', true);
  select count(*) into n from auth.users where id = w;
  log := log || format('T14 cuenta borrada (usuarios restantes=%s, esperado 0) | ', n);
  select count(*) into n from public.pedidos where id = p.id and direccion is null and cliente_id is null;
  log := log || format('T15 pedido conservado sin dirección ni dueño=%s (esperado 1) | ', n);
  select count(*) into n from public.casos where explicacion = '' and cliente_id is null;
  log := log || format('T16 reclamo anonimizado=%s | ', n);

  perform set_config('role', 'postgres', true);
  raise exception 'RESULTADOS %', log;
end $$;
