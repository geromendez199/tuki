-- WhatsApp del local también en España: +34 y 9 dígitos. Argentina sigue igual (+549 y 10 u 11 dígitos).
-- Cambia la restricción de venues y la validación de guardar_ficha_local. El resto de la función no cambia.

alter table public.venues drop constraint venues_whatsapp_check;
alter table public.venues add constraint venues_whatsapp_check
  check (whatsapp is null or whatsapp ~ '^\+549[0-9]{10,11}$' or whatsapp ~ '^\+34[0-9]{9}$');

create or replace function public.guardar_ficha_local(p_venue_id uuid, p_barrio text, p_direccion text, p_referencia text, p_whatsapp text, p_pausado_whatsapp boolean, p_latitud numeric, p_longitud numeric, p_amenities jsonb, p_descripcion text)
returns public.venues
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v public.venues;
  v_wa text := nullif(btrim(coalesce(p_whatsapp, '')), '');
begin
  if not privado.puede_administrar(p_venue_id) then
    raise exception 'permiso_denegado' using errcode = 'P0001';
  end if;
  if v_wa is not null and v_wa !~ '^\+549[0-9]{10,11}$' and v_wa !~ '^\+34[0-9]{9}$' then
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
$function$;
