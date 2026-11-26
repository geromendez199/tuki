-- La autorización del comercio y el tipo de envío de cada pedido son datos distintos.
alter table public.locales add column envio_propio boolean not null default false;
alter table public.pedidos add column envio_propio boolean not null default false;

create or replace function ops.flag_enabled(p_key text, p_zone uuid default null, p_merchant text default null)
returns boolean language sql stable security definer set search_path = '' as $$
  select (
    p_key is distinct from 'delivery.home' or exists (
      select 1 from public.locales l
      where l.id = p_merchant and l.envio_propio and cardinality(l.barrios_envio) > 0
    )
  ) and coalesce(
    (select o.enabled from ops.feature_flag_overrides o where o.flag_key = p_key and o.scope = 'merchant' and o.scope_id = p_merchant),
    (select o.enabled from ops.feature_flag_overrides o where o.flag_key = p_key and o.scope = 'zone' and o.scope_id = p_zone::text),
    (select f.enabled from ops.feature_flags f where f.key = p_key), false);
$$;

create function public.puede_autorizar_envio_propio()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from ops.staff s join auth.users u on u.id = s.user_id
    where s.user_id = (select auth.uid()) and s.role = 'super_admin' and s.is_active
      and lower(u.email) = 'geromendez199@gmail.com' and u.email_confirmed_at is not null
  );
$$;

create function public.autorizar_envio_propio(p_local text, p_activo boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare v_anterior boolean;
begin
  if not public.puede_autorizar_envio_propio() then
    raise exception 'Solo el administrador principal habilita el envío propio.' using errcode = '42501';
  end if;
  if p_activo is null then
    raise exception 'Indicá si querés habilitar el envío propio.' using errcode = '22023';
  end if;
  select envio_propio into v_anterior from public.locales where id = p_local for update;
  if not found then raise exception 'No encontramos ese comercio.' using errcode = 'P0002'; end if;
  if v_anterior = p_activo then return; end if;
  update public.locales set envio_propio = p_activo where id = p_local;
  insert into public.auditoria_admin (autor_id, autor_rol, accion, detalle)
  values ((select auth.uid()), 'operador', 'envio_propio', jsonb_build_object('local', p_local, 'antes', v_anterior, 'habilitado', p_activo));
end;
$$;

revoke all on function public.puede_autorizar_envio_propio(), public.autorizar_envio_propio(text,boolean) from public, anon;
grant execute on function public.puede_autorizar_envio_propio(), public.autorizar_envio_propio(text,boolean) to authenticated;

create function privado.pedido_envio_propio()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.envio_propio := new.entrega = 'envio';
    if new.envio_propio then
      perform 1 from public.locales where id = new.local_id for share;
      if not ops.flag_enabled('delivery.home', null, new.local_id) then
        raise exception 'Este comercio solo tiene retiro en el local.' using errcode = 'P0001';
      end if;
    end if;
  end if;
  if new.envio_propio and new.repartidor_id is not null then
    raise exception 'Este envío lo realiza el comercio.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke all on function privado.pedido_envio_propio() from public, anon, authenticated;
create trigger pedido_envio_propio before insert or update of repartidor_id on public.pedidos
for each row execute function privado.pedido_envio_propio();

-- Los pedidos anteriores siguen su circuito original.
do $$
declare
  d text := pg_get_functiondef('public.entregas_disponibles()'::regprocedure);
  ancla constant text := $q$p.entrega = 'envio'$q$;
begin
  if position(ancla in d) = 0 then raise exception 'Ancla de entregas_disponibles no encontrada'; end if;
  execute replace(d, ancla, ancla || ' and not p.envio_propio');
end;
$$;
revoke execute on function public.solicitar_repartidor(text,text,text) from public, anon, authenticated;
