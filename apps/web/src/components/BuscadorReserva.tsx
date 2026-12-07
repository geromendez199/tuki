'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition, type ReactNode } from 'react';
import { Icono, ICONO_CATEGORIA } from './Icon';

type Seleccion = { categoria: string; fecha: string; franja: string };
type Opcion = { valor: string; texto: string };

type Props = {
  ciudadSlug: string;
  paises: { nombre: string; ciudades: { slug: string; nombre: string }[] }[];
  categorias: { slug: string; nombre: string }[];
  dias: Opcion[];
  franjas: Opcion[];
  inicial: Seleccion;
  otros: string;
  hayFiltros: boolean;
  hoy: string;
  children: ReactNode;
};

const campo =
  'min-h-12 w-full rounded-sm border border-control-borde bg-superficie px-3 text-base text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca';
const etiqueta = 'text-sm font-semibold text-texto';
const chip =
  'inline-flex min-h-12 shrink-0 items-center gap-2 rounded-sm border px-4 text-base font-semibold transition-colors duration-200 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca motion-reduce:transform-none';
const chipOff = `${chip} border-control-borde text-texto hover:bg-marca-suave`;
const chipOn = `${chip} border-marca bg-marca text-sobre-marca`;

// Barra de búsqueda de /reservar. La selección se marca al instante en el cliente y la URL se actualiza en segundo plano.
export function BuscadorReserva({ ciudadSlug, paises, categorias, dias, franjas, inicial, otros, hayFiltros, hoy, children }: Props) {
  const router = useRouter();
  const [pendiente, transicion] = useTransition();
  const [optimista, setOptimista] = useState<Seleccion | null>(null);
  const [previo, setPrevio] = useState(inicial);
  // Cuando el servidor entrega una selección nueva, se descarta la optimista.
  if (previo !== inicial) {
    setPrevio(inicial);
    setOptimista(null);
  }
  const actual = optimista ?? inicial;

  function ir(s: Seleccion) {
    const q = new URLSearchParams();
    if (s.categoria) q.set('categoria', s.categoria);
    q.set('fecha', s.fecha);
    if (s.franja) q.set('franja', s.franja);
    const url = [q.toString(), otros].filter(Boolean).join('&');
    setOptimista(s);
    transicion(() => router.replace(`/reservar?${url}`, { scroll: false }));
  }

  function cambiar(parcial: Partial<Seleccion>) {
    ir({ ...actual, ...parcial });
  }

  function limpiar() {
    setOptimista({ categoria: '', fecha: hoy, franja: '' });
    transicion(() => router.replace(`/reservar?fecha=${hoy}`, { scroll: false }));
  }

  return (
    <div className="flex flex-col gap-5">
      <form action="/ciudad/elegir" method="get" className="flex flex-col gap-2">
        <label htmlFor="ciudad-elegida" className={etiqueta}>Ciudad</label>
        <input type="hidden" name="categoria" value={actual.categoria} />
        <select
          id="ciudad-elegida"
          name="slug"
          defaultValue={ciudadSlug}
          onChange={(e) => e.currentTarget.form?.requestSubmit()}
          className={campo}
        >
          {paises.map((p) => (
            <optgroup key={p.nombre} label={p.nombre}>
              {p.ciudades.map((c) => (
                <option key={c.slug} value={c.slug}>{c.nombre}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </form>

      <nav aria-label="Deporte" className="-mx-4 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
        <ul className="flex w-max gap-2 py-1">
          <li>
            <button type="button" aria-pressed={!actual.categoria} onClick={() => cambiar({ categoria: '' })} className={actual.categoria ? chipOff : chipOn}>
              Todos
            </button>
          </li>
          {categorias.map((c) => {
            const on = actual.categoria === c.slug;
            return (
              <li key={c.slug}>
                <button type="button" aria-pressed={on} onClick={() => cambiar({ categoria: c.slug })} className={on ? chipOn : chipOff}>
                  <Icono nombre={ICONO_CATEGORIA[c.slug]} className="size-5" />
                  {c.nombre}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex min-w-0 flex-col gap-2">
          <label htmlFor="dia-elegido" className={etiqueta}>Día</label>
          <select id="dia-elegido" value={actual.fecha} onChange={(e) => cambiar({ fecha: e.target.value })} className={campo}>
            {dias.map((d) => (
              <option key={d.valor} value={d.valor}>{d.texto}</option>
            ))}
          </select>
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <label htmlFor="franja-elegida" className={etiqueta}>Franja</label>
          <select id="franja-elegida" value={actual.franja} onChange={(e) => cambiar({ franja: e.target.value })} className={campo}>
            {franjas.map((f) => (
              <option key={f.valor} value={f.valor}>{f.texto}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex min-h-12 flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-texto-2">{pendiente ? 'Actualizando resultados…' : ''}</p>
        {hayFiltros ? (
          <button type="button" onClick={limpiar} className="inline-flex min-h-12 items-center text-base font-semibold text-marca underline underline-offset-4">
            Limpiar filtros
          </button>
        ) : null}
      </div>

      <div aria-busy={pendiente} className={`transition-opacity duration-200 motion-reduce:transition-none ${pendiente ? 'opacity-60' : 'opacity-100'}`}>
        {children}
      </div>
    </div>
  );
}
