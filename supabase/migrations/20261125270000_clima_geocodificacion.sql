-- Clima automático (MET Norway) y geocodificación de direcciones (Nominatim/OSM), sin cuentas ni claves.
-- Todo corre dentro de la base con pg_cron + pg_net. Nada de esto se expone a la API.
create extension if not exists pg_net;
create extension if not exists pg_cron;

insert into ops.feature_flags (key, description, enabled, is_kill_switch)
values ('weather.auto', 'Activa y desactiva solo el recargo por lluvia según el pronóstico de la próxima hora (MET Norway).', false, false)
on conflict (key) do nothing;

-- Estado de pedidos HTTP en curso (uno por integración).
create table if not exists ops.http_pending (
  integration text primary key,
  request_id  bigint not null,
  requested_at timestamptz not null default now()
);
alter table ops.http_pending enable row level security;
revoke all on ops.http_pending from public, anon, authenticated;

create table if not exists ops.geocode_cache (
  query text primary key, lat double precision, lng double precision, created_at timestamptz not null default now()
);
create table if not exists ops.geocode_jobs (
  order_id text primary key references public.pedidos(id) on delete cascade,
  query text not null, request_id bigint, attempts smallint not null default 0,
  status text not null default 'pending' check (status in ('pending','ok','fail')), updated_at timestamptz not null default now()
);
alter table ops.geocode_cache enable row level security;
alter table ops.geocode_jobs enable row level security;
revoke all on ops.geocode_cache, ops.geocode_jobs from public, anon, authenticated;

-- ---------------------------------------------------------------- Clima
-- Histéresis: se activa con >= 0,5 mm/h y se desactiva con < 0,1 mm/h, para no parpadear.
create or replace function ops.clima_tick() returns void language plpgsql security definer set search_path = '' as $$
declare
  v_pend ops.http_pending; v_resp record; v_mm numeric; v_temp numeric; v_json jsonb; v_on boolean; v_auto boolean;
begin
  select * into v_pend from ops.http_pending where integration = 'clima';
  if found then
    select * into v_resp from net._http_response where id = v_pend.request_id;
    if found and v_resp.status_code = 200 and v_resp.content is not null then
      begin
        v_json := v_resp.content::jsonb;
        v_mm := (v_json #>> '{properties,timeseries,0,data,next_1_hours,details,precipitation_amount}')::numeric;
        v_temp := (v_json #>> '{properties,timeseries,0,data,instant,details,air_temperature}')::numeric;
      exception when others then v_mm := null; end;
      if v_mm is not null then
        insert into ops.weather_observations (zone_id, observed_at, precip_mm_h, temp_c, source) values (null, now(), v_mm, v_temp, 'met.no');
        select enabled into v_auto from ops.feature_flags where key = 'weather.auto';
        select enabled into v_on from ops.feature_flags where key = 'weather.rain_mode';
        if coalesce(v_auto, false) then
          if not coalesce(v_on, false) and v_mm >= 0.5 then
            update ops.feature_flags set enabled = true, updated_at = now() where key = 'weather.rain_mode';
          elsif coalesce(v_on, false) and v_mm < 0.1 then
            update ops.feature_flags set enabled = false, updated_at = now() where key = 'weather.rain_mode';
          end if;
        end if;
      end if;
    end if;
    delete from ops.http_pending where integration = 'clima';
  end if;
  insert into ops.http_pending (integration, request_id)
  select 'clima', net.http_get(
    url := 'https://api.met.no/weatherapi/locationforecast/2.0/compact',
    params := jsonb_build_object('lat', '-31.2503', 'lon', '-61.4867'),
    headers := jsonb_build_object('User-Agent', 'TukiApp/1.0 https://tukiapp-gamma.vercel.app', 'Accept', 'application/json'),
    timeout_milliseconds := 8000)
  on conflict (integration) do update set request_id = excluded.request_id, requested_at = now();
end $$;

-- ---------------------------------------------------------------- Geocodificación
-- Se envía solo la calle + "Rafaela, Santa Fe, Argentina". Un pedido por minuto (Nominatim pide <= 1 req/s).
create or replace function ops.geocodificar_tick() returns void language plpgsql security definer set search_path = '' as $$
declare
  j ops.geocode_jobs; v_resp record; v_json jsonb; v_lat double precision; v_lng double precision; v_c record; v_p record; v_q text;
begin
  -- 1) Resultado del pedido anterior
  for j in select * from ops.geocode_jobs where status = 'pending' and request_id is not null loop
    select * into v_resp from net._http_response where id = j.request_id;
    if not found then
      if j.updated_at < now() - interval '5 minutes' then update ops.geocode_jobs set request_id = null, updated_at = now() where order_id = j.order_id; end if;
      continue;
    end if;
    v_lat := null; v_lng := null;
    if v_resp.status_code = 200 and v_resp.content is not null then
      begin
        v_json := v_resp.content::jsonb;
        v_lat := (v_json #>> '{0,lat}')::double precision; v_lng := (v_json #>> '{0,lon}')::double precision;
      exception when others then v_lat := null; end;
    end if;
    -- Solo se acepta un punto dentro de Rafaela y alrededores.
    if v_lat is not null and v_lat between -31.35 and -31.15 and v_lng between -61.60 and -61.35 then
      insert into ops.geocode_cache (query, lat, lng) values (j.query, v_lat, v_lng) on conflict (query) do update set lat = excluded.lat, lng = excluded.lng;
      update public.pedidos set customer_location = extensions.st_setsrid(extensions.st_makepoint(v_lng, v_lat), 4326)::extensions.geography where id = j.order_id and customer_location is null;
      update ops.geocode_jobs set status = 'ok', updated_at = now() where order_id = j.order_id;
    else
      update ops.geocode_jobs set status = case when j.attempts >= 2 then 'fail' else 'pending' end, request_id = null, updated_at = now() where order_id = j.order_id;
    end if;
  end loop;

  -- 2) Usar caché para direcciones ya conocidas
  for v_p in select p.id, lower(trim(p.direccion)) q from public.pedidos p
    where p.entrega = 'envio' and p.customer_location is null and p.estado in ('confirmado','preparacion','listo_reparto','en_camino') and coalesce(trim(p.direccion), '') <> ''
      and not exists (select 1 from ops.geocode_jobs g where g.order_id = p.id and g.status in ('ok','fail')) loop
    select * into v_c from ops.geocode_cache where query = v_p.q;
    if found and v_c.lat is not null then
      update public.pedidos set customer_location = extensions.st_setsrid(extensions.st_makepoint(v_c.lng, v_c.lat), 4326)::extensions.geography where id = v_p.id;
      insert into ops.geocode_jobs (order_id, query, status) values (v_p.id, v_p.q, 'ok') on conflict (order_id) do update set status = 'ok';
    end if;
  end loop;

  -- 3) Pedir uno nuevo (el más viejo sin intentos pendientes)
  if exists (select 1 from ops.geocode_jobs where status = 'pending' and request_id is not null) then return; end if;
  select p.id, lower(trim(p.direccion)) q into v_p from public.pedidos p
    where p.entrega = 'envio' and p.customer_location is null and p.estado in ('confirmado','preparacion','listo_reparto','en_camino') and coalesce(trim(p.direccion), '') <> ''
      and not exists (select 1 from ops.geocode_jobs g where g.order_id = p.id and (g.status in ('ok','fail') or g.attempts >= 3))
    order by p.creado_en limit 1;
  if v_p.id is null then return; end if;
  v_q := v_p.q || ', Rafaela, Santa Fe, Argentina';
  insert into ops.geocode_jobs (order_id, query, attempts, status, request_id, updated_at)
  values (v_p.id, v_p.q, 1, 'pending', net.http_get(
      url := 'https://nominatim.openstreetmap.org/search',
      params := jsonb_build_object('format', 'jsonv2', 'limit', '1', 'countrycodes', 'ar', 'q', v_q),
      headers := jsonb_build_object('User-Agent', 'TukiApp/1.0 https://tukiapp-gamma.vercel.app', 'Accept', 'application/json'),
      timeout_milliseconds := 8000), now())
  on conflict (order_id) do update set attempts = ops.geocode_jobs.attempts + 1, status = 'pending', request_id = excluded.request_id, updated_at = now();
end $$;

revoke all on function ops.clima_tick(), ops.geocodificar_tick() from public, anon, authenticated;

select cron.schedule('tuki-clima', '*/10 * * * *', $$select ops.clima_tick()$$);
select cron.schedule('tuki-geocodificar', '* * * * *', $$select ops.geocodificar_tick()$$);
