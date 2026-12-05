-- Categorías de productos: el CHECK de la lista veterinaria pasa a ser solo "texto de hasta 120 caracteres".
-- La lista veterinaria (El Yagua) sigue en la app (apps/vecino/src/admin/negocio/Productos.tsx) y los datos existentes no cambian.
-- Farmacia Dardati usa categorías de hasta tres niveles, por ejemplo "Dermocosmética › Facial › Limpieza".
alter table public.menu_items drop constraint if exists menu_items_categoria_check;
alter table public.menu_items add constraint menu_items_categoria_check check (categoria is null or char_length(categoria) between 1 and 120);
