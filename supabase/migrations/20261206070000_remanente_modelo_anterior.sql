-- Remanente del modelo anterior: quita del catálogo las familias que ya no son parte del producto
-- (solo fútbol 5, pádel y tenis). Los buckets de Storage vacíos (kyb-docs, avatares) no se borran con SQL:
-- Storage lo bloquea (storage.protect_delete); se eliminan por la API de Storage, fuera de esta migración.
-- Autorizado por el dueño (sin pg_dump previo, decisión del dueño en 5c1935c).
--
-- Reglas:
--   * Una familia con canchas asociadas NO se borra: se desactiva, y sus canchas se desactivan (activo = false).
--     No se borran reservas ni canchas.
--   * Una familia sin canchas se borra.

do $$
declare
  s text;
begin
  foreach s in array array['futbol-7', 'basquet', 'lavadero-autos', 'servicio-por-horario'] loop
    if exists (
      select 1 from public.resources r
      join public.categories c on c.id = r.category_id
      where c.slug = s
    ) then
      update public.resources r
         set activo = false
        from public.categories c
       where c.id = r.category_id and c.slug = s;
      update public.categories set activa = false where slug = s;
    else
      delete from public.categories where slug = s;
    end if;
  end loop;
end;
$$;

