'use client';

import { useEffect, useState } from 'react';

const campo =
  'min-h-12 w-full rounded-sm border border-control-borde bg-superficie px-3 text-base font-normal text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca';

// Buscador de la portada. Muestra estado de envío mientras pasa a /ciudad/elegir y luego a /reservar.
export function BuscadorPortada({ deportes }: { deportes: { slug: string; texto: string }[] }) {
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    // Con el botón Atrás del navegador, el formulario no debe quedar bloqueado.
    const alMostrar = () => setEnviando(false);
    window.addEventListener('pageshow', alMostrar);
    return () => window.removeEventListener('pageshow', alMostrar);
  }, []);

  return (
    <form
      action="/reservar"
      method="get"
      onSubmit={() => setEnviando(true)}
      aria-label="Buscar una cancha"
      className="flex h-full min-h-44 flex-col justify-between gap-6 rounded-2xl border border-linea bg-superficie p-6"
    >
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-semibold tracking-tight text-texto">Buscar una cancha</h2>
        <p className="text-base text-texto-2">Elegí el deporte. Te mostramos los horarios libres de la ciudad que tenés arriba a la derecha.</p>
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <label htmlFor="portada-deporte" className="text-sm font-semibold text-texto">Deporte</label>
        <select id="portada-deporte" name="categoria" defaultValue="" className={campo}>
          <option value="">Todos los deportes</option>
          {deportes.map((d) => (
            <option key={d.slug} value={d.slug}>{d.texto}</option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-2">
        <button
          type="submit"
          disabled={enviando}
          aria-busy={enviando || undefined}
          className="inline-flex min-h-12 w-fit items-center rounded-full bg-marca px-6 text-base font-semibold text-sobre-marca transition-[transform,background-color] duration-300 hover:bg-marca/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca disabled:cursor-progress disabled:opacity-70"
        >
          {enviando ? 'Buscando…' : 'Ver canchas disponibles'}
        </button>
        <span role="status" className="text-sm text-texto-2">{enviando ? 'Te llevamos a los horarios…' : ''}</span>
      </div>
    </form>
  );
}
