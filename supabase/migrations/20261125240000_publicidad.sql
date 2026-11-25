-- Publicidad: banners en el inicio y comercios destacados, con vigencia, prioridad y estadísticas diarias.
create table if not exists ops.ad_stats (
  ad_id       uuid not null references ops.ad_placements(id) on delete cascade,
  day         date not null,
  impressions integer not null default 0,
  clicks      integer not null default 0,
  primary key (ad_id, day)
);
alter table ops.ad_stats enable row level security;
revoke all on ops.ad_stats from public, anon, authenticated;

create or replace function public.ops_ads_lista() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.puede_admin('marketing.manage') then raise exception 'Sin permiso' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'tipo', a.kind, 'titulo', a.title, 'comercio', a.local_id, 'comercio_nombre', l.nombre, 'imagen', a.image_path, 'prioridad', a.priority,
      'desde', a.starts_at, 'hasta', a.ends_at, 'activo', a.is_active,
      'vigente', a.is_active and now() between a.starts_at and a.ends_at,
      'impresiones', coalesce((select sum(s.impressions) from ops.ad_stats s where s.ad_id = a.id), 0), 'clics', coalesce((select sum(s.clicks) from ops.ad_stats s where s.ad_id = a.id), 0))
    order by a.is_active desc, a.priority desc, a.starts_at desc) from ops.ad_placements a left join public.locales l on l.id = a.local_id), '[]'::jsonb);
end $$;

create or replace function public.ops_ad_guardar(p_id uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := p_id; v_tipo text := p ->> 'tipo'; v_titulo text := trim(coalesce(p ->> 'titulo', '')); v_local text := nullif(trim(coalesce(p ->> 'comercio', '')), '');
  v_img text := nullif(trim(coalesce(p ->> 'imagen', '')), ''); v_prio integer := coalesce((p ->> 'prioridad')::integer, 0);
  v_desde timestamptz := (p ->> 'desde')::timestamptz; v_hasta timestamptz := (p ->> 'hasta')::timestamptz; v_activo boolean := coalesce((p ->> 'activo')::boolean, true);
begin
  if not privado.puede_admin('marketing.manage') then raise exception 'Sin permiso para administrar publicidad' using errcode = '42501'; end if;
  if v_tipo not in ('home_banner', 'featured_merchant') then raise exception 'Elegí banner o comercio destacado' using errcode = '22023'; end if;
  if char_length(v_titulo) not between 3 and 80 then raise exception 'El título debe tener entre 3 y 80 caracteres' using errcode = '22023'; end if;
  if v_prio not between 0 and 100 then raise exception 'La prioridad va de 0 a 100' using errcode = '22023'; end if;
  if v_desde is null or v_hasta is null or v_hasta <= v_desde then raise exception 'La fecha de fin tiene que ser posterior a la de inicio' using errcode = '22023'; end if;
  if v_tipo = 'featured_merchant' and v_local is null then raise exception 'Elegí el comercio a destacar' using errcode = '22023'; end if;
  if v_tipo = 'home_banner' and (v_img is null or v_img !~ '^https://[^\s]+$' or char_length(v_img) > 500) then raise exception 'El banner necesita la dirección https de una imagen' using errcode = '22023'; end if;
  if v_tipo = 'featured_merchant' then v_img := null; end if;
  if v_local is not null and not exists (select 1 from public.locales where id = v_local) then raise exception 'Ese comercio no existe' using errcode = 'P0002'; end if;
  if p_id is null then
    insert into ops.ad_placements (kind, local_id, image_path, title, priority, starts_at, ends_at, is_active, created_by)
    values (v_tipo::ops.ad_kind, v_local, v_img, v_titulo, v_prio, v_desde, v_hasta, v_activo, (select auth.uid())) returning id into v_id;
  else
    update ops.ad_placements set kind = v_tipo::ops.ad_kind, local_id = v_local, image_path = v_img, title = v_titulo, priority = v_prio, starts_at = v_desde, ends_at = v_hasta, is_active = v_activo where id = p_id;
    if not found then raise exception 'No encontramos esa publicidad' using errcode = 'P0002'; end if;
  end if;
  insert into public.auditoria_admin (autor_id, autor_rol, accion, detalle) values ((select auth.uid()), 'operador', 'ad_guardar', jsonb_build_object('ad', v_id, 'tipo', v_tipo, 'titulo', v_titulo));
  return v_id;
end $$;

create or replace function public.ops_ad_estado(p_id uuid, p_activo boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.puede_admin('marketing.manage') then raise exception 'Sin permiso para administrar publicidad' using errcode = '42501'; end if;
  update ops.ad_placements set is_active = p_activo where id = p_id;
  if not found then raise exception 'No encontramos esa publicidad' using errcode = 'P0002'; end if;
  insert into public.auditoria_admin (autor_id, autor_rol, accion, detalle) values ((select auth.uid()), 'operador', 'ad_estado', jsonb_build_object('ad', p_id, 'activo', p_activo));
end $$;

-- Lo que ve el cliente en el inicio. Un comercio suspendido no se promociona.
create or replace function public.anuncios_activos() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'Necesitás una sesión' using errcode = '28000'; end if;
  return jsonb_build_object(
    'banners', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'titulo', a.title, 'imagen', a.image_path, 'comercio', a.local_id) order by a.priority desc, a.starts_at desc)
      from ops.ad_placements a where a.kind = 'home_banner' and a.is_active and now() between a.starts_at and a.ends_at
        and (a.local_id is null or not exists (select 1 from ops.merchant_kyb k where k.local_id = a.local_id and k.status = 'suspended'))), '[]'::jsonb),
    'destacados', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'comercio', a.local_id) order by a.priority desc, a.starts_at desc)
      from ops.ad_placements a where a.kind = 'featured_merchant' and a.is_active and now() between a.starts_at and a.ends_at
        and not exists (select 1 from ops.merchant_kyb k where k.local_id = a.local_id and k.status = 'suspended')), '[]'::jsonb));
end $$;

create or replace function public.anuncio_evento(p_id uuid, p_tipo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_dia date := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
begin
  if (select auth.uid()) is null or p_tipo not in ('impresion', 'clic') then return; end if;
  if not exists (select 1 from ops.ad_placements where id = p_id and is_active and now() between starts_at and ends_at) then return; end if;
  insert into ops.ad_stats (ad_id, day, impressions, clicks) values (p_id, v_dia, case when p_tipo = 'impresion' then 1 else 0 end, case when p_tipo = 'clic' then 1 else 0 end)
  on conflict (ad_id, day) do update set impressions = ops.ad_stats.impressions + excluded.impressions, clicks = ops.ad_stats.clicks + excluded.clicks;
end $$;

revoke all on function public.ops_ads_lista(), public.ops_ad_guardar(uuid, jsonb), public.ops_ad_estado(uuid, boolean), public.anuncios_activos(), public.anuncio_evento(uuid, text) from public, anon;
grant execute on function public.ops_ads_lista(), public.ops_ad_guardar(uuid, jsonb), public.ops_ad_estado(uuid, boolean), public.anuncios_activos(), public.anuncio_evento(uuid, text) to authenticated;
