-- Quita la categoría fútbol 7: Tuki sólo opera fútbol 5, pádel y tenis.
-- Único recurso afectado: "Cancha 7" del local de prueba "Prueba Complejo Sur", sin reservas, búsquedas ni torneos.
-- Se borra sólo si no quedan referencias; si la categoría tuviera datos reales, la migración falla.

delete from public.resources
 where category_id = (select id from public.categories where slug = 'futbol-7');

delete from public.categories where slug = 'futbol-7';
