-- Reprogramar un turno desde /reserva/[codigo].
-- Reglas (decididas por el dueño):
--   · Plazo: el mismo cancelacion_horas del local, medido desde el inicio ORIGINAL del turno.
--   · Precio: se recalcula con precio_turno del nuevo horario (prorrateado por duración, igual que crear_hold).
--     monto_total_centavos se ajusta al nuevo precio; el saldo pendiente sale de monto_total − seña − cobros de saldo.
--   · Si el nuevo precio es menor que lo que el jugador ya pagó (seña cobrada + cobros de saldo), se rechaza.
--   · La duración se conserva. La superposición la frena la restricción reservas_sin_solapar.
-- Acceso: código de reserva (como cancelar_reserva) o equipo del local (privado.puede_administrar).

create or replace function public.reprogramar_reserva(
  p_codigo text,
  p_nueva_fecha_inicio timestamptz,
  p_nuevo_recurso_id uuid default null
)
returns public.bookings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  b public.bookings;
  v public.venues;
  r_orig public.resources;
  r_nuevo public.resources;
  v_staff boolean;
  v_dur integer;
  v_fin timestamptz;
  v_precio bigint;
  v_total bigint;
  v_sena bigint;
  v_pagado bigint;
  v_cobros bigint;
begin
  if p_nueva_fecha_inicio is null then
    raise exception 'horario_invalido' using errcode = 'P0001';
  end if;

  select * into b from public.bookings where codigo = upper(btrim(coalesce(p_codigo, ''))) for update;
  if b.id is null then
    raise exception 'reserva_no_encontrada' using errcode = 'P0001';
  end if;

  v_staff := privado.puede_administrar(b.venue_id);
  if not v_staff and not (b.customer_id is null or (v_uid is not null and b.customer_id = v_uid)) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;

  if b.estado not in ('pending_payment', 'confirmed') then
    raise exception 'estado_no_reprogramable' using errcode = 'P0001';
  end if;

  select * into v from public.venues where id = b.venue_id;
  if not v_staff and now() > b.inicia_en - make_interval(hours => v.cancelacion_horas) then
    raise exception 'fuera_de_plazo_cambio' using errcode = 'P0001';
  end if;

  if p_nueva_fecha_inicio <= now() then
    raise exception 'horario_pasado' using errcode = 'P0001';
  end if;

  select * into r_orig from public.resources where id = b.resource_id;
  v_dur := round(extract(epoch from (b.termina_en - b.inicia_en)) / 60)::integer;

  -- Misma cancha por defecto. Otra cancha: sólo del mismo local y del mismo deporte.
  select * into r_nuevo from public.resources
   where id = coalesce(p_nuevo_recurso_id, b.resource_id) and venue_id = b.venue_id and activo;
  if r_nuevo.id is null or r_nuevo.category_id is distinct from r_orig.category_id then
    raise exception 'recurso_no_disponible' using errcode = 'P0001';
  end if;

  v_dur := privado.duracion_del_turno(r_nuevo.id, v_dur);
  v_fin := privado.validar_franja(r_nuevo.id, p_nueva_fecha_inicio, v_dur);

  -- Mismo cálculo que crear_hold: precio del horario prorrateado por duración.
  v_precio := public.precio_turno(r_nuevo.id, p_nueva_fecha_inicio);
  v_total := (v_precio * v_dur) / r_nuevo.duracion_minutos;

  select coalesce(sum(t.monto_centavos), 0) into v_cobros
    from public.pos_transactions t
   where t.booking_id = b.id and t.tipo = 'cobro_saldo';
  v_pagado := coalesce(case when b.sena_cobrada_en is not null then b.monto_sena_centavos end, 0) + v_cobros;

  if v_total < v_pagado then
    raise exception 'precio_menor_a_lo_pagado' using errcode = 'P0001';
  end if;

  -- Si la seña ya está cobrada, se conserva el monto cobrado. Si no, se recalcula con el porcentaje del local.
  v_sena := case when b.sena_cobrada_en is not null then b.monto_sena_centavos
                 else (v_total * v.sena_porcentaje) / 100 end;

  begin
    update public.bookings
       set resource_id = r_nuevo.id,
           inicia_en = p_nueva_fecha_inicio,
           termina_en = v_fin,
           monto_total_centavos = v_total,
           monto_sena_centavos = v_sena,
           actualizado_en = now()
     where id = b.id
     returning * into b;
  exception when exclusion_violation then
    raise exception 'turno_ocupado' using errcode = 'P0001';
  end;

  perform privado.registrar_auditoria(
    b.venue_id, 'reprogramar_reserva', 'bookings', b.id::text,
    jsonb_build_object(
      'inicia_en', p_nueva_fecha_inicio,
      'resource_id', r_nuevo.id,
      'monto_total_centavos', v_total,
      'pagado_centavos', v_pagado,
      'saldo_centavos', v_total - v_pagado
    )
  );

  return b;
end;
$$;

revoke all on function public.reprogramar_reserva(text, timestamptz, uuid) from public, anon, authenticated;
grant execute on function public.reprogramar_reserva(text, timestamptz, uuid) to anon, authenticated;
