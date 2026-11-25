-- Productos cuyo rendimiento no se conoce se cargan con porciones = 0: aparecen en la carta
-- pero la cena para varios (que filtra porciones > 0) no los propone.
alter table public.menu_items drop constraint if exists menu_items_porciones_check;
alter table public.menu_items add constraint menu_items_porciones_check check (porciones >= 0);
