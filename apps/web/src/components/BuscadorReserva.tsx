'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition, type ReactNode } from 'react';
import { Icono, ICONO_CATEGORIA } from './Icon';

type Seleccion = { categoria: string; fecha: string; franja: string };
type Opcion = { valor: string; texto: string };

type Props = {
  categorias: { slug: string; nombre: string }[];
  dias: Opcion[];
  franjas: Opcion[];
  inicial: Seleccion;
  otros: string;
  hayFiltros: boolean;
  hoy: string;
  children: ReactNode;
};

// Controles del kit del cartel (ver cartel.css): chips con aria-pressed y selects de 48 px.
const campo = 'ct-select';
const etiqueta = 'ct-etiqueta';

// Barra de búsqueda de /reservar. La selección se marca al instante en el cliente y la URL se actualiza en segundo plano.
export function BuscadorReserva({ categorias, dias, franjas, inicial, otros, hayFiltros, hoy, children }: Props) {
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
      <nav aria-label="Deporte" className="-mx-4 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
        <ul className="flex w-max gap-2 py-1">
          <li>
            <button type="button" aria-pressed={!actual.categoria} onClick={() => cambiar({ categoria: '' })} className="ct-chip">
              <Icono nombre="ok" className="ct-chip__tilde size-4" />
              Todos
            </button>
          </li>
          {categorias.map((c) => {
            const on = actual.categoria === c.slug;
            return (
              <li key={c.slug}>
                <button type="button" aria-pressed={on} onClick={() => cambiar({ categoria: c.slug })} className="ct-chip">
                  <Icono nombre="ok" className="ct-chip__tilde size-4" />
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
