-- Quita la familia "Lavadero de autos" del catálogo (pedido del dueño).
-- Si alguna cancha la usa, no se borra: se desactiva (activa = false) para no romper referencias.
do $$
begin
  if exists (
    select 1 from public.resources r
    join public.categories c on c.id = r.category_id
    where c.slug = 'lavadero-autos'
  ) then
    update public.categories set activa = false where slug = 'lavadero-autos';
  else
    delete from public.categories where slug = 'lavadero-autos';
  end if;
end;
$$;
