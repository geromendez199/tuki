-- Orden de la carta: primero lo disponible y con foto. En catálogos grandes (más de 60 productos) el orden es variado
-- y estable (hash del id) para que la tienda no abra con lo más barato (p. ej. Red Sport abría con barbijos).
-- En cartas chicas (comidas) se mantiene de menor a mayor precio.
do $do$ declare d text;
begin
  d := pg_get_functiondef((select oid from pg_proc where proname = 'menu_de_local' and pronamespace = 'public'::regnamespace));
  if position('from f order by precio_centavos, nombre' in d) = 0 then raise exception 'ancla menu_de_local'; end if;
  d := replace(d, 'from f order by precio_centavos, nombre',
    'from f order by (not disponible), (imagen_url is null), case when (select count(*) from f) > 60 then md5(id) end, precio_centavos, nombre');
  execute d;
end $do$;
