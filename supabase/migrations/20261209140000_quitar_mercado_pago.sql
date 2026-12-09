-- Mercado Pago deja de ser un medio de cobro: los cobros son transferencia, efectivo (y tarjeta en caja) y los registra a mano
-- el equipo del local. Esta migración NO reescribe datos: si algún dato todavía usa Mercado Pago, se detiene con un error y
-- no cambia nada (hay que revisar esos datos antes).
do $$
declare
  n bigint;
begin
  select (select count(*) from public.venues where 'mercadopago' = any(medios_cobro))
       + (select count(*) from public.bookings where metodo_pago = 'mercado_pago')
       + (select count(*) from public.pos_transactions where metodo_pago = 'mercado_pago')
       + (select count(*) from public.venue_payment_accounts where proveedor = 'mercado_pago')
       + (select count(*) from public.payments)
       + (select count(*) from public.webhook_events)
    into n;
  if n > 0 then
    raise exception 'mercado_pago_en_uso: % filas usan Mercado Pago; revisarlas antes de migrar', n using errcode = 'P0001';
  end if;
end $$;

-- 1. Integración retirada del código en la tanda anterior: se borran la función del webhook y sus tablas (sin filas).
drop function public.registrar_pago_mercadopago(text, text, uuid, text, bigint, jsonb);
drop table public.payments;
drop table public.webhook_events;

-- 2. Medios de pago: reservas y caja.
alter table public.bookings drop constraint bookings_metodo_pago_check;
alter table public.bookings add constraint bookings_metodo_pago_check
  check (metodo_pago in ('efectivo', 'transferencia', 'tarjeta'));
alter table public.pos_transactions drop constraint pos_transactions_metodo_pago_check;
alter table public.pos_transactions add constraint pos_transactions_metodo_pago_check
  check (metodo_pago in ('efectivo', 'transferencia', 'tarjeta'));

-- 3. Cuentas de cobro del local y medios que ofrece cada local (por defecto, efectivo: no requiere datos de cuenta).
alter table public.venue_payment_accounts drop constraint venue_payment_accounts_proveedor_check;
alter table public.venue_payment_accounts add constraint venue_payment_accounts_proveedor_check
  check (proveedor in ('transferencia', 'efectivo'));
alter table public.venues drop constraint venues_medios_cobro_check;
alter table public.venues alter column medios_cobro set default array['efectivo']::text[];
alter table public.venues add constraint venues_medios_cobro_check
  check (cardinality(medios_cobro) between 1 and 2 and medios_cobro <@ array['transferencia', 'efectivo']::text[]);
