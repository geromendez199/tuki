import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import { Navegacion } from '@/components/landing/Navegacion';
import { PieLanding } from '@/components/landing/PieLanding';
import { listarCiudadesActivas } from '@/lib/ciudad-servidor';
import { COOKIE_CIUDAD } from '@/lib/ciudad';

/** Cascarón del cliente: un solo menú arriba (con el selector de ciudad) y un solo pie. */
export default async function LayoutCliente({ children }: { children: ReactNode }) {
  const [ciudades, almacen] = await Promise.all([listarCiudadesActivas(), cookies()]);
  const elegida = almacen.get(COOKIE_CIUDAD)?.value ?? null;
  const ciudadSlug = elegida && ciudades.some((c) => c.slug === elegida) ? elegida : null;
  return (
    <div className="flex min-h-dvh flex-col overflow-x-hidden">
      <Navegacion ciudades={ciudades.map((c) => ({ slug: c.slug, nombre: c.nombre, provincia: c.provincia }))} ciudadSlug={ciudadSlug} />
      <div className="flex flex-1 flex-col">{children}</div>
      <PieLanding />
    </div>
  );
}
