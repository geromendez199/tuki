-- Bloque 2: CRM del local con nota interna y bloqueo, bloqueo efectivo al reservar online y edición de importe/notas de un turno.
-- Todo lo escriben RPC security definer con search_path vacío. La tabla no tiene acceso directo para clientes.

-- ---------------------------------------------------------------------------------------------
-- 1. Nota y bloqueo por cliente y por local. `clave` = id de la cuenta (uuid) o teléfono de quien reservó sin cuenta.
-- ---------------------------------------------------------------------------------------------
create table public.cliente_local (
  venue_id uuid not null references public.venues (id) on delete cascade,
  clave text not null check (char_length(clave) between 3 and 60),
  nota text not null default '' check (char_length(nota) <= 500),
  bloqueado boolean not null default false,
  actualizado_en timestamptz not null default now(),
  primary key (venue_id, clave)
);
alter table public.cliente_local enable row level security;
revoke all on public.cliente_local from public, anon, authenticated;

create or replace function public.guardar_cliente_local(p_venue_id uuid, p_clave text, p_nota text, p_bloqueado boolean)
returns public.cliente_local
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.cliente_local;
begin
  if not privado.puede_administrar(p_venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  if p_clave is null or char_length(btrim(p_clave)) < 3 then
    raise exception 'clave_invalida' using errcode = 'P0001';
  end if;
  if char_length(coalesce(p_nota, '')) > 500 then
    raise exception 'notas_muy_largas' using errcode = 'P0001';
  end if;

  insert into public.cliente_local (venue_id, clave, nota, bloqueado, actualizado_en)
  values (p_venue_id, btrim(p_clave), coalesce(btrim(p_nota), ''), coalesce(p_bloqueado, false), now())
  on conflict (venue_id, clave) do update
    set nota = excluded.nota, bloqueado = excluded.bloqueado, actualizado_en = now()
  returning * into r;

  perform privado.registrar_auditoria(p_venue_id, 'guardar_cliente_local', 'cliente_local', btrim(p_clave),
    jsonb_build_object('bloqueado', r.bloqueado));
  return r;
end;
$$;

revoke all on function public.guardar_cliente_local(uuid, text, text, boolean) from public, anon;
grant execute on function public.guardar_cliente_local(uuid, text, text, boolean) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 2. CRM del local: suma DNI/NIE, teléfono, nota y bloqueo. Cambia la firma de retorno, por eso se recrea.
--    Sólo el equipo del local (o la plataforma) puede llamarla.
-- ---------------------------------------------------------------------------------------------
drop function public.crm_clientes_local(uuid, integer);

create function public.crm_clientes_local(p_venue_id uuid, p_umbral_no_show integer default 2)
returns table (
  clave text,
  nombre text,
  reservas integer,
  no_shows integer,
  ultima_reserva timestamptz,
  alerta boolean,
  telefono text,
  dni text,
  bloqueado boolean,
  nota text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not privado.puede_administrar(p_venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  return query
    select coalesce(b.customer_id::text, b.contacto_telefono) as clave,
           coalesce(max(b.contacto_nombre), max(nullif(btrim(coalesce(p.nombre, '') || ' ' || coalesce(p.apellido, '')), ''))) as nombre,
           count(*)::integer as reservas,
           (count(*) filter (where b.estado = 'no_show'))::integer as no_shows,
           max(b.inicia_en) as ultima_reserva,
           count(*) filter (where b.estado = 'no_show') >= greatest(coalesce(p_umbral_no_show, 2), 1) as alerta,
           max(coalesce(p.telefono, b.contacto_telefono)) as telefono,
           max(p.dni) as dni,
           coalesce(bool_or(cl.bloqueado), false) as bloqueado,
           max(cl.nota) as nota
      from public.bookings b
      left join public.profiles p on p.id = b.customer_id
      left join public.cliente_local cl
             on cl.venue_id = b.venue_id
            and cl.clave = coalesce(b.customer_id::text, b.contacto_telefono)
     where b.venue_id = p_venue_id
       and b.estado not in ('hold', 'cancelled')
     group by 1
     order by 4 desc, 3 desc, 5 desc;
end;
$$;

revoke all on function public.crm_clientes_local(uuid, integer) from public, anon, authenticated;
grant execute on function public.crm_clientes_local(uuid, integer) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 3. Editar importe total y notas internas de un turno existente (equipo del local).
--    El importe no puede quedar por debajo de lo ya cobrado (seña + cobros de saldo). La seña se recalcula
--    con el porcentaje del local, salvo que ya esté cobrada.
-- ---------------------------------------------------------------------------------------------
create function public.editar_reserva_panel(p_codigo text, p_total_centavos bigint default null, p_notas text default null)
returns public.bookings
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.bookings;
  v_pct smallint;
  v_cobros bigint;
  v_pagado bigint;
begin
  select * into b from public.bookings where codigo = upper(btrim(coalesce(p_codigo, ''))) for update;
  if b.id is null then
    raise exception 'reserva_no_encontrada' using errcode = 'P0001';
  end if;
  if not privado.puede_administrar(b.venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  if b.estado not in ('pending_payment', 'confirmed') then
    raise exception 'estado_no_editable' using errcode = 'P0001';
  end if;
  if char_length(coalesce(p_notas, '')) > 500 then
    raise exception 'notas_muy_largas' using errcode = 'P0001';
  end if;

  if p_total_centavos is not null then
    if p_total_centavos < 0 then
      raise exception 'importe_invalido' using errcode = 'P0001';
    end if;
    select coalesce(sum(t.monto_centavos), 0) into v_cobros
      from public.pos_transactions t
     where t.booking_id = b.id and t.tipo = 'cobro_saldo';
    v_pagado := coalesce(case when b.sena_cobrada_en is not null then b.monto_sena_centavos end, 0) + v_cobros;
    if p_total_centavos < v_pagado then
      raise exception 'precio_menor_a_lo_pagado' using errcode = 'P0001';
    end if;
    select v.sena_porcentaje into v_pct from public.venues v where v.id = b.venue_id;
    update public.bookings
       set monto_total_centavos = p_total_centavos,
           monto_sena_centavos = case when b.sena_cobrada_en is not null then b.monto_sena_centavos
                                      else (p_total_centavos * v_pct) / 100 end,
           actualizado_en = now()
     where id = b.id
     returning * into b;
  end if;

  if p_notas is not null then
    update public.bookings
       set notas = nullif(btrim(p_notas), ''), actualizado_en = now()
     where id = b.id
     returning * into b;
  end if;

  perform privado.registrar_auditoria(b.venue_id, 'editar_reserva_panel', 'bookings', b.id::text,
    jsonb_build_object('monto_total_centavos', b.monto_total_centavos, 'tiene_notas', b.notas is not null));
  return b;
end;
$$;

revoke all on function public.editar_reserva_panel(text, bigint, text) from public, anon, authenticated;
grant execute on function public.editar_reserva_panel(text, bigint, text) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 4. Bloqueo efectivo: crear_hold rechaza a un cliente marcado como bloqueado en ese local.
--    Cuerpo idéntico a 20261208010000_duracion_variable.sql más la validación de cliente_local.
-- ---------------------------------------------------------------------------------------------
create or replace function public.crear_hold(p_resource_id uuid, p_inicia_en timestamp with time zone, p_nombre text default null, p_telefono text default null, p_email text default null, p_notas text default null, p_duracion_minutos integer default null)
returns public.bookings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v public.venues;
  r public.resources;
  v_dur integer;
  v_fin timestamptz;
  v_precio bigint;
  v_sena bigint;
  b public.bookings;
begin
  if v_uid is null and (p_telefono is null or btrim(p_telefono) = '') then
    raise exception 'contacto_requerido' using errcode = 'P0001';
  end if;

  select * into r from public.resources where id = p_resource_id;
  if not found then
    raise exception 'recurso_no_disponible' using errcode = 'P0001';
  end if;
  select * into v from public.venues where id = r.venue_id;

  -- Cliente bloqueado por el local: no puede reservar online ahí. Se compara por id de cuenta o por teléfono.
  if exists (
    select 1 from public.cliente_local cl
     where cl.venue_id = v.id
       and cl.bloqueado
       and (cl.clave = v_uid::text or cl.clave = btrim(coalesce(p_telefono, '')))
  ) then
    raise exception 'cliente_bloqueado' using errcode = 'P0001';
  end if;

  v_dur := privado.duracion_del_turno(p_resource_id, p_duracion_minutos);
  v_fin := privado.validar_franja(p_resource_id, p_inicia_en, v_dur);
  v_precio := (public.precio_turno(p_resource_id, p_inicia_en) * v_dur) / r.duracion_minutos;
  v_sena := (v_precio * v.sena_porcentaje) / 100;

  perform privado.liberar_vencidas(r.id);

  begin
    insert into public.bookings (
      venue_id, resource_id, customer_id, contacto_nombre, contacto_telefono, contacto_email,
      inicia_en, termina_en, estado, monto_total_centavos, monto_sena_centavos, expires_at, notas
    ) values (
      v.id, r.id, v_uid,
      nullif(btrim(coalesce(p_nombre, '')), ''),
      nullif(btrim(coalesce(p_telefono, '')), ''),
      nullif(btrim(coalesce(p_email, '')), ''),
      p_inicia_en, v_fin, 'hold', v_precio, v_sena, now() + interval '7 minutes',
      nullif(btrim(coalesce(p_notas, '')), '')
    )
    returning * into b;
  exception when exclusion_violation then
    raise exception 'turno_ocupado' using errcode = 'P0001';
  end;

  return b;
end;
$$;

revoke all on function public.crear_hold(uuid, timestamp with time zone, text, text, text, text, integer) from public, anon, authenticated;
grant execute on function public.crear_hold(uuid, timestamp with time zone, text, text, text, text, integer) to anon, authenticated;
