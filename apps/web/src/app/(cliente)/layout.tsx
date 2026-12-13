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
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[70] focus:inline-flex focus:min-h-12 focus:items-center focus:rounded-sm focus:bg-marca focus:px-4 focus:text-base focus:font-semibold focus:text-sobre-marca"
      >
        Saltar al contenido
      </a>
      <Navegacion ciudades={ciudades.map((c) => ({ slug: c.slug, nombre: c.nombre, provincia: c.provincia }))} ciudadSlug={ciudadSlug} />
      {/* min-h-dvh: el pie queda fuera de la primera pantalla aunque el contenido llegue después (perfil, turnos);
          sin esto, el pie aparecía arriba y saltaba al cargar (CLS de hasta 0,64 en /mi-perfil). */}
      <div id="contenido" tabIndex={-1} className="flex min-h-dvh flex-1 flex-col focus:outline-none">{children}</div>
      <PieLanding />
    </div>
  );
}
