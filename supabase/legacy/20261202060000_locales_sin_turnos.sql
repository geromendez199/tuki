-- Algunos negocios no toman turnos online: se les consulta por WhatsApp y se acuerda día y horario con la persona
-- (por ejemplo Desde Arriba). En esos locales la app muestra los servicios para consultar y el servidor no reserva.
alter table public.locales add column if not exists reserva_turnos boolean not null default true;
update public.locales set reserva_turnos = false where id = 'loc-desde-arriba';

create or replace function public.catalogo_locales() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(x) order by x.nombre), '[]'::jsonb) from (
    select l.id, l.nombre, l.rubro, l.barrio, l.referencia, l.ficticio, l.envio_propio, l.barrios_envio, l.envio_centavos,
           l.demora_min_min, l.demora_max_min, l.punto_retiro, l.horario, l.pausado_hasta, l.fuente, l.verificado_el,
           l.lat, l.lng, l.logo_url, l.contactos, l.guia_talles, l.logo_redondo, l.reserva_turnos,
           (select count(*) from public.menu_items m where m.local_id = l.id) as productos_total,
           (select m.imagen_url from public.menu_items m
              where m.local_id = l.id and m.disponible and m.imagen_url is not null
              order by m.precio_centavos, m.nombre limit 1) as foto_destacada,
           coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'nombre', s.nombre, 'descripcion', s.descripcion,
                                                          'duracion_min', s.duracion_min, 'precio_centavos', s.precio_centavos,
                                                          'activo', s.activo))
                       from public.servicios s where s.local_id = l.id), '[]'::jsonb) as servicios
      from public.locales l
  ) x;
$$;

do $do$ declare d text;
begin
  d := pg_get_functiondef('public.turnos_libres(uuid,integer)'::regprocedure);
  if position($q$  select * into l from public.locales where id = s.local_id;$q$ in d) = 0 then raise exception 'ancla turnos_libres'; end if;
  d := replace(d, $q$  select * into l from public.locales where id = s.local_id;$q$,
    $q$  select * into l from public.locales where id = s.local_id;
  if not l.reserva_turnos then return; end if;$q$);
  execute d;

  d := pg_get_functiondef('public.reservar_turno(uuid,timestamptz)'::regprocedure);
  if position($q$    raise exception 'Este servicio no está disponible' using errcode = 'P0001';
  end if;$q$ in d) = 0 then raise exception 'ancla reservar_turno'; end if;
  d := replace(d, $q$    raise exception 'Este servicio no está disponible' using errcode = 'P0001';
  end if;$q$, $q$    raise exception 'Este servicio no está disponible' using errcode = 'P0001';
  end if;
  if not (select l.reserva_turnos from public.locales l where l.id = s.local_id) then
    raise exception 'Este negocio no toma turnos por Tuki: escribile por WhatsApp para acordar día y horario' using errcode = 'P0001';
  end if;$q$);
  execute d;
end $do$;
