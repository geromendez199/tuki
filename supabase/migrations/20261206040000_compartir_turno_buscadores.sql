-- Fase 2 · C. Compartir turno (enlace público sanitizado) y publicaciones de buscadores de equipo o rival.
-- Principios: el token nunca se guarda en claro (sólo su sha256); el teléfono de una persona no se publica
-- nunca en listados y sólo se entrega a las dos partes de un interés aceptado.

-- ---------------------------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------------------------
-- Escapa un texto para usarlo en una URL (UTF-8, RFC 3986).
create or replace function privado.url_codificar(p_texto text)
returns text language plpgsql immutable set search_path = '' as $$
declare
  v_out text := '';
  v_char text;
  v_byte bytea;
  i int;
begin
  for v_char in select regexp_split_to_table(p_texto, '') loop
    if v_char ~ '^[A-Za-z0-9._~-]$' then
      v_out := v_out || v_char;
    else
      v_byte := convert_to(v_char, 'UTF8');
      for i in 0 .. length(v_byte) - 1 loop
        v_out := v_out || '%' || upper(encode(substring(v_byte from i + 1 for 1), 'hex'));
      end loop;
    end if;
  end loop;
  return v_out;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Compartir turno
-- ---------------------------------------------------------------------------------------------
create table public.turno_enlaces (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings (id) on delete cascade,
  token_hash bytea not null unique check (octet_length(token_hash) = 32),
  expira_en timestamptz not null,
  revocado_en timestamptz,
  creado_en timestamptz not null default now()
);

alter table public.turno_enlaces enable row level security;
revoke all on public.turno_enlaces from public, anon, authenticated;
-- Sin políticas de lectura: el enlace se consulta sólo por RPC.

-- RPC: crear (o rehacer) el enlace de un turno. Devuelve el token una sola vez.
create or replace function public.crear_enlace_turno(p_booking_id uuid)
returns table (token text, expira_en timestamptz)
language plpgsql security definer set search_path = '' as $$
declare
  b public.bookings;
  v_token text;
  v_hash bytea;
begin
  select * into b from public.bookings where id = p_booking_id;
  if not found or not (b.customer_id = (select auth.uid()) or privado.puede_administrar(b.venue_id)) then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  if b.estado not in ('pending_payment', 'confirmed') or b.termina_en <= now() then
    raise exception 'turno_no_compartible' using errcode = 'P0001';
  end if;

  -- 256 bits de azar del motor (dos UUID v4 sin guiones).
  v_token := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  v_hash := sha256(convert_to(v_token, 'UTF8'));

  insert into public.turno_enlaces as e (booking_id, token_hash, expira_en, revocado_en)
  values (p_booking_id, v_hash, b.termina_en, null)
  on conflict (booking_id) do update
    set token_hash = excluded.token_hash, expira_en = excluded.expira_en,
        revocado_en = null, creado_en = now();

  token := v_token;
  expira_en := b.termina_en;
  return next;
end;
$$;

-- RPC: revocar el enlace de un turno.
create or replace function public.revocar_enlace_turno(p_booking_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  b public.bookings;
begin
  select * into b from public.bookings where id = p_booking_id;
  if not found or not (b.customer_id = (select auth.uid()) or privado.puede_administrar(b.venue_id)) then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  update public.turno_enlaces set revocado_en = now()
   where booking_id = p_booking_id and revocado_en is null;
end;
$$;

-- RPC pública: datos mínimos del turno. Nunca nombre, teléfono, email ni código de reserva.
create or replace function public.enlace_turno_publico(p_token text)
returns table (
  complejo text,
  cancha text,
  deporte text,
  inicia_en timestamptz,
  termina_en timestamptz,
  estado_publico text
)
language sql stable security definer set search_path = '' as $$
  select v.nombre, r.nombre, c.nombre, b.inicia_en, b.termina_en,
         case when b.estado = 'confirmed' then 'confirmado' else 'en_proceso' end
  from public.turno_enlaces e
  join public.bookings b on b.id = e.booking_id
  join public.venues v on v.id = b.venue_id
  join public.resources r on r.id = b.resource_id
  join public.categories c on c.id = r.category_id
  where e.token_hash = sha256(convert_to(p_token, 'UTF8'))
    and e.revocado_en is null
    and e.expira_en > now()
    and b.estado in ('pending_payment', 'confirmed');
$$;

-- ---------------------------------------------------------------------------------------------
-- Buscadores de equipo o rival
-- ---------------------------------------------------------------------------------------------
create table public.busquedas (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references public.profiles (id) on delete cascade,
  tipo text not null check (tipo in ('completar_equipo', 'buscar_rival')),
  category_id uuid not null references public.categories (id),
  venue_id uuid references public.venues (id) on delete set null,
  ciudad_id uuid references public.cities (id),
  fecha date not null,
  franja text not null check (franja in ('manana', 'tarde', 'noche')),
  nivel text not null check (nivel in ('principiante', 'intermedio', 'avanzado', 'libre')),
  cupos smallint not null check (cupos between 1 and 10),
  texto text check (texto is null or char_length(texto) <= 280),
  estado text not null default 'activa'
    check (estado in ('activa', 'pausada', 'cerrada', 'expirada', 'removida')),
  expira_en timestamptz not null,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create index busquedas_listado_idx on public.busquedas (estado, expira_en, category_id);
create index busquedas_usuario_idx on public.busquedas (usuario_id, creado_en);

create table public.busqueda_interes (
  id uuid primary key default gen_random_uuid(),
  busqueda_id uuid not null references public.busquedas (id) on delete cascade,
  usuario_id uuid not null references public.profiles (id) on delete cascade,
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'aceptado', 'rechazado', 'retirado')),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  unique (busqueda_id, usuario_id)
);
create index busqueda_interes_usuario_idx on public.busqueda_interes (usuario_id, creado_en);

alter table public.busquedas enable row level security;
alter table public.busqueda_interes enable row level security;
revoke all on public.busquedas, public.busqueda_interes from public, anon, authenticated;
grant select on public.busquedas to authenticated;
grant select on public.busqueda_interes to authenticated;
create policy "mis búsquedas" on public.busquedas
  for select to authenticated using (usuario_id = (select auth.uid()));
create policy "mis intereses o los de mi búsqueda" on public.busqueda_interes
  for select to authenticated using (
    usuario_id = (select auth.uid())
    or exists (select 1 from public.busquedas b where b.id = busqueda_id and b.usuario_id = (select auth.uid()))
  );

-- RPC: publicar una búsqueda. Límites: 3 activas por persona y 5 publicaciones por día.
create or replace function public.crear_busqueda(
  p_tipo text,
  p_category_id uuid,
  p_fecha date,
  p_franja text,
  p_nivel text,
  p_cupos integer,
  p_texto text default null,
  p_venue_id uuid default null,
  p_ciudad_id uuid default null
)
returns public.busquedas
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_hoy date := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
  b public.busquedas;
begin
  if v_uid is null then
    raise exception 'no_autenticado' using errcode = 'P0001';
  end if;
  if p_fecha < v_hoy or p_fecha > v_hoy + 30 then
    raise exception 'fecha_invalida' using errcode = 'P0001';
  end if;
  if (select count(*) from public.busquedas
       where usuario_id = v_uid and estado = 'activa' and expira_en > now()) >= 3 then
    raise exception 'limite_busquedas_activas' using errcode = 'P0001';
  end if;
  if (select count(*) from public.busquedas
       where usuario_id = v_uid and creado_en > now() - interval '24 hours') >= 5 then
    raise exception 'limite_publicaciones_diarias' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.categories c where c.id = p_category_id and c.activa) then
    raise exception 'categoria_invalida' using errcode = 'P0001';
  end if;

  insert into public.busquedas (
    usuario_id, tipo, category_id, venue_id, ciudad_id, fecha, franja, nivel, cupos, texto, expira_en
  ) values (
    v_uid, p_tipo, p_category_id, p_venue_id, p_ciudad_id, p_fecha, p_franja, p_nivel, p_cupos,
    nullif(btrim(coalesce(p_texto, '')), ''),
    ((p_fecha + 1)::timestamp at time zone 'America/Argentina/Buenos_Aires')
  )
  returning * into b;
  return b;
end;
$$;

-- RPC: cerrar o pausar mi búsqueda.
create or replace function public.cambiar_estado_busqueda(p_busqueda_id uuid, p_estado text)
returns public.busquedas
language plpgsql security definer set search_path = '' as $$
declare
  b public.busquedas;
begin
  if p_estado not in ('pausada', 'cerrada', 'activa') then
    raise exception 'estado_invalido' using errcode = 'P0001';
  end if;
  update public.busquedas
     set estado = p_estado, actualizado_en = now()
   where id = p_busqueda_id and usuario_id = (select auth.uid())
     and estado not in ('removida', 'expirada')
   returning * into b;
  if not found then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  return b;
end;
$$;

-- RPC pública: listado de búsquedas activas. Sin teléfono, sin email, sin usuario_id.
-- El autor aparece como nombre y inicial del apellido.
create or replace function public.listar_busquedas(
  p_category_id uuid default null,
  p_tipo text default null,
  p_franja text default null
)
returns table (
  id uuid,
  tipo text,
  deporte text,
  category_id uuid,
  fecha date,
  franja text,
  nivel text,
  cupos smallint,
  texto text,
  complejo text,
  autor text,
  expira_en timestamptz
)
language sql stable security definer set search_path = '' as $$
  select b.id, b.tipo, c.nombre, b.category_id, b.fecha, b.franja, b.nivel, b.cupos, b.texto,
         v.nombre,
         p.nombre || ' ' || left(p.apellido, 1) || '.',
         b.expira_en
  from public.busquedas b
  join public.categories c on c.id = b.category_id
  join public.profiles p on p.id = b.usuario_id
  left join public.venues v on v.id = b.venue_id
  where b.estado = 'activa'
    and b.expira_en > now()
    and (p_category_id is null or b.category_id = p_category_id)
    and (p_tipo is null or b.tipo = p_tipo)
    and (p_franja is null or b.franja = p_franja)
  order by b.fecha, b.creado_en desc
  limit 100;
$$;

-- RPC: manifestar interés en una búsqueda. Límite: 10 intereses por hora.
create or replace function public.manifestar_interes(p_busqueda_id uuid)
returns public.busqueda_interes
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  b public.busquedas;
  i public.busqueda_interes;
begin
  if v_uid is null then
    raise exception 'no_autenticado' using errcode = 'P0001';
  end if;
  select * into b from public.busquedas where id = p_busqueda_id;
  if not found or b.estado <> 'activa' or b.expira_en <= now() then
    raise exception 'busqueda_no_disponible' using errcode = 'P0001';
  end if;
  if b.usuario_id = v_uid then
    raise exception 'es_tu_busqueda' using errcode = 'P0001';
  end if;

  select * into i from public.busqueda_interes where busqueda_id = p_busqueda_id and usuario_id = v_uid;
  if found then
    return i;
  end if;

  if (select count(*) from public.busqueda_interes
       where usuario_id = v_uid and creado_en > now() - interval '1 hour') >= 10 then
    raise exception 'limite_intereses_por_hora' using errcode = 'P0001';
  end if;

  insert into public.busqueda_interes (busqueda_id, usuario_id)
  values (p_busqueda_id, v_uid)
  returning * into i;
  return i;
end;
$$;

-- RPC: el autor responde un interés.
create or replace function public.responder_interes(p_interes_id uuid, p_aceptar boolean)
returns public.busqueda_interes
language plpgsql security definer set search_path = '' as $$
declare
  i public.busqueda_interes;
begin
  update public.busqueda_interes bi
     set estado = case when p_aceptar then 'aceptado' else 'rechazado' end,
         actualizado_en = now()
    from public.busquedas b
   where bi.id = p_interes_id
     and bi.estado = 'pendiente'
     and b.id = bi.busqueda_id
     and b.usuario_id = (select auth.uid())
   returning bi.* into i;
  if not found then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  return i;
end;
$$;

-- RPC: el interesado retira su interés.
create or replace function public.retirar_interes(p_interes_id uuid)
returns public.busqueda_interes
language plpgsql security definer set search_path = '' as $$
declare
  i public.busqueda_interes;
begin
  update public.busqueda_interes
     set estado = 'retirado', actualizado_en = now()
   where id = p_interes_id and usuario_id = (select auth.uid())
     and estado in ('pendiente', 'aceptado')
   returning * into i;
  if not found then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  return i;
end;
$$;

-- RPC: enlace de WhatsApp entre las dos partes de un interés aceptado. Sólo ellas lo reciben.
create or replace function public.contacto_interes(p_interes_id uuid)
returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  i public.busqueda_interes;
  b public.busquedas;
  v_otro uuid;
  v_tel text;
  v_mensaje text;
begin
  select * into i from public.busqueda_interes where id = p_interes_id;
  if not found then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  select * into b from public.busquedas where id = i.busqueda_id;

  if v_uid = i.usuario_id then
    v_otro := b.usuario_id;
  elsif v_uid = b.usuario_id then
    v_otro := i.usuario_id;
  else
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  if i.estado <> 'aceptado' then
    raise exception 'interes_no_aceptado' using errcode = 'P0001';
  end if;

  select p.telefono into v_tel from public.profiles p where p.id = v_otro;
  if v_tel is null or v_tel !~ '^\+?[0-9]{8,15}$' then
    raise exception 'sin_telefono' using errcode = 'P0001';
  end if;

  v_mensaje := 'Hola, te escribo por Tuki por la búsqueda de ' ||
    case b.tipo when 'completar_equipo' then 'completar equipo' else 'rival' end ||
    ' para el ' || to_char(b.fecha, 'DD/MM') || '.';

  return 'https://wa.me/' || regexp_replace(v_tel, '[^0-9]', '', 'g') ||
         '?text=' || privado.url_codificar(v_mensaje);
end;
$$;

-- RPC admin general: remover una búsqueda. Auditada.
create or replace function public.moderar_busqueda(p_busqueda_id uuid, p_estado text)
returns public.busquedas
language plpgsql security definer set search_path = '' as $$
declare
  b public.busquedas;
begin
  if not privado.es_super_admin() then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  if p_estado not in ('activa', 'removida') then
    raise exception 'estado_invalido' using errcode = 'P0001';
  end if;
  update public.busquedas set estado = p_estado, actualizado_en = now()
   where id = p_busqueda_id returning * into b;
  if not found then
    raise exception 'no_encontrado' using errcode = 'P0001';
  end if;
  perform privado.registrar_auditoria(b.venue_id, 'moderar_busqueda', 'busquedas', p_busqueda_id::text,
    jsonb_build_object('estado', p_estado));
  return b;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Permisos de funciones
-- ---------------------------------------------------------------------------------------------
revoke all on function privado.url_codificar(text) from public, anon, authenticated;
grant execute on function privado.url_codificar(text) to authenticated;

revoke all on function public.crear_enlace_turno(uuid) from public, anon, authenticated;
revoke all on function public.revocar_enlace_turno(uuid) from public, anon, authenticated;
revoke all on function public.enlace_turno_publico(text) from public, anon, authenticated;
grant execute on function public.crear_enlace_turno(uuid) to authenticated;
grant execute on function public.revocar_enlace_turno(uuid) to authenticated;
grant execute on function public.enlace_turno_publico(text) to anon, authenticated;

revoke all on function public.crear_busqueda(text, uuid, date, text, text, integer, text, uuid, uuid) from public, anon, authenticated;
revoke all on function public.cambiar_estado_busqueda(uuid, text) from public, anon, authenticated;
revoke all on function public.listar_busquedas(uuid, text, text) from public, anon, authenticated;
revoke all on function public.manifestar_interes(uuid) from public, anon, authenticated;
revoke all on function public.responder_interes(uuid, boolean) from public, anon, authenticated;
revoke all on function public.retirar_interes(uuid) from public, anon, authenticated;
revoke all on function public.contacto_interes(uuid) from public, anon, authenticated;
revoke all on function public.moderar_busqueda(uuid, text) from public, anon, authenticated;
grant execute on function public.crear_busqueda(text, uuid, date, text, text, integer, text, uuid, uuid) to authenticated;
grant execute on function public.cambiar_estado_busqueda(uuid, text) to authenticated;
grant execute on function public.listar_busquedas(uuid, text, text) to anon, authenticated;
grant execute on function public.manifestar_interes(uuid) to authenticated;
grant execute on function public.responder_interes(uuid, boolean) to authenticated;
grant execute on function public.retirar_interes(uuid) to authenticated;
grant execute on function public.contacto_interes(uuid) to authenticated;
grant execute on function public.moderar_busqueda(uuid, text) to authenticated;
