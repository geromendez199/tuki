-- Perfil del cliente: nombre, apellido y celular (lo mínimo que piden PedidosYa, Rappi y Uber Eats para pedir).
-- Se guarda al crear la cuenta. La escritura pasa solo por guardar_perfil (valida y normaliza el celular).
create table if not exists public.perfiles (
  usuario_id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null check (char_length(nombre) between 2 and 60),
  apellido text not null check (char_length(apellido) between 2 and 60),
  telefono text not null check (telefono ~ '^\+549[0-9]{10}$'),
  terminos_aceptados_el timestamptz not null,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
alter table public.perfiles enable row level security;
revoke all on public.perfiles from anon, authenticated;
grant select on public.perfiles to authenticated;
drop policy if exists "perfil propio" on public.perfiles;
create policy "perfil propio" on public.perfiles for select to authenticated using (usuario_id = (select auth.uid()));

-- Celular argentino: acepta "3492 123456", "03492 15-123456", "+54 9 3492 123456". Guarda +549 + 10 dígitos.
create or replace function public.normalizar_celular(p text) returns text
language plpgsql immutable set search_path = '' as $$
declare d text := regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g');
begin
  if d like '549%' and length(d) = 13 then d := substr(d, 4);
  elsif d like '54%' and length(d) = 12 then d := substr(d, 3);
  end if;
  if d like '0%' then d := substr(d, 2); end if;
  -- Quita el 15 después de la característica (2 a 4 dígitos): 3492 15 123456 -> 3492 123456.
  if length(d) = 12 then
    if substr(d, 5, 2) = '15' then d := substr(d, 1, 4) || substr(d, 7);
    elsif substr(d, 4, 2) = '15' then d := substr(d, 1, 3) || substr(d, 6);
    elsif substr(d, 3, 2) = '15' then d := substr(d, 1, 2) || substr(d, 5);
    end if;
  end if;
  if length(d) <> 10 then return null; end if;
  return '+549' || d;
end $$;

create or replace function public.guardar_perfil(p_nombre text, p_apellido text, p_telefono text, p_acepta_terminos boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_tel text := public.normalizar_celular(p_telefono);
  v_nombre text := trim(regexp_replace(coalesce(p_nombre, ''), '\s+', ' ', 'g'));
  v_apellido text := trim(regexp_replace(coalesce(p_apellido, ''), '\s+', ' ', 'g'));
  v_p public.perfiles;
begin
  if v_uid is null then raise exception 'Necesitás una sesión' using errcode = '28000'; end if;
  if char_length(v_nombre) not between 2 and 60 then raise exception 'Escribí tu nombre' using errcode = '22023'; end if;
  if char_length(v_apellido) not between 2 and 60 then raise exception 'Escribí tu apellido' using errcode = '22023'; end if;
  if v_tel is null then raise exception 'Revisá el celular: característica y número, por ej. 3492 123456' using errcode = '22023'; end if;
  if not coalesce(p_acepta_terminos, false) then raise exception 'Para crear la cuenta tenés que aceptar los términos y la privacidad' using errcode = '22023'; end if;
  insert into public.perfiles (usuario_id, nombre, apellido, telefono, terminos_aceptados_el)
  values (v_uid, v_nombre, v_apellido, v_tel, now())
  on conflict (usuario_id) do update set nombre = excluded.nombre, apellido = excluded.apellido, telefono = excluded.telefono, actualizado_en = now()
  returning * into v_p;
  return jsonb_build_object('nombre', v_p.nombre, 'apellido', v_p.apellido, 'telefono', v_p.telefono);
end $$;

create or replace function public.mi_perfil() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('nombre', p.nombre, 'apellido', p.apellido, 'telefono', p.telefono)
  from public.perfiles p where p.usuario_id = (select auth.uid());
$$;

revoke all on function public.guardar_perfil(text, text, text, boolean), public.mi_perfil() from public, anon;
grant execute on function public.guardar_perfil(text, text, text, boolean), public.mi_perfil() to authenticated;
grant execute on function public.normalizar_celular(text) to authenticated;
