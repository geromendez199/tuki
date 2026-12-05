-- Favoritos del vecino (requisito 034). Lectura propia por RLS; escritura solo por RPC.
create table if not exists public.favoritos (
  usuario_id uuid not null references auth.users(id) on delete cascade,
  local_id text not null references public.locales(id) on delete cascade,
  creado_en timestamptz not null default now(),
  primary key (usuario_id, local_id)
);
create index if not exists favoritos_local_idx on public.favoritos (local_id);

alter table public.favoritos enable row level security;
revoke all on public.favoritos from anon, authenticated;
grant select on public.favoritos to authenticated;
drop policy if exists favoritos_propios on public.favoritos;
create policy favoritos_propios on public.favoritos for select to authenticated
  using (usuario_id = (select auth.uid()));

create or replace function public.alternar_favorito(p_local_id text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'Necesitás una sesión' using errcode = '28000';
  end if;
  if not exists (select 1 from public.locales where id = p_local_id) then
    raise exception 'Ese comercio no existe' using errcode = 'P0002';
  end if;
  delete from public.favoritos where usuario_id = v_uid and local_id = p_local_id;
  if found then
    return false;
  end if;
  if (select count(*) from public.favoritos where usuario_id = v_uid) >= 200 then
    raise exception 'Llegaste al máximo de 200 favoritos' using errcode = 'P0001';
  end if;
  insert into public.favoritos (usuario_id, local_id) values (v_uid, p_local_id);
  return true;
end;
$$;
revoke all on function public.alternar_favorito(text) from public, anon;
grant execute on function public.alternar_favorito(text) to authenticated;
