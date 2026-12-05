-- Limpieza REVERSIBLE de los datos de prueba (locales "Prueba ...", slug demo-*).
-- NO SE EJECUTA AUTOMATICAMENTE. Ejecutar solo con autorizacion del dueño.
-- Por defecto termina con ROLLBACK: revisar el conteo y cambiar a COMMIT solo si corresponde.
-- Reversible: la migracion de carga de datos no existe; los datos se cargaron por SQL manual (ver docs/ESTADO.md).
begin;

-- 1) Vista previa de lo que se borraria.
select 'locales' as tabla, count(*) from venues where slug like 'demo-%' or nombre like 'Prueba %'
union all select 'reservas', count(*) from bookings b join venues v on v.id = b.venue_id where v.slug like 'demo-%' or v.nombre like 'Prueba %'
union all select 'recursos', count(*) from resources r join venues v on v.id = r.venue_id where v.slug like 'demo-%' or v.nombre like 'Prueba %';

-- 2) Borrado en orden de dependencias (bookings antes que venues por las FK).
delete from notification_outbox where booking_id in (select b.id from bookings b join venues v on v.id = b.venue_id where v.slug like 'demo-%' or v.nombre like 'Prueba %');
delete from booking_extras where booking_id in (select b.id from bookings b join venues v on v.id = b.venue_id where v.slug like 'demo-%' or v.nombre like 'Prueba %');
delete from payments where booking_id in (select b.id from bookings b join venues v on v.id = b.venue_id where v.slug like 'demo-%' or v.nombre like 'Prueba %');
delete from bookings where venue_id in (select id from venues where slug like 'demo-%' or nombre like 'Prueba %');
-- Recursos, horarios, tarifas y extras caen en cascada con venues (ON DELETE CASCADE).
delete from venues where slug like 'demo-%' or nombre like 'Prueba %';

-- 3) Verificacion posterior.
select (select count(*) from venues where slug like 'demo-%' or nombre like 'Prueba %') as locales_restantes;

rollback; -- cambiar a commit; solo con autorizacion explicita
