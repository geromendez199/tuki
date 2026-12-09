-- Caja: una seña cobrada sin medio de pago registrado se informa como "sin dato" (metodo_pago nulo) en vez de
-- inventar "efectivo". Solo cambia la vista combinada; no se toca ningún dato.
create or replace function public.caja_movimientos(p_venue_id uuid, p_desde timestamptz, p_hasta timestamptz)
returns table (
  id uuid,
  tipo text,
  concepto text,
  monto_centavos bigint,
  metodo_pago text,
  creado_en timestamptz,
  booking_id uuid,
  contacto_nombre text,
  turno_cancelado boolean
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.puede_administrar(p_venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  if p_desde is null or p_hasta is null or p_hasta <= p_desde or p_hasta - p_desde > interval '400 days' then
    raise exception 'rango_invalido' using errcode = 'P0001';
  end if;

  return query
    select t.id, t.tipo, t.concepto, t.monto_centavos, t.metodo_pago, t.creado_en, t.booking_id,
           b.contacto_nombre, (b.estado = 'cancelled')
      from public.pos_transactions t
      left join public.bookings b on b.id = t.booking_id and b.venue_id = t.venue_id
     where t.venue_id = p_venue_id and t.creado_en >= p_desde and t.creado_en < p_hasta
    union all
    select b.id, 'sena'::text, 'Seña del turno'::text, b.monto_sena_centavos,
           b.metodo_pago, b.sena_cobrada_en, b.id,
           b.contacto_nombre, (b.estado = 'cancelled')
      from public.bookings b
     where b.venue_id = p_venue_id and b.sena_cobrada_en >= p_desde and b.sena_cobrada_en < p_hasta
       and b.monto_sena_centavos > 0
    order by 6 desc;
end;
$$;

revoke all on function public.caja_movimientos(uuid, timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.caja_movimientos(uuid, timestamptz, timestamptz) to authenticated;
