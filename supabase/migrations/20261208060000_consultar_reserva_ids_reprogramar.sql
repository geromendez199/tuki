-- consultar_reserva devuelve también los ids que necesita la pantalla de reprogramar:
-- recurso_id (cancha actual), venue_id (local) y categoria_id (deporte, para ofrecer otras canchas del mismo deporte).
-- Resto idéntico a 20261207120000_consultar_reserva_datos_cobro.sql: misma firma, mismo acceso.

create or replace function public.consultar_reserva(p_codigo text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'codigo', b.codigo,
    'estado', b.estado,
    'inicia_en', b.inicia_en,
    'termina_en', b.termina_en,
    'monto_total_centavos', b.monto_total_centavos,
    'monto_sena_centavos', b.monto_sena_centavos,
    'sena_cobrada', b.sena_cobrada_en is not null,
    'expires_at', b.expires_at,
    'local', v.nombre,
    'venue_id', v.id,
    'direccion', v.direccion,
    'whatsapp', v.whatsapp,
    'recurso', r.nombre,
    'recurso_id', r.id,
    'categoria_id', r.category_id,
    'zona_horaria', c.zona_horaria,
    'moneda', c.moneda,
    'cobro', case
      when b.estado = 'pending_payment' and b.sena_cobrada_en is null and b.monto_sena_centavos > 0 then (
        select jsonb_build_object('proveedor', pa.proveedor, 'referencia', pa.cuenta_referencia)
          from public.venue_payment_accounts pa
         where pa.venue_id = v.id
      )
      else null
    end
  )
  from public.bookings b
  join public.venues v on v.id = b.venue_id
  join public.cities c on c.id = v.ciudad_id
  join public.resources r on r.id = b.resource_id
  where b.codigo = upper(btrim(p_codigo));
$$;

revoke all on function public.consultar_reserva(text) from public, anon, authenticated;
grant execute on function public.consultar_reserva(text) to anon, authenticated;
