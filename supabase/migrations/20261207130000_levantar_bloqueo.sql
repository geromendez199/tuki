-- Levanta un bloqueo de cancha vigente (lluvia, mantenimiento, torneo). Borra la fila y deja
-- constancia en audit_log con el bloqueo original. Solo quien administra el local.
create or replace function public.levantar_bloqueo(p_bloqueo_id uuid)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v public.venue_blocks;
begin
  select * into v from public.venue_blocks where id = p_bloqueo_id for update;
  if not found then
    raise exception 'bloqueo_no_encontrado' using errcode = 'P0002';
  end if;
  if not privado.puede_administrar(v.venue_id) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  if v.termina_en <= now() then
    raise exception 'bloqueo_no_activo' using errcode = 'P0001';
  end if;

  delete from public.venue_blocks where id = v.id;

  insert into public.audit_log (actor, venue_id, accion, tabla, registro_id, detalle)
  values (
    (select auth.uid()),
    v.venue_id,
    'levantar_bloqueo',
    'venue_blocks',
    v.id::text,
    jsonb_build_object(
      'resource_id', v.resource_id,
      'motivo', v.motivo,
      'detalle', v.detalle,
      'inicia_en', v.inicia_en,
      'termina_en', v.termina_en,
      'creado_por', v.creado_por
    )
  );

  return jsonb_build_object('bloqueo_id', v.id);
end;
$$;

revoke all on function public.levantar_bloqueo(uuid) from public, anon, authenticated;
grant execute on function public.levantar_bloqueo(uuid) to authenticated;
