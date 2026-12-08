-- Caja con la seña cobrada a mano (opción "vista combinada").
-- La seña sigue viviendo en public.bookings (sena_cobrada_en, monto_sena_centavos, metodo_pago): no se copia a pos_transactions.
-- caja_movimientos() devuelve, para un local y un rango, las filas de pos_transactions más una fila sintética por cada reserva
-- con la seña cobrada en ese rango. Incluye las señas de turnos cancelados (marcadas) porque el dinero se recibió.
-- No se tocan registrar_movimiento_caja, reprogramar_reserva ni editar_reserva_panel: siguen sumando sólo tipo = 'cobro_saldo'.

-- Quién registró la seña. Las señas anteriores quedan sin autor (null).
alter table public.bookings
  add column if not exists sena_registrada_por uuid references public.profiles (id) on delete set null;

-- Igual que antes, más sena_registrada_por.
create or replace function public.registrar_sena(p_booking_id uuid, p_metodo text)
returns public.bookings
language plpgsql security definer set search_path = '' as $$
declare
  b public.bookings;
begin
  select * into b from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'reserva_no_encontrada' using errcode = 'P0001';
  end if;
  if not privado.puede_administrar(b.venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  if b.estado <> 'pending_payment' then
    raise exception 'estado_no_valido' using errcode = 'P0001';
  end if;
  if b.expires_at <= now() then
    raise exception 'reserva_vencida' using errcode = 'P0001';
  end if;

  update public.bookings
     set estado = 'confirmed', sena_cobrada_en = now(), metodo_pago = p_metodo, expires_at = null,
         sena_registrada_por = (select auth.uid())
   where id = b.id
  returning * into b;
  return b;
end;
$$;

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
           coalesce(b.metodo_pago, 'efectivo'), b.sena_cobrada_en, b.id,
           b.contacto_nombre, (b.estado = 'cancelled')
      from public.bookings b
     where b.venue_id = p_venue_id and b.sena_cobrada_en >= p_desde and b.sena_cobrada_en < p_hasta
       and b.monto_sena_centavos > 0
    order by 6 desc;
end;
$$;

revoke all on function public.caja_movimientos(uuid, timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.caja_movimientos(uuid, timestamptz, timestamptz) to authenticated;
