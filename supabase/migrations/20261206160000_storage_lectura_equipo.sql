-- El equipo del local puede leer los archivos de su propia carpeta, también los pendientes de revisión.
-- Storage exige poder leer un objeto para borrarlo: sin esta política el equipo recibía 403 al quitar sus archivos.
-- La lectura pública sigue limitada a fotos y logos aprobados (políticas existentes).

create policy "equipo del local lee su carpeta" on storage.objects
  for select to authenticated
  using (
    bucket_id in ('locales-fotos', 'locales-logos')
    and privado.carpeta_local(name) is not null
    and privado.puede_administrar(privado.carpeta_local(name))
  );
