-- Pivot a turnos y reservas: retira el modelo de delivery (pedidos, repartidores, comercios de comida,
-- operaciones, finanzas de plataforma, cupones, publicidad, soporte de pedidos).
--
-- DESTRUCTIVA. No es reversible sin respaldo. Antes de ejecutarla en el proyecto "Tuki":
--   1. pg_dump completo de la base (esquemas public, ops, privado y cron).
--   2. Autorización explícita del dueño para perder los datos de prueba del modelo anterior.
-- Las migraciones anteriores NO se editan: el historial se conserva y esta migración deja la base limpia.
-- Va separada del esquema nuevo (20261205010000) para revisarla y ejecutarla por su cuenta.

-- 1. Desprogramar los jobs de pg_cron del modelo anterior (si la extensión está instalada).
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(j.jobname)
      from cron.job j
     where j.jobname in ('tuki-clima', 'tuki-geocodificar', 'tuki-notificaciones-limpieza');
  end if;
end $$;

-- 2. Esquema operativo de delivery (53 tablas, vistas, enums, funciones y webhooks).
drop schema if exists ops cascade;

-- 3. Tablas públicas del modelo anterior. Se listan una por una: nunca se borra nada que no sea de delivery.
drop table if exists
  public.pedido_eventos,
  public.pedido_lineas,
  public.caso_eventos,
  public.caso_items,
  public.casos,
  public.pedidos,
  public.menu_items,
  public.turnos,
  public.servicios,
  public.favoritos,
  public.notificaciones,
  public.invitaciones,
  public.intentos_codigo,
  public.solicitudes_alta,
  public.miembros_local,
  public.operadores,
  public.repartidores,
  public.locales,
  public.rubros,
  public.perfiles,
  public.auditoria_admin,
  public.direcciones,
  public.direcciones_guardadas
cascade;

-- 4. Funciones y tipos del modelo anterior que hayan quedado en public o privado.
-- Se excluyen los objetos que pertenecen a una extensión (pg_trgm, pgcrypto, postgis, etc.).
do $$
declare
  r record;
begin
  for r in
    select p.oid::regprocedure as firma
      from pg_proc p
     where p.pronamespace in (select oid from pg_namespace where nspname in ('public', 'privado'))
       and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
  loop
    execute format('drop function if exists %s cascade', r.firma);
  end loop;

  for r in
    select t.oid::regtype as tipo
      from pg_type t
     where t.typnamespace in (select oid from pg_namespace where nspname in ('public', 'privado'))
       and t.typtype in ('e', 'c', 'd')
       and not exists (select 1 from pg_depend d where d.objid = t.oid and d.deptype = 'e')
       and not exists (select 1 from pg_class c where c.oid = t.typrelid and c.relkind in ('r', 'v', 'm', 'p', 'f'))
  loop
    execute format('drop type if exists %s cascade', r.tipo);
  end loop;
end $$;

-- 5. Vistas que sobrevivan en public (las del modelo anterior vivían en ops y ya no existen).
do $$
declare
  r record;
begin
  for r in
    select c.oid::regclass as vista
      from pg_class c
     where c.relnamespace = 'public'::regnamespace
       and c.relkind in ('v', 'm')
       and not exists (select 1 from pg_depend d where d.objid = c.oid and d.deptype = 'e')
  loop
    execute format('drop view if exists %s cascade', r.vista);
  end loop;
end $$;

-- Esquema privado: se recrea vacío para la migración siguiente.
drop schema if exists privado cascade;
create schema privado;
