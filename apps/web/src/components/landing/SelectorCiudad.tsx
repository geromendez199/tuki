'use client';

import { useRouter } from 'next/navigation';
import { useId, useTransition } from 'react';
import { Icono } from '@/components/Icon';
import { COOKIE_CIUDAD } from '@/lib/ciudad';

export type CiudadOpcion = { slug: string; nombre: string; provincia: string };

/** Selector único de ciudad del cliente. Va arriba a la derecha y guarda la cookie al instante. */
export function SelectorCiudad({ ciudades, ciudadSlug }: { ciudades: CiudadOpcion[]; ciudadSlug: string | null }) {
  const id = useId();
  const router = useRouter();
  const [, transicion] = useTransition();

  function elegir(slug: string) {
    if (!ciudades.some((c) => c.slug === slug)) return;
    const seguro = window.location.protocol === 'https:' ? '; secure' : '';
    document.cookie = `${COOKIE_CIUDAD}=${encodeURIComponent(slug)}; path=/; max-age=31536000; samesite=lax${seguro}`;
    transicion(() => router.refresh());
  }

  // Dos ciudades con el mismo nombre en distintas provincias se distinguen con la provincia.
  const repetidas = new Set(ciudades.map((c) => c.nombre.toLowerCase()).filter((n, i, todos) => todos.indexOf(n) !== i));
  const etiqueta = (c: CiudadOpcion) => (repetidas.has(c.nombre.toLowerCase()) ? `${c.nombre}, ${c.provincia}` : c.nombre);

  return (
    <div className="relative flex min-w-0 max-w-[9.5rem] items-center sm:max-w-[12rem]">
      <label htmlFor={id} className="sr-only">Ciudad</label>
      <Icono nombre="ubicacion" className="pointer-events-none absolute left-3 size-4 text-marca" />
      <select
        id={id}
        value={ciudadSlug ?? ''}
        onChange={(e) => elegir(e.target.value)}
        className="min-h-12 w-full min-w-0 appearance-none truncate rounded-full border border-control-borde bg-superficie py-0 pr-8 pl-9 text-base font-semibold text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca"
      >
        {ciudadSlug === null ? <option value="" disabled>Elegir ciudad</option> : null}
        {ciudades.map((c) => (
          <option key={c.slug} value={c.slug}>{etiqueta(c)}</option>
        ))}
      </select>
      <Icono nombre="abajo" className="pointer-events-none absolute right-3 size-4 text-texto-2" />
    </div>
  );
}
