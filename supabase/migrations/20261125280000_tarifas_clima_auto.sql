-- Tarifas: expone si la lluvia automática está activa y la última lectura del clima.
do $$ declare d text;
begin
  d := pg_get_functiondef('public.ops_tarifas_obtener()'::regprocedure);
  if position($q$'lluvia_activa', ops.flag_enabled('weather.rain_mode'));$q$ in d) = 0 then raise exception 'ancla no encontrada'; end if;
  d := replace(d, $q$'lluvia_activa', ops.flag_enabled('weather.rain_mode'));$q$,
    $q$'lluvia_activa', ops.flag_enabled('weather.rain_mode'),
    'lluvia_auto', ops.flag_enabled('weather.auto'),
    'clima_ultimo', (select jsonb_build_object('mm', w.precip_mm_h, 'temp', w.temp_c, 'observado', w.observed_at) from ops.weather_observations w order by w.id desc limit 1));$q$);
  execute d;
end $$;
