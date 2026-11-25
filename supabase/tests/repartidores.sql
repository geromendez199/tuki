-- Flujo de repartidores: solicitud, aprobación, toma atómica, RLS y entrega. Todo se revierte.
do $$
declare
  a uuid; b uuid; op uuid; cli uuid; r text := ''; n int; v_p public.pedidos; loc text; pid text := 'TEST-REP-1';
  procedure_ok boolean;
begin
  select id into loc from public.locales order by id limit 1;
  insert into auth.users (id, aud, role) values (gen_random_uuid(), 'authenticated', 'authenticated') returning id into a;
  insert into auth.users (id, aud, role) values (gen_random_uuid(), 'authenticated', 'authenticated') returning id into b;
  insert into auth.users (id, aud, role) values (gen_random_uuid(), 'authenticated', 'authenticated') returning id into op;
  insert into auth.users (id, aud, role) values (gen_random_uuid(), 'authenticated', 'authenticated') returning id into cli;
  insert into public.operadores (user_id, nombre) values (op, 'Prueba');
  insert into public.pedidos (id, intento_id, local_id, entrega, barrio, punto_retiro, comida_centavos, envio_centavos, propina_centavos,
    total_centavos, demora_min_min, demora_max_min, ventana_desde, ventana_hasta, estado, pago_id, pago_estado, pago_medio, cliente_id, direccion)
  values (pid, 'int-test-rep', loc, 'envio', 'Centro', 'Mostrador', 1000, 200, 0, 1200, 20, 40, '20:00', '20:30', 'preparacion',
    'pago-test-rep', 'pendiente', 'efectivo', cli, 'Calle Falsa 123');

  -- A y B piden ser repartidores
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true); set local role authenticated;
  perform public.solicitar_repartidor('Ana', '3492000000', 'moto');
  begin perform public.fijar_disponible(true); r := r || 'disp_sin_aprobar=PERMITIDO '; exception when insufficient_privilege then r := r || 'disp_sin_aprobar=bloqueado '; end;
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true); set local role authenticated;
  perform public.solicitar_repartidor('Beto', '3492111111', 'bicicleta');
  reset role;

  -- Un cliente no puede ver ni aprobar repartidores
  perform set_config('request.jwt.claims', json_build_object('sub', cli, 'role', 'authenticated')::text, true); set local role authenticated;
  begin perform public.listar_repartidores(null); r := r || 'cliente_lista=PERMITIDO '; exception when insufficient_privilege then r := r || 'cliente_lista=bloqueado '; end;
  begin perform public.resolver_repartidor(cli, 'aprobado', null); r := r || 'autoaprobar=PERMITIDO '; exception when insufficient_privilege then r := r || 'autoaprobar=bloqueado '; end;
  reset role;

  -- Atención aprueba a los dos
  perform set_config('request.jwt.claims', json_build_object('sub', op, 'role', 'authenticated')::text, true); set local role authenticated;
  perform public.resolver_repartidor(a, 'aprobado', null); perform public.resolver_repartidor(b, 'aprobado', null);
  reset role;

  -- A disponible ve la oferta (sin dirección) y la toma
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true); set local role authenticated;
  perform public.fijar_disponible(true);
  select count(*) into n from public.entregas_disponibles() where pedido_id = pid; r := r || 'oferta_a=' || n || ' ';
  select count(*) into n from public.pedidos where id = pid; r := r || 'a_ve_antes=' || n || ' ';
  v_p := public.tomar_entrega(pid); r := r || 'a_toma=ok ';
  select count(*) into n from public.pedidos where id = pid; r := r || 'a_ve_despues=' || n || ' ';
  begin perform public.avanzar_entrega(pid, 'preparacion'); r := r || 'retirar_sin_listo=PERMITIDO '; exception when others then r := r || 'retirar_sin_listo=bloqueado '; end;
  reset role;

  -- B llega tarde: no puede tomarla ni verla
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true); set local role authenticated;
  perform public.fijar_disponible(true);
  begin perform public.tomar_entrega(pid); r := r || 'b_toma=PERMITIDO '; exception when others then r := r || 'b_toma=bloqueado '; end;
  select count(*) into n from public.pedidos where id = pid; r := r || 'b_ve=' || n || ' ';
  reset role;

  -- El comercio la deja lista; A retira y entrega
  update public.pedidos set estado = 'listo_reparto' where id = pid;
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true); set local role authenticated;
  v_p := public.avanzar_entrega(pid, 'listo_reparto'); r := r || 'retirado=' || v_p.estado || ' ';
  v_p := public.avanzar_entrega(pid, 'en_camino'); r := r || 'final=' || v_p.estado || '/' || v_p.pago_estado || ' ';
  reset role;

  raise exception 'RESULTADOS %', r;
end $$;
