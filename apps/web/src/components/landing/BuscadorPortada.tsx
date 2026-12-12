'use client';

import { useEffect, useState } from 'react';

const campo =
  'min-h-12 w-full rounded-sm border border-control-borde bg-superficie px-3 text-base font-normal text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca';

// Variante "cartel" (portada /): mismo formulario y misma lógica, solo cambian las clases (panel papel, borde 2 px, sombra dura).
const CARTEL = {
  form: 'lp-buscador flex flex-col gap-6 p-6',
  campo: 'lp-campo min-h-12 w-full rounded-sm px-3 text-base font-normal',
  boton: 'lp-boton lp-boton--marino disabled:cursor-progress disabled:opacity-70',
  ayuda: 'text-base',
  status: 'text-sm',
};

// Buscador de la portada. Muestra estado de envío mientras pasa a /ciudad/elegir y luego a /reservar.
export function BuscadorPortada({ deportes, variante }: { deportes: { slug: string; texto: string }[]; variante?: 'cartel' }) {
  const c = variante === 'cartel' ? CARTEL : null;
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
      className={c?.form ?? "flex h-full min-h-44 flex-col justify-between gap-6 rounded-2xl border border-linea bg-superficie p-6"}
    >
      <div className="flex flex-col gap-2">
        <h2 className={c ? "text-2xl font-semibold tracking-tight" : "text-2xl font-semibold tracking-tight text-texto"}>Buscar una cancha</h2>
        <p className={c?.ayuda ?? "text-base text-texto-2"}>Elegí el deporte. Te mostramos los horarios libres de la ciudad que tenés arriba a la derecha.</p>
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <label htmlFor="portada-deporte" className={c ? "text-sm font-semibold" : "text-sm font-semibold text-texto"}>Deporte</label>
        <select id="portada-deporte" name="categoria" defaultValue="" className={c?.campo ?? campo}>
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
          className={c?.boton ?? "inline-flex min-h-12 w-fit items-center rounded-full bg-marca px-6 text-base font-semibold text-sobre-marca transition-[transform,background-color] duration-300 hover:bg-marca/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca disabled:cursor-progress disabled:opacity-70"}
        >
          {enviando ? 'Buscando…' : 'Ver canchas disponibles'}
        </button>
        <span role="status" className={c?.status ?? "text-sm text-texto-2"}>{enviando ? 'Te llevamos a los horarios…' : ''}</span>
      </div>
    </form>
  );
}
