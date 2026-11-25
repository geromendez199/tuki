-- Prueba de favoritos: alternar, aislamiento entre usuarios y bloqueo de anon. Todo se revierte.
do $$
declare
  a uuid; b uuid; r text := ''; v boolean; n int; loc text;
begin
  select id into loc from public.locales order by id limit 1;
  insert into auth.users (id, aud, role, is_anonymous) values (gen_random_uuid(), 'authenticated', 'authenticated', true) returning id into a;
  insert into auth.users (id, aud, role, is_anonymous) values (gen_random_uuid(), 'authenticated', 'authenticated', true) returning id into b;

  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  set local role authenticated;
  v := public.alternar_favorito(loc); r := r || 'agregar=' || v || ' ';
  select count(*) into n from public.favoritos; r := r || 'a_ve=' || n || ' ';
  reset role;

  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.favoritos; r := r || 'b_ve=' || n || ' ';
  reset role;

  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  set local role authenticated;
  v := public.alternar_favorito(loc); r := r || 'quitar=' || v || ' ';
  reset role;

  set local role anon;
  begin
    perform public.alternar_favorito(loc); r := r || 'anon=PERMITIDO ';
  exception when insufficient_privilege then r := r || 'anon=bloqueado ';
  end;
  reset role;

  raise exception 'RESULTADOS %', r;
end $$;
