-- Búsqueda sin importar acentos ni mayúsculas: "botín" encuentra "BOTIN" y "cafe" encuentra "Café".
-- Función inmutable (sin extensión unaccent) + índices trigram sobre la expresión para que siga siendo rápida.
create or replace function public.sin_acentos(t text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select lower(translate(coalesce(t, ''), 'áàäâãéèëêíìïîóòöôõúùüûñçÁÀÄÂÃÉÈËÊÍÌÏÎÓÒÖÔÕÚÙÜÛÑÇ',
                                          'aaaaaeeeeiiiiooooouuuuncAAAAAEEEEIIIIOOOOOUUUUNC'))
$$;
grant execute on function public.sin_acentos(text) to anon, authenticated;

create index if not exists menu_items_nombre_sa_trgm on public.menu_items using gin (public.sin_acentos(nombre) public.gin_trgm_ops);
create index if not exists menu_items_descripcion_sa_trgm on public.menu_items using gin (public.sin_acentos(descripcion) public.gin_trgm_ops);
drop index if exists public.menu_items_nombre_trgm;
drop index if exists public.menu_items_descripcion_trgm;

do $do$ declare d text; f text;
begin
  foreach f in array array['public.buscar_productos'::text, 'public.menu_de_local'] loop
    select pg_get_functiondef(p.oid) into d from pg_proc p where p.oid = (select oid from pg_proc where proname = split_part(f, '.', 2) and pronamespace = 'public'::regnamespace);
    if position($q$m.nombre ilike '%' || trim(p_texto) || '%'$q$ in d) = 0 then raise exception 'ancla %', f; end if;
    d := replace(d, $q$m.nombre ilike '%' || trim(p_texto) || '%'$q$,
                    $q$public.sin_acentos(m.nombre) like '%' || public.sin_acentos(trim(p_texto)) || '%'$q$);
    d := replace(d, $q$m.descripcion ilike '%' || trim(p_texto) || '%'$q$,
                    $q$public.sin_acentos(m.descripcion) like '%' || public.sin_acentos(trim(p_texto)) || '%'$q$);
    execute d;
  end loop;
end $do$;
