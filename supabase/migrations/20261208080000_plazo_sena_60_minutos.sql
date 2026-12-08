-- La seña se registra a mano (transferencia o efectivo): el turno espera 60 minutos en lugar de 15.
-- Solo cambia el plazo en confirmar_hold; el resto del cuerpo es idéntico al de 20261205030000. Los permisos no cambian.

create or replace function public.confirmar_hold(p_booking_id uuid)
returns public.bookings
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  b public.bookings;
begin
  select * into b from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'reserva_no_encontrada' using errcode = 'P0002';
  end if;
  -- Un hold de cliente registrado solo lo confirma su dueño o el equipo del local.
  if b.customer_id is not null and v_uid is distinct from b.customer_id
     and not privado.puede_administrar(b.venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  if b.estado <> 'hold' then
    raise exception 'transicion_invalida' using errcode = 'P0001';
  end if;
  -- No se actualiza el hold vencido acá: un RAISE revierte cualquier cambio. Lo libera liberar_vencidas().
  if b.expires_at <= now() then
    raise exception 'hold_vencido' using errcode = 'P0001';
  end if;

  if b.monto_sena_centavos > 0 then
    update public.bookings
       set estado = 'pending_payment', expires_at = now() + interval '60 minutes'
     where id = b.id returning * into b;
  else
    update public.bookings
       set estado = 'confirmed', expires_at = null
     where id = b.id returning * into b;
  end if;
  return b;
end;
$$;

