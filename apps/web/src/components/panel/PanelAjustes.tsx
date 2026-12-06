'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CabeceraVista } from './CabeceraVista';
import { BOTON_SECUNDARIO, CAMPO } from './datos';
import { usePanel } from './PanelProvider';
import { cerrarSesion } from '@/lib/api/panel';
import { EsqueletoFilas } from '@/components/ui/Esqueleto';
import { EstadoError } from '@/components/ui/EstadoError';

const GRUPO = 'divide-y divide-linea rounded-2xl border border-linea bg-superficie';
const FILA = 'flex min-h-14 items-center justify-between gap-4 px-4 py-3';
const TITULO_GRUPO = 'px-1 text-sm font-semibold text-texto-2';

/** Datos del local tal como están en el servidor. La edición vive en la ficha del local (/local). */
export function PanelAjustes() {
  const { carga, reintentar, ficha, local, locales, elegirLocal, avisar } = usePanel();
  const [saliendo, setSaliendo] = useState(false);
  const router = useRouter();

  const salir = async () => {
    if (saliendo) return;
    setSaliendo(true);
    try {
      await cerrarSesion();
      router.push('/');
    } catch {
      setSaliendo(false);
      avisar('No pudimos cerrar la sesión. Probá de nuevo.', 'error');
    }
  };

  if (carga === 'error') {
    return (
      <div className="flex max-w-2xl flex-col gap-8">
        <CabeceraVista titulo="Ajustes" />
        <EstadoError mensaje="No pudimos traer los datos del local." onReintentar={reintentar} />
      </div>
    );
  }
  if (carga !== 'listo' || !ficha) {
    return (
      <div className="flex max-w-2xl flex-col gap-8">
        <CabeceraVista titulo="Ajustes" />
        <EsqueletoFilas filas={4} />
      </div>
    );
  }

  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <CabeceraVista titulo="Ajustes" contexto="Así está configurado tu local hoy." />

      <section aria-labelledby="ajustes-local" className="flex flex-col gap-3">
        <h2 id="ajustes-local" className={TITULO_GRUPO}>Local</h2>
        <div className={GRUPO}>
          {locales.length > 1 ? (
            <div className={FILA}>
              <label htmlFor="ajustes-local-elegido" className="text-base text-texto">Local activo</label>
              <select id="ajustes-local-elegido" value={ficha.id} onChange={(e) => elegirLocal(e.target.value)} className={`${CAMPO} w-auto max-w-[60%]`}>
                {locales.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}
              </select>
            </div>
          ) : (
            <dl className={FILA}>
              <dt className="text-base text-texto">Nombre</dt>
              <dd className="truncate text-base text-texto-2">{ficha.nombre}</dd>
            </dl>
          )}
          <dl className={FILA}>
            <dt className="text-base text-texto">Tu rol</dt>
            <dd className="text-base text-texto-2 first-letter:uppercase">{local?.rol ?? 'Sin dato'}</dd>
          </dl>
          <dl className={FILA}>
            <dt className="text-base text-texto">Zona horaria</dt>
            <dd className="truncate text-base text-texto-2">{ficha.zonaHoraria}</dd>
          </dl>
        </div>
      </section>

      <section aria-labelledby="ajustes-reservas" className="flex flex-col gap-3">
        <h2 id="ajustes-reservas" className={TITULO_GRUPO}>Reservas</h2>
        <div className={GRUPO}>
          <dl className={FILA}>
            <dt className="text-base text-texto">Seña</dt>
            <dd className="text-base text-texto-2 tabular-nums">{ficha.senaPorcentaje > 0 ? `${ficha.senaPorcentaje}% del turno` : 'No pide seña'}</dd>
          </dl>
          <dl className={FILA}>
            <dt className="text-base text-texto">Cancelación sin cargo</dt>
            <dd className="text-base text-texto-2 tabular-nums">Hasta {ficha.cancelacionHoras} h antes</dd>
          </dl>
        </div>
      </section>

      <section aria-labelledby="ajustes-canchas" className="flex flex-col gap-3">
        <h2 id="ajustes-canchas" className={TITULO_GRUPO}>Canchas activas</h2>
        {ficha.canchas.length === 0 ? (
          <p className="px-1 text-base text-texto-2">Todavía no hay canchas activas.</p>
        ) : (
          <ul className={GRUPO}>
            {ficha.canchas.map((c) => <li key={c.id} className={`${FILA} text-base text-texto`}>{c.nombre}</li>)}
          </ul>
        )}
      </section>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Link href="/panel/local" className={BOTON_SECUNDARIO}>Editar datos, fotos y canchas</Link>
        <button type="button" onClick={salir} disabled={saliendo} className={BOTON_SECUNDARIO}>{saliendo ? 'Cerrando…' : 'Cerrar sesión'}</button>
      </div>
      <p className="-mt-4 text-sm text-texto-2">La seña y la política de cancelación todavía no se editan desde la app.</p>
    </div>
  );
}
