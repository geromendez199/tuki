-- Permisos de lectura explícitos. Este proyecto no otorga privilegios por defecto a las tablas nuevas.
-- Qué filas ve cada persona lo decide la RLS; las escrituras siguen siendo solo por funciones.
grant usage on schema public to anon, authenticated;
grant select on public.locales, public.menu_items to anon, authenticated;
grant select on
  public.pedidos, public.pedido_lineas, public.pedido_eventos,
  public.casos, public.caso_items, public.caso_eventos,
  public.operadores, public.miembros_local, public.solicitudes_alta
to authenticated;
