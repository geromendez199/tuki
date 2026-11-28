-- Turnos del local para el modo Comercio: próximos y de los últimos 7 días, con nombre y celular del cliente
-- (si creó cuenta) para poder confirmarle o avisarle. Solo lo ve el equipo del local (o Atención).
create or replace function public.comercio_turnos(p_local text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.puede_ver_local(p_local) then
    raise exception 'No tenés acceso a este local' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', t.id, 'inicio', t.inicio, 'fin', t.fin, 'estado', t.estado, 'creado_en', t.creado_en,
      'servicio', s.nombre,
      'cliente', case when p.usuario_id is null then null else p.nombre || ' ' || p.apellido end,
      'telefono', p.telefono
    ) order by t.inicio)
    from public.turnos t
    join public.servicios s on s.id = t.servicio_id
    left join public.perfiles p on p.usuario_id = t.cliente_id
    where t.local_id = p_local and t.inicio > now() - interval '7 days'
  ), '[]'::jsonb);
end $$;

revoke all on function public.comercio_turnos(text) from public, anon;
grant execute on function public.comercio_turnos(text) to authenticated;
