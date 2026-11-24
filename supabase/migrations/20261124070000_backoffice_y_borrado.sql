-- Backoffice (altas y catálogo con auditoría) y borrado de datos a pedido.
-- Todo cambio pasa por funciones con validación del servidor y deja registro en auditoria_admin.

-- ---------------------------------------------------------------- auditoría
create table if not exists public.auditoria_admin (
  id bigint generated always as identity primary key,
  autor_id uuid,
  autor_rol text not null,
  accion text not null,
  detalle jsonb not null default '{}'::jsonb,
  creado_en timestamptz not null default now()
);
alter table public.auditoria_admin enable row level security;
revoke all on public.auditoria_admin from anon, authenticated;

-- ---------------------------------------------------------------- borrado: dirección anonimizable
-- La dirección obligatoria en envíos la valida crear_pedido al crear el pedido; una restricción de tabla
-- impediría anonimizarla después.
alter table public.pedidos drop constraint if exists pedidos_direccion_envio;

-- ---------------------------------------------------------------- borrado: FK que no bloqueen al usuario
alter table public.pedidos alter column cliente_id drop not null;
alter table public.casos alter column cliente_id drop not null;
alter table public.solicitudes_alta alter column solicitante_id drop not null;
alter table public.pedidos drop constraint if exists pedidos_cliente_id_fkey;
alter table public.pedidos add constraint pedidos_cliente_id_fkey
  foreign key (cliente_id) references auth.users(id) on delete set null;
alter table public.casos drop constraint if exists casos_cliente_id_fkey;
alter table public.casos add constraint casos_cliente_id_fkey
  foreign key (cliente_id) references auth.users(id) on delete set null;
alter table public.solicitudes_alta drop constraint if exists solicitudes_alta_solicitante_id_fkey;
alter table public.solicitudes_alta add constraint solicitudes_alta_solicitante_id_fkey
  foreign key (solicitante_id) references auth.users(id) on delete set null;

-- ---------------------------------------------------------------- altas (solo Atención)
create or replace function public.listar_altas(p_estado text default 'pendiente')
returns table (
  id uuid, numero bigint, nombre_comercial text, rubro text, barrio text, direccion text,
  referencia text, horario_texto text, responsable_nombre text, metodo_titularidad text,
  estado text, motivo_rechazo text, created_at timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.es_operador() then
    raise exception 'Solo Atención puede ver las altas' using errcode = '42501';
  end if;
  return query
    select s.id, s.numero, s.nombre_comercial, s.rubro, s.barrio, s.direccion, s.referencia,
           s.horario_texto, s.responsable_nombre, s.metodo_titularidad, s.estado, s.motivo_rechazo, s.created_at
    from public.solicitudes_alta s
    where p_estado is null or s.estado = p_estado
    order by s.created_at
    limit 100;
end;
$$;

create or replace function public.resolver_alta(p_id uuid, p_estado text, p_motivo text default null)
returns public.solicitudes_alta
language plpgsql security definer set search_path = '' as $$
declare
  v_s public.solicitudes_alta;
begin
  if not public.es_operador() then
    raise exception 'Solo Atención puede resolver altas' using errcode = '42501';
  end if;
  if p_estado not in ('documentos_recibidos', 'verificada', 'rechazada') then
    raise exception 'Estado inválido' using errcode = '22023';
  end if;
  if p_estado = 'rechazada' and length(trim(coalesce(p_motivo, ''))) < 5 then
    raise exception 'Escribí el motivo del rechazo (al menos 5 caracteres)' using errcode = '22023';
  end if;
  select * into v_s from public.solicitudes_alta where id = p_id for update;
  if not found then
    raise exception 'No encontramos esa solicitud' using errcode = 'P0002';
  end if;
  update public.solicitudes_alta set
    estado = p_estado,
    motivo_rechazo = case when p_estado = 'rechazada' then trim(p_motivo) else null end,
    updated_at = now()
  where id = p_id returning * into v_s;
  insert into public.auditoria_admin (autor_id, autor_rol, accion, detalle)
  values ((select auth.uid()), 'atencion', 'resolver_alta',
          jsonb_build_object('alta', v_s.numero, 'estado', p_estado));
  return v_s;
end;
$$;

-- ---------------------------------------------------------------- catálogo (Atención o personal del local)
create or replace function public.actualizar_producto(p_item_id text, p_precio_centavos integer, p_disponible boolean)
returns public.menu_items
language plpgsql security definer set search_path = '' as $$
declare
  v_m public.menu_items;
  v_rol text;
  v_antes jsonb;
begin
  select * into v_m from public.menu_items where id = p_item_id for update;
  if not found then
    raise exception 'No encontramos ese producto' using errcode = 'P0002';
  end if;
  if public.es_operador() then
    v_rol := 'atencion';
  elsif public.es_staff(v_m.local_id) then
    v_rol := 'local';
  else
    raise exception 'No podés cambiar productos de este local' using errcode = '42501';
  end if;
  if p_precio_centavos is null or p_precio_centavos < 0 or p_precio_centavos > 100000000 then
    raise exception 'Precio inválido' using errcode = '22023';
  end if;
  if p_disponible is null then
    raise exception 'Indicá si está disponible' using errcode = '22023';
  end if;
  v_antes := jsonb_build_object('precio', v_m.precio_centavos, 'disponible', v_m.disponible);
  update public.menu_items set precio_centavos = p_precio_centavos, disponible = p_disponible
  where id = p_item_id returning * into v_m;
  insert into public.auditoria_admin (autor_id, autor_rol, accion, detalle)
  values ((select auth.uid()), v_rol, 'actualizar_producto',
          jsonb_build_object('item', p_item_id, 'antes', v_antes,
                             'despues', jsonb_build_object('precio', v_m.precio_centavos, 'disponible', v_m.disponible)));
  return v_m;
end;
$$;

-- Lista para el backoffice: productos de los locales a los que la persona tiene acceso.
create or replace function public.catalogo_editable()
returns table (local_id text, local_nombre text, item_id text, nombre text, precio_centavos integer, disponible boolean)
language sql stable security definer set search_path = '' as $$
  select m.local_id, l.nombre, m.id, m.nombre, m.precio_centavos, m.disponible
  from public.menu_items m
  join public.locales l on l.id = m.local_id
  where public.es_operador() or public.es_staff(m.local_id)
  order by l.nombre, m.precio_centavos;
$$;

-- ---------------------------------------------------------------- borrado de datos a pedido
-- Anonimiza lo que identifica a la persona (dirección, referencia, explicaciones) y luego borra su cuenta.
-- Pedidos, importes y registros de auditoría se conservan sin datos personales (obligaciones comerciales).
-- Personal de local y Atención no pueden borrarse así: primero se desvinculan.
create or replace function public.borrar_mis_datos()
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_pedidos integer;
  v_casos integer;
begin
  if v_uid is null then
    raise exception 'Necesitás una sesión' using errcode = '28000';
  end if;
  if public.es_operador() or exists (select 1 from public.miembros_local where user_id = v_uid) then
    raise exception 'Tu cuenta tiene acceso a un local o a Atención. Pedí que te desvinculen antes de borrar tus datos.'
      using errcode = 'P0001';
  end if;

  update public.pedidos set direccion = null, direccion_referencia = null
  where cliente_id = v_uid;
  get diagnostics v_pedidos = row_count;

  update public.casos set explicacion = ''
  where cliente_id = v_uid;
  get diagnostics v_casos = row_count;

  update public.solicitudes_alta set referencia = '', direccion = '', responsable_nombre = '',
    updated_at = now()
  where solicitante_id = v_uid;

  insert into public.auditoria_admin (autor_id, autor_rol, accion, detalle)
  values (null, 'vecino', 'borrado_de_datos',
          jsonb_build_object('pedidos_anonimizados', v_pedidos, 'casos_anonimizados', v_casos));

  delete from auth.users where id = v_uid;

  return jsonb_build_object('pedidos_anonimizados', v_pedidos, 'casos_anonimizados', v_casos);
end;
$$;

-- ---------------------------------------------------------------- permisos de ejecución
revoke execute on function
  public.listar_altas(text), public.resolver_alta(uuid, text, text),
  public.actualizar_producto(text, integer, boolean), public.catalogo_editable(),
  public.borrar_mis_datos()
from public, anon;
grant execute on function
  public.listar_altas(text), public.resolver_alta(uuid, text, text),
  public.actualizar_producto(text, integer, boolean), public.catalogo_editable(),
  public.borrar_mis_datos()
to authenticated;
