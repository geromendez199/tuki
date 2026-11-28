-- Rubro para fotografía y video sin imprenta (Desde Arriba hace fotografía y video aéreo, no imprenta).
insert into public.rubros (nombre, categoria, orden)
select 'Fotografía y Video', 'Tecnología, Electrónica y Comunicación', coalesce(max(orden), 0) + 1 from public.rubros
on conflict (nombre) do nothing;
update public.locales set rubro = 'Fotografía y Video' where id = 'loc-desde-arriba';
