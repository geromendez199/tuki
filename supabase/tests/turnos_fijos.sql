-- Pruebas de turnos fijos. Ejecutar dentro de una transacción que se revierte: no deja datos.
-- Imprime un resultado por caso. Una fila con ok = false es un fallo.
begin;

create temp table resultados_tf (caso text, ok boolean, detalle text) on commit drop;
create temp table ctx (k text primary key, v text) on commit drop;

-- Local activo con canchas y un miembro que lo administra.
create temp table elegido on commit drop as
select r.id as resource_id, r.venue_id, m.user_id, v.zona_horaria
  from public.resources r
  join public.venues v on v.id = r.venue_id and v.estado = 'activo'
  join public.venue_members m on m.venue_id = v.id
 where r.activo
 limit 1;

-- Primer horario libre a más de 2 días.
create temp table slot on commit drop as
select d.turno_inicia_en as inicia,
       (d.turno_inicia_en at time zone e.zona_horaria)::date as fecha,
       extract(dow from (d.turno_inicia_en at time zone e.zona_horaria))::integer as dow,
       (extract(hour from (d.turno_inicia_en at time zone e.zona_horaria)) * 60
        + extract(minute from (d.turno_inicia_en at time zone e.zona_horaria)))::integer as min
  from elegido e,
       generate_series(current_date, current_date + 14, interval '1 day') g,
       lateral public.disponibilidad(e.resource_id, g::date) d
 where d.disponible and d.turno_inicia_en > now() + interval '2 days'
 order by d.turno_inicia_en
 limit 1;

-- Segundo horario libre, distinto del primero.
create temp table slot2 on commit drop as
select d.turno_inicia_en as inicia, (d.turno_inicia_en at time zone e.zona_horaria) as local_ts
  from elegido e, slot s,
       generate_series(current_date, current_date + 14, interval '1 day') g,
       lateral public.disponibilidad(e.resource_id, g::date) d
 where d.disponible and d.turno_inicia_en > s.inicia + interval '1 day'
   and d.turno_inicia_en > now() + interval '2 days'
 order by d.turno_inicia_en
 limit 1;

select set_config('request.jwt.claim.sub', (select user_id::text from elegido), true);

-- 1. Alta del abono en un horario libre: 4 semanas.
do $$
declare r jsonb;
begin
  r := public.crear_reserva_recurrente((select resource_id from elegido), (select dow from slot), (select min from slot), 'Abono Prueba', '+5493492111111', 4, (select fecha from slot));
  insert into ctx values ('fijo', r->>'turno_fijo_id');
  insert into resultados_tf values ('1 alta abono 4 semanas', (r->>'turnos_creados')::integer = 4, r::text);
exception when others then
  insert into resultados_tf values ('1 alta abono 4 semanas', false, sqlerrm);
end $$;

-- 2. Mismo día y horario otra vez: debe rechazarse con turno_fijo_solapado.
do $$
begin
  perform public.crear_reserva_recurrente((select resource_id from elegido), (select dow from slot), (select min from slot), 'Otro', '+5493492222222', 2, (select fecha from slot));
  insert into resultados_tf values ('2 abono solapado rechazado', false, 'no falló');
exception when others then
  insert into resultados_tf values ('2 abono solapado rechazado', sqlerrm = 'turno_fijo_solapado', sqlerrm);
end $$;

-- 3. Pausar cancela las 4 ocurrencias y libera el horario en la grilla.
do $$
declare r jsonb; libre boolean;
begin
  r := public.pausar_turno_fijo((select v::uuid from ctx where k = 'fijo'));
  select d.disponible into libre from elegido e, lateral public.disponibilidad(e.resource_id, (select fecha from slot)) d
   where d.turno_inicia_en = (select inicia from slot);
  insert into resultados_tf values ('3 pausar libera horario', (r->>'turnos_cancelados')::integer = 4 and libre, r::text || ' libre=' || coalesce(libre::text, 'null'));
exception when others then
  insert into resultados_tf values ('3 pausar libera horario', false, sqlerrm);
end $$;

-- 4. Reactivar regenera las 4 ocurrencias y vuelve a ocupar el horario.
do $$
declare r jsonb; ocupado boolean;
begin
  r := public.reactivar_turno_fijo((select v::uuid from ctx where k = 'fijo'), 4);
  select not d.disponible into ocupado from elegido e, lateral public.disponibilidad(e.resource_id, (select fecha from slot)) d
   where d.turno_inicia_en = (select inicia from slot);
  insert into resultados_tf values ('4 reactivar regenera', (r->>'turnos_creados')::integer = 4 and ocupado, r::text);
exception when others then
  insert into resultados_tf values ('4 reactivar regenera', false, sqlerrm);
end $$;

-- 5. Liberar una sola fecha: esa ocurrencia queda cancelada, el abono sigue activo.
do $$
declare b uuid; r jsonb; estado_fijo text; estado_b text;
begin
  select id into b from public.bookings where recurring_booking_id = (select v::uuid from ctx where k = 'fijo') and estado = 'confirmed' and inicia_en > now() order by inicia_en limit 1;
  r := public.liberar_fecha_turno_fijo(b);
  select estado into estado_b from public.bookings where id = b;
  select estado into estado_fijo from public.recurring_bookings where id = (select v::uuid from ctx where k = 'fijo');
  insert into resultados_tf values ('5 liberar fecha', estado_b = 'cancelled' and estado_fijo = 'activa', 'booking=' || estado_b || ' abono=' || estado_fijo);
exception when others then
  insert into resultados_tf values ('5 liberar fecha', false, sqlerrm);
end $$;

-- 6. Otro usuario sin permiso no puede liberar.
do $$
declare b uuid;
begin
  select id into b from public.bookings where recurring_booking_id = (select v::uuid from ctx where k = 'fijo') and estado = 'confirmed' and inicia_en > now() order by inicia_en limit 1;
  perform set_config('request.jwt.claim.sub', gen_random_uuid()::text, true);
  perform public.liberar_fecha_turno_fijo(b);
  insert into resultados_tf values ('6 sin permiso rechazado', false, 'no falló');
exception when others then
  insert into resultados_tf values ('6 sin permiso rechazado', sqlerrm = 'sin_permiso', sqlerrm);
  perform set_config('request.jwt.claim.sub', (select user_id::text from elegido), true);
end $$;

-- 7. Una fecha con seña cobrada no se libera sin revisar la caja.
do $$
declare b uuid;
begin
  select id into b from public.bookings where recurring_booking_id = (select v::uuid from ctx where k = 'fijo') and estado = 'confirmed' and inicia_en > now() order by inicia_en limit 1;
  update public.bookings set sena_cobrada_en = now(), monto_sena_centavos = 0 where id = b;
  perform public.liberar_fecha_turno_fijo(b);
  insert into resultados_tf values ('7 seña cobrada bloquea liberar', false, 'no falló');
exception when others then
  insert into resultados_tf values ('7 seña cobrada bloquea liberar', sqlerrm = 'sena_cobrada', sqlerrm);
end $$;

-- 8. Extender suma semanas después de la última ocurrencia.
do $$
declare r jsonb;
begin
  r := public.extender_turno_fijo((select v::uuid from ctx where k = 'fijo'), 2);
  insert into resultados_tf values ('8 extender suma semanas', (r->>'turnos_creados')::integer = 2, r::text);
exception when others then
  insert into resultados_tf values ('8 extender suma semanas', false, sqlerrm);
end $$;

-- 9. Convertir un turno suelto sin teléfono: falta_telefono.
-- Turno suelto sin teléfono (inserción directa para la prueba; queda en el mismo bloque de transacción).
do $$
declare b uuid; s2 timestamptz;
begin
  select inicia into s2 from slot2;
  insert into public.bookings (venue_id, resource_id, customer_id, inicia_en, termina_en, estado, monto_total_centavos, monto_sena_centavos)
  select e.venue_id, e.resource_id, e.user_id, s2, s2 + interval '60 minutes', 'confirmed', 0, 0 from elegido e
  returning id into b;
  insert into ctx values ('suelto', b::text);
end $$;

do $$
declare b uuid;
begin
  select v::uuid into b from ctx where k = 'suelto';
  perform public.convertir_reserva_en_turno_fijo(b, 2);
  insert into resultados_tf values ('9 convertir sin teléfono rechazado', false, 'no falló');
exception when others then
  insert into resultados_tf values ('9 convertir sin teléfono rechazado', sqlerrm = 'falta_telefono', sqlerrm);
end $$;

-- 10. Con teléfono, convertir crea el abono y vincula la reserva.
do $$
declare r jsonb;
begin
  update public.bookings set contacto_telefono = '+5493492333333' where id = (select v::uuid from ctx where k = 'suelto');
  r := public.convertir_reserva_en_turno_fijo((select v::uuid from ctx where k = 'suelto'), 2);
  insert into ctx values ('fijo2', r->>'turno_fijo_id');
  insert into resultados_tf values ('10 convertir con teléfono', (r->>'turnos_creados')::integer = 3 and exists (select 1 from public.bookings where id = (select v::uuid from ctx where k = 'suelto') and recurring_booking_id = (r->>'turno_fijo_id')::uuid), r::text);
exception when others then
  insert into resultados_tf values ('10 convertir con teléfono', false, sqlerrm);
end $$;

-- 11. Editar contacto con teléfono inválido: telefono_invalido.
do $$
begin
  perform public.actualizar_turno_fijo((select v::uuid from ctx where k = 'fijo2'), 'Nombre', 'abc', null);
  insert into resultados_tf values ('11 teléfono inválido rechazado', false, 'no falló');
exception when others then
  insert into resultados_tf values ('11 teléfono inválido rechazado', sqlerrm = 'telefono_invalido', sqlerrm);
end $$;

select * from resultados_tf order by caso;

rollback;
