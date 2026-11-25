-- Pruebas de turnos: reservar, rechazar doble reserva, liberar al cancelar.
-- Se hace pasar por un cliente y al final lanza una excepción a propósito: todo se revierte.
do $$
declare
  v uuid := gen_random_uuid();
  sid uuid := (select id from public.servicios where local_id = 'loc-el-yagua' limit 1);
  primero timestamptz;
  t1 public.turnos;
  log text := '';
begin
  insert into auth.users (id, email, aud, role) values (v, 'turno@test.tuki', 'authenticated', 'authenticated');
  select inicio into primero from public.turnos_libres(sid, 7) order by inicio limit 1;
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', v, 'role', 'authenticated')::text, true);
  t1 := public.reservar_turno(sid, primero);
  log := log || format('T1 reservado estado=%s duracion=%s | ', t1.estado, t1.fin - t1.inicio);
  begin perform public.reservar_turno(sid, primero); log := log || 'T2 FALLA doble reserva | ';
  exception when others then log := log || 'T2 doble reserva rechazada | '; end;
  log := log || format('T3 libre tras reservar=%s | ', (select count(*) from public.turnos_libres(sid, 7) where inicio = primero));
  begin perform public.cancelar_turno(t1.id); log := log || 'T4 cancelado | '; exception when others then log := log || 'T4 FALLA ' || sqlerrm || ' | '; end;
  perform set_config('role', 'postgres', true);
  log := log || format('T5 libre tras cancelar=%s | ', (select count(*) from public.turnos_libres(sid, 7) where inicio = primero));
  raise exception 'RESULTADOS %', log;
end $$;
