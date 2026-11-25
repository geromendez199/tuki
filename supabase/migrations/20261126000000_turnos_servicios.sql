-- Servicios con turno (consultas, peluquería, kinesiología, etc.) y las reservas de cada persona.
-- Los horarios libres salen del horario del local; reservar pasa siempre por la función del servidor.

create table if not exists public.servicios (
  id uuid primary key default gen_random_uuid(),
  local_id text not null references public.locales(id) on delete cascade,
  nombre text not null check (length(trim(nombre)) between 3 and 80),
  descripcion text not null default '' check (length(descripcion) <= 500),
  duracion_min integer not null check (duracion_min between 5 and 240),
  precio_centavos integer check (precio_centavos is null or precio_centavos >= 0),
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);

create table if not exists public.turnos (
  id uuid primary key default gen_random_uuid(),
  servicio_id uuid not null references public.servicios(id) on delete cascade,
  local_id text not null references public.locales(id) on delete cascade,
  cliente_id uuid references auth.users(id) on delete set null,
  inicio timestamptz not null,
  fin timestamptz not null,
  estado text not null default 'reservado' check (estado in ('reservado', 'cancelado')),
  creado_en timestamptz not null default now(),
  constraint turnos_fin_posterior check (fin > inicio)
);

-- Un solo turno activo por horario y servicio (dos personas no pueden tomar el mismo).
create unique index if not exists turnos_horario_unico on public.turnos (servicio_id, inicio) where estado = 'reservado';

alter table public.servicios enable row level security;
alter table public.turnos enable row level security;

grant select on public.servicios to anon, authenticated;
create policy servicios_lectura on public.servicios for select to anon, authenticated using (activo);

grant select on public.turnos to authenticated;
create policy turnos_del_cliente on public.turnos for select to authenticated using (cliente_id = (select auth.uid()));
create policy turnos_del_personal on public.turnos for select to authenticated using (privado.es_staff(local_id));

-- Horarios libres de un servicio en los próximos días. Hora de Rafaela; desde 30 min en adelante.
create or replace function public.turnos_libres(p_servicio uuid, p_dias integer default 7)
returns table (inicio timestamptz, fin timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare
  s public.servicios;
  l public.locales;
  d date;
  f jsonb;
  t_ini timestamptz;
  t_fin timestamptz;
  cursor_ini timestamptz;
  paso interval;
  zona constant text := 'America/Argentina/Buenos_Aires';
begin
  select * into s from public.servicios where id = p_servicio and activo;
  if not found then return; end if;
  select * into l from public.locales where id = s.local_id;
  paso := make_interval(mins => s.duracion_min);
  for d in select generate_series((now() at time zone zona)::date, (now() at time zone zona)::date + (greatest(1, least(p_dias, 31)) - 1), interval '1 day')::date loop
    for f in select * from jsonb_array_elements(l.horario) loop
      if (f->'dias') @> to_jsonb(extract(dow from d)::int) then
        t_ini := (d + (f->>'desde')::time) at time zone zona;
        t_fin := (d + (f->>'hasta')::time) at time zone zona;
        cursor_ini := t_ini;
        while cursor_ini + paso <= t_fin loop
          if cursor_ini >= now() + interval '30 minutes'
             and not exists (select 1 from public.turnos x where x.servicio_id = s.id and x.inicio = cursor_ini and x.estado = 'reservado') then
            inicio := cursor_ini;
            fin := cursor_ini + paso;
            return next;
          end if;
          cursor_ini := cursor_ini + paso;
        end loop;
      end if;
    end loop;
  end loop;
end $$;

-- Reserva de un turno libre para la persona que la pide.
create or replace function public.reservar_turno(p_servicio uuid, p_inicio timestamptz)
returns public.turnos
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  s public.servicios;
  v_fin timestamptz;
  fila public.turnos;
begin
  if v_uid is null then
    raise exception 'Necesitás una sesión para reservar' using errcode = '28000';
  end if;
  select * into s from public.servicios where id = p_servicio and activo;
  if not found then
    raise exception 'Este servicio no está disponible' using errcode = 'P0001';
  end if;
  if (select count(*) from public.turnos where cliente_id = v_uid and estado = 'reservado' and inicio > now()) >= 5 then
    raise exception 'Ya tenés 5 turnos reservados. Cancelá alguno para sacar otro.' using errcode = 'P0001';
  end if;
  select lb.fin into v_fin from public.turnos_libres(p_servicio, 31) lb where lb.inicio = p_inicio;
  if v_fin is null then
    raise exception 'Ese horario ya no está disponible. Elegí otro.' using errcode = 'P0001';
  end if;
  begin
    insert into public.turnos (servicio_id, local_id, cliente_id, inicio, fin)
    values (s.id, s.local_id, v_uid, p_inicio, v_fin)
    returning * into fila;
  exception when unique_violation then
    raise exception 'Ese horario ya no está disponible. Elegí otro.' using errcode = 'P0001';
  end;
  return fila;
end $$;

-- Cancelación por la persona que reservó, con al menos 1 hora de anticipación.
create or replace function public.cancelar_turno(p_id uuid)
returns public.turnos
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  fila public.turnos;
begin
  if v_uid is null then
    raise exception 'Necesitás una sesión' using errcode = '28000';
  end if;
  select * into fila from public.turnos where id = p_id and cliente_id = v_uid;
  if not found then
    raise exception 'No encontramos ese turno' using errcode = 'P0001';
  end if;
  if fila.estado <> 'reservado' then
    raise exception 'Ese turno ya estaba cancelado' using errcode = 'P0001';
  end if;
  if fila.inicio < now() + interval '1 hour' then
    raise exception 'Solo podés cancelar con al menos 1 hora de anticipación' using errcode = 'P0001';
  end if;
  update public.turnos set estado = 'cancelado' where id = p_id returning * into fila;
  return fila;
end $$;

revoke execute on function public.turnos_libres(uuid, integer) from public;
grant execute on function public.turnos_libres(uuid, integer) to anon, authenticated;
revoke execute on function public.reservar_turno(uuid, timestamptz) from public;
grant execute on function public.reservar_turno(uuid, timestamptz) to authenticated;
revoke execute on function public.cancelar_turno(uuid) from public;
grant execute on function public.cancelar_turno(uuid) to authenticated;

-- Consulta clínica de El Yagua (provisoria: duración y precio a confirmar con el local).
insert into public.servicios (local_id, nombre, descripcion, duracion_min, precio_centavos)
values ('loc-el-yagua', 'Consulta en la clínica', 'Consulta con el equipo de la clínica veterinaria.', 30, null);
