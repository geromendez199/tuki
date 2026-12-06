-- Quita "Fútbol 7" y "Básquet" del catálogo (pedido del dueño).
-- Si alguna cancha usa la categoría, no se borra: se desactiva (activa = false) para no romper referencias.
do $$
declare
  s text;
begin
  foreach s in array array['futbol-7', 'basquet'] loop
    if exists (
      select 1 from public.resources r
      join public.categories c on c.id = r.category_id
      where c.slug = s
    ) then
      update public.categories set activa = false where slug = s;
    else
      delete from public.categories where slug = s;
    end if;
  end loop;
end;
$$;
