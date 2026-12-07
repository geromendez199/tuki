-- El equipo del local (y la plataforma) puede ver también los extras inactivos,
-- para reactivarlos desde "Mi local". Las políticas permisivas se suman: la de extras activos sigue vigente.
create policy "extras visibles para el equipo del local" on public.venue_extras for select to authenticated
  using (privado.puede_administrar(venue_id));
