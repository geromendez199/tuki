-- Se retira de la API la sobrecarga cambiar_estado_local(uuid, text): la app usa cambiar_estado_local(uuid, boolean)
-- (publicar o despublicar, con validaciones) y admin_cambiar_estado_local (plataforma, con motivo). Sin llamadores.
-- Se revoca el permiso y se borra la función: quien la necesite vuelve a crearla en una migración nueva.
drop function public.cambiar_estado_local(uuid, text);
