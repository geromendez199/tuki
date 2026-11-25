-- Cupones visibles en la app + notificaciones dentro de la app. Sin push: solo lo que la persona ve al abrir Tuki.

-- ---------------------------------------------------------------- Cupones
alter table ops.promotions add column if not exists visible_en_app boolean not null default false;

do $$ declare d text;
begin
  d := pg_get_functiondef('public.ops_promo_guardar(uuid,jsonb)'::regprocedure);
  if position('v_completo boolean := true;' in d) = 0 or position('hour_from, hour_to, status, created_by)' in d) = 0
     or position($q$'draft', (select auth.uid())) returning id into v_id;$q$ in d) = 0 or position('hour_to = v_hh where id = p_id;' in d) = 0
     or position('update ops.promotions set name = v_nombre, valid_to = v_hasta, max_budget_cap = v_tope where id = p_id;' in d) = 0 then raise exception 'anclas de ops_promo_guardar no encontradas'; end if;
  d := replace(d, 'v_completo boolean := true;', $q$v_completo boolean := true; v_visible boolean := coalesce((p_datos ->> 'visible')::boolean, false);$q$);
  d := replace(d, 'hour_from, hour_to, status, created_by)', 'hour_from, hour_to, status, created_by, visible_en_app)');
  d := replace(d, $q$'draft', (select auth.uid())) returning id into v_id;$q$, $q$'draft', (select auth.uid()), v_visible) returning id into v_id;$q$);
  d := replace(d, 'hour_to = v_hh where id = p_id;', 'hour_to = v_hh, visible_en_app = v_visible where id = p_id;');
  d := replace(d, 'update ops.promotions set name = v_nombre, valid_to = v_hasta, max_budget_cap = v_tope where id = p_id;', 'update ops.promotions set name = v_nombre, valid_to = v_hasta, max_budget_cap = v_tope, visible_en_app = v_visible where id = p_id;');
  execute d;
  d := pg_get_functiondef('public.ops_promos_lista()'::regprocedure);
  if position($q$'estado', p.status,$q$ in d) = 0 then raise exception 'ancla de ops_promos_lista no encontrada'; end if;
  d := replace(d, $q$'estado', p.status,$q$, $q$'estado', p.status, 'visible', p.visible_en_app,$q$);
  execute d;
end $$;

-- Cupones que esta persona puede usar: los marcados "visibles en la app" y los que le asignaron a ella.
create or replace function public.mis_cupones() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_primer boolean; v_dow smallint := extract(dow from now() at time zone 'America/Argentina/Buenos_Aires')::smallint; v_hora time := (now() at time zone 'America/Argentina/Buenos_Aires')::time;
begin
  if v_uid is null then raise exception 'Iniciá sesión' using errcode = '28000'; end if;
  if not ops.flag_enabled('coupons.enabled') then return jsonb_build_object('activo', false, 'disponibles', '[]'::jsonb, 'usados', '[]'::jsonb); end if;
  v_primer := not exists (select 1 from public.pedidos x where x.cliente_id = v_uid and x.estado <> 'cancelado');
  return jsonb_build_object(
    'activo', true,
    'disponibles', coalesce((select jsonb_agg(jsonb_build_object(
        'codigo', p.code, 'nombre', p.name, 'tipo', p.kind, 'valor', p.value, 'minimo', p.min_order_amount, 'solo_nuevos', p.new_users_only,
        'hasta', p.valid_to, 'dias', p.days_of_week, 'hora_desde', to_char(p.hour_from, 'HH24:MI'), 'hora_hasta', to_char(p.hour_to, 'HH24:MI'), 'personal', p.assigned_user is not null,
        'vale_ahora', (p.days_of_week is null or v_dow = any (p.days_of_week))
          and (p.hour_from is null or p.hour_to is null or case when p.hour_from <= p.hour_to then v_hora between p.hour_from and p.hour_to else (v_hora >= p.hour_from or v_hora <= p.hour_to) end),
        'comercios', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'nombre', l.nombre) order by l.nombre) from ops.promotion_merchants m join public.locales l on l.id = m.local_id where m.promotion_id = p.id), '[]'::jsonb))
      order by (p.assigned_user is not null) desc, p.valid_to)
      from ops.promotions p
      where p.status = 'active' and now() between p.valid_from and p.valid_to
        and (p.assigned_user = v_uid or (p.assigned_user is null and p.visible_en_app))
        and (not p.new_users_only or v_primer)
        and (select count(*) from ops.promotion_redemptions r where r.promotion_id = p.id and r.user_id = v_uid) < p.per_user_limit
        and p.budget_spent < p.max_budget_cap), '[]'::jsonb),
    'usados', coalesce((select jsonb_agg(jsonb_build_object('codigo', p.code, 'nombre', p.name, 'descuento_centavos', round(r.discount * 100), 'pedido', r.order_id, 'fecha', r.created_at) order by r.created_at desc)
      from (select * from ops.promotion_redemptions where user_id = v_uid order by created_at desc limit 20) r join ops.promotions p on p.id = r.promotion_id), '[]'::jsonb));
end $$;

-- ---------------------------------------------------------------- Notificaciones
create table public.notificaciones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tipo text not null,
  titulo text not null check (char_length(titulo) <= 120),
  texto text check (texto is null or char_length(texto) <= 300),
  pedido_id text references public.pedidos(id) on delete cascade,
  creada_en timestamptz not null default now(),
  leida_en timestamptz
);
create index notificaciones_user_idx on public.notificaciones (user_id, creada_en desc);
alter table public.notificaciones enable row level security;
create policy "notificaciones propias (lectura)" on public.notificaciones for select to authenticated using (user_id = (select auth.uid()));
revoke insert, update, delete on public.notificaciones from anon, authenticated;
grant select on public.notificaciones to authenticated;
alter publication supabase_realtime add table public.notificaciones;

create or replace function public.marcar_notificaciones_leidas(p_ids uuid[] default null) returns void
language sql security definer set search_path = '' as $$
  update public.notificaciones set leida_en = now() where user_id = (select auth.uid()) and leida_en is null and (p_ids is null or id = any (p_ids));
$$;

-- Estado del pedido → aviso al cliente. Pedido nuevo → aviso a quienes atienden el local.
create or replace function public.tg_notificar_pedido() returns trigger language plpgsql security definer set search_path = '' as $$
declare v_local text; v_retiro text; v_t text; v_x text;
begin
  select nombre, punto_retiro into v_local, v_retiro from public.locales where id = new.local_id;
  if tg_op = 'INSERT' then
    insert into public.notificaciones (user_id, tipo, titulo, texto, pedido_id)
    select m.user_id, 'pedido_nuevo', 'Nuevo pedido ' || new.id, (case when new.entrega = 'envio' then 'Envío' else 'Retiro' end) || ' · ' || public.formato_pesos(new.comida_centavos), new.id
    from public.miembros_local m where m.local_id = new.local_id;
    return null;
  end if;
  if new.estado is not distinct from old.estado then return null; end if;
  select t, x into v_t, v_x from (values
    ('preparacion', 'El comercio aceptó tu pedido', coalesce(v_local, 'El comercio') || ' lo está preparando.'),
    ('listo_reparto', 'Tu pedido está listo', 'Estamos esperando al repartidor para que salga.'),
    ('en_camino', 'Tu pedido va en camino', 'Tené a mano tu código de entrega: lo ves en el pedido.'),
    ('entregado', 'Entregamos tu pedido', '¿Cómo estuvo? Podés calificarlo.'),
    ('listo_retiro', 'Ya podés retirar tu pedido', coalesce(v_retiro, 'En el local') || '.'),
    ('retirado', 'Retiraste tu pedido', '¿Cómo estuvo? Podés calificarlo.'),
    ('cancelado', 'Cancelamos tu pedido', 'No se cobró nada. Si tenés dudas, escribinos desde Ayuda.')
  ) v(e, t, x) where e = new.estado;
  if v_t is not null then
    insert into public.notificaciones (user_id, tipo, titulo, texto, pedido_id) values (new.cliente_id, 'pedido_' || new.estado, v_t, v_x, new.id);
  end if;
  if new.estado = 'cancelado' then
    insert into public.notificaciones (user_id, tipo, titulo, texto, pedido_id)
    select m.user_id, 'pedido_cancelado', 'Se canceló el pedido ' || new.id, null, new.id from public.miembros_local m where m.local_id = new.local_id;
  end if;
  return null;
end $$;
create trigger pedidos_notificar after insert or update of estado on public.pedidos for each row execute function public.tg_notificar_pedido();

-- Cupón asignado a una persona (compensaciones) → aviso.
create or replace function ops.tg_notificar_cupon() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.assigned_user is not null then
    insert into public.notificaciones (user_id, tipo, titulo, texto) values (new.assigned_user, 'cupon', 'Tenés un cupón nuevo', new.name || '. Lo ves en Mis cupones.');
  end if;
  return null;
end $$;
create trigger promotions_notificar after insert on ops.promotions for each row execute function ops.tg_notificar_cupon();

-- Reclamo resuelto → aviso.
create or replace function public.tg_notificar_caso() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.estado = 'resuelto' and old.estado is distinct from new.estado and new.cliente_id is not null then
    insert into public.notificaciones (user_id, tipo, titulo, texto, pedido_id) values (new.cliente_id, 'caso_resuelto', 'Resolvimos tu reclamo', 'Mirá cómo quedó en Ayuda.', new.pedido_id);
  end if;
  return null;
end $$;
create trigger casos_notificar after update of estado on public.casos for each row execute function public.tg_notificar_caso();

-- Retención: las notificaciones se guardan 60 días.
select cron.schedule('tuki-notificaciones-limpieza', '15 4 * * *', $$delete from public.notificaciones where creada_en < now() - interval '60 days'$$);

revoke all on function public.mis_cupones(), public.marcar_notificaciones_leidas(uuid[]) from public, anon;
grant execute on function public.mis_cupones(), public.marcar_notificaciones_leidas(uuid[]) to authenticated;
revoke all on function public.tg_notificar_pedido(), ops.tg_notificar_cupon(), public.tg_notificar_caso() from public, anon, authenticated;
