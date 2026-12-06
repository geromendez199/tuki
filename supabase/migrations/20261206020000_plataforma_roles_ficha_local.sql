-- Fase 2 · A. Roles de plataforma en tabla propia, ajustes de moderación, ficha del local y auditoría explícita.
-- Una migración aplicada no se edita: esta reemplaza la definición de privado.es_super_admin() por una nueva.

-- ---------------------------------------------------------------------------------------------
-- Roles de plataforma. Reemplaza profiles.rol = 'super_admin' como fuente de verdad.
-- Sólo se escribe desde el SQL del dueño; ninguna RPC permite asignarlo.
-- ---------------------------------------------------------------------------------------------
create table public.plataforma_roles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  rol text not null check (rol in ('admin_general')),
  creado_en timestamptz not null default now()
);

insert into public.plataforma_roles (user_id, rol)
select p.id, 'admin_general' from public.profiles p where p.rol = 'super_admin'
on conflict (user_id) do nothing;

alter table public.plataforma_roles enable row level security;
revoke all on public.plataforma_roles from public, anon, authenticated;
grant select on public.plataforma_roles to authenticated;
create policy "ver mi propio rol de plataforma" on public.plataforma_roles
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function privado.es_super_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.plataforma_roles r
    where r.user_id = (select auth.uid()) and r.rol = 'admin_general'
  );
$$;

-- ---------------------------------------------------------------------------------------------
-- Ajustes de plataforma (una sola fila). Moderación activa por defecto.
-- ---------------------------------------------------------------------------------------------
create table public.plataforma_ajustes (
  id smallint primary key default 1 check (id = 1),
  moderar_fotos boolean not null default true,
  moderar_logos boolean not null default true,
  moderar_torneos boolean not null default false,
  actualizado_en timestamptz not null default now()
);
insert into public.plataforma_ajustes (id) values (1) on conflict (id) do nothing;

alter table public.plataforma_ajustes enable row level security;
revoke all on public.plataforma_ajustes from public, anon, authenticated;
grant select on public.plataforma_ajustes to authenticated;
create policy "ajustes visibles para admin general" on public.plataforma_ajustes
  for select to authenticated using (privado.es_super_admin());

-- ---------------------------------------------------------------------------------------------
-- Ficha del local: barrio, referencia de acceso, WhatsApp +549, pausa del botón, logo.
-- ---------------------------------------------------------------------------------------------
alter table public.venues
  add column barrio text check (barrio is null or char_length(barrio) between 2 and 60),
  add column referencia_acceso text check (referencia_acceso is null or char_length(referencia_acceso) <= 200),
  add column pausado_whatsapp boolean not null default false,
  add column logo_path text check (logo_path is null or char_length(logo_path) between 10 and 200),
  add column logo_estado text not null default 'pendiente' check (logo_estado in ('pendiente', 'aprobado', 'oculto'));

-- WhatsApp: +549 y 10 u 11 dígitos (código de área y número). Reemplaza el formato genérico anterior.
alter table public.venues drop constraint venues_whatsapp_check;
alter table public.venues add constraint venues_whatsapp_check
  check (whatsapp is null or whatsapp ~ '^\+549[0-9]{10,11}$');

-- Catálogo cerrado de servicios. Sólo estas claves, todas booleanas.
create or replace function privado.amenities_validas(p jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select jsonb_typeof(p) = 'object' and not exists (
    select 1 from jsonb_each(p) e
    where e.key not in (
        'consumicion', 'venta', 'espacio_social', 'banos', 'duchas',
        'alquiler_raquetas', 'alquiler_paletas', 'alquiler_pelotas',
        'vestuarios', 'estacionamiento', 'techada', 'buffet'
      )
      or jsonb_typeof(e.value) <> 'boolean'
  );
$$;

alter table public.venues add constraint venues_amenities_catalogo
  check (privado.amenities_validas(amenities));

-- ---------------------------------------------------------------------------------------------
-- Auditoría explícita para escrituras de administración (no depende del trigger por tabla).
-- ---------------------------------------------------------------------------------------------
create or replace function privado.registrar_auditoria(
  p_venue_id uuid, p_accion text, p_tabla text, p_registro_id text, p_detalle jsonb
)
returns void language sql security definer set search_path = '' as $$
  insert into public.audit_log (actor, venue_id, accion, tabla, registro_id, detalle)
  values ((select auth.uid()), p_venue_id, p_accion, p_tabla, p_registro_id, coalesce(p_detalle, '{}'::jsonb));
$$;

-- ---------------------------------------------------------------------------------------------
-- RPC: guardar la ficha del local. El equipo del local (o admin general) sólo toca su local.
-- Errores con código en el mensaje: permiso_denegado, whatsapp_invalido, amenities_invalidas.
-- ---------------------------------------------------------------------------------------------
create or replace function public.guardar_ficha_local(
  p_venue_id uuid,
  p_barrio text,
  p_direccion text,
  p_referencia text,
  p_whatsapp text,
  p_pausado_whatsapp boolean,
  p_latitud numeric,
  p_longitud numeric,
  p_amenities jsonb,
  p_descripcion text
)
returns public.venues
language plpgsql security definer set search_path = '' as $$
declare
  v public.venues;
  v_wa text := nullif(btrim(coalesce(p_whatsapp, '')), '');
begin
  if not privado.puede_administrar(p_venue_id) then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  if v_wa is not null and v_wa !~ '^\+549[0-9]{10,11}$' then
    raise exception 'whatsapp_invalido' using errcode = 'P0001';
  end if;
  if p_amenities is not null and not privado.amenities_validas(p_amenities) then
    raise exception 'amenities_invalidas' using errcode = 'P0001';
  end if;

  update public.venues
     set barrio = nullif(btrim(coalesce(p_barrio, '')), ''),
         direccion = coalesce(nullif(btrim(coalesce(p_direccion, '')), ''), direccion),
         referencia_acceso = nullif(btrim(coalesce(p_referencia, '')), ''),
         whatsapp = v_wa,
         pausado_whatsapp = coalesce(p_pausado_whatsapp, false),
         latitud = p_latitud,
         longitud = p_longitud,
         amenities = coalesce(p_amenities, amenities),
         descripcion = coalesce(p_descripcion, descripcion)
   where id = p_venue_id
   returning * into v;

  perform privado.registrar_auditoria(p_venue_id, 'editar_ficha', 'venues', p_venue_id::text,
    jsonb_build_object('barrio', v.barrio, 'whatsapp_cargado', v.whatsapp is not null,
                       'pausado_whatsapp', v.pausado_whatsapp));
  return v;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- RPC: configurar moderación (sólo admin general). Auditada.
-- ---------------------------------------------------------------------------------------------
create or replace function public.configurar_moderacion(
  p_fotos boolean, p_logos boolean, p_torneos boolean
)
returns public.plataforma_ajustes
language plpgsql security definer set search_path = '' as $$
declare
  a public.plataforma_ajustes;
begin
  if not privado.es_super_admin() then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  update public.plataforma_ajustes
     set moderar_fotos = p_fotos, moderar_logos = p_logos, moderar_torneos = p_torneos,
         actualizado_en = now()
   where id = 1
   returning * into a;
  perform privado.registrar_auditoria(null, 'configurar_moderacion', 'plataforma_ajustes', '1',
    jsonb_build_object('fotos', p_fotos, 'logos', p_logos, 'torneos', p_torneos));
  return a;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------------------------------
revoke all on function privado.amenities_validas(jsonb) from public, anon, authenticated;
revoke all on function privado.registrar_auditoria(uuid, text, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.guardar_ficha_local(uuid, text, text, text, text, boolean, numeric, numeric, jsonb, text) from public, anon, authenticated;
revoke all on function public.configurar_moderacion(boolean, boolean, boolean) from public, anon, authenticated;

grant execute on function privado.amenities_validas(jsonb) to anon, authenticated;
grant execute on function public.guardar_ficha_local(uuid, text, text, text, text, boolean, numeric, numeric, jsonb, text) to authenticated;
grant execute on function public.configurar_moderacion(boolean, boolean, boolean) to authenticated;
