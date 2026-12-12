'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BOTON_SECUNDARIO, CAMPO } from './datos';
import { usePanel } from './PanelProvider';
import { cerrarSesion } from '@/lib/api/panel';

const SECCION = 'flex flex-col gap-4 rounded-sm border border-linea bg-superficie p-5';
const TITULO = 'text-base font-semibold tracking-tight text-texto';
const FILA = 'flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-1';

/** Cuenta del equipo y reglas del local que se leen (seña y cancelación todavía no se editan desde la app). */
export function CuentaLocal() {
  const { ficha, local, locales, elegirLocal, avisar } = usePanel();
  const [saliendo, setSaliendo] = useState(false);
  const router = useRouter();

  if (!ficha) return null;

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

  return (
    <section aria-labelledby="cuenta-local" className={SECCION}>
      <h2 id="cuenta-local" className={TITULO}>Cuenta y reservas</h2>

      {locales.length > 1 ? (
        <div className={FILA}>
          <label htmlFor="cuenta-local-elegido" className="text-base text-texto">Local activo</label>
          <select id="cuenta-local-elegido" value={ficha.id} onChange={(e) => elegirLocal(e.target.value)} className={`${CAMPO} w-auto max-w-[60%]`}>
            {locales.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}
          </select>
        </div>
      ) : null}

      <dl className="flex flex-col gap-2">
        <div className={FILA}><dt className="text-base text-texto">Tu rol</dt><dd className="text-base text-texto-2 first-letter:uppercase">{local?.rol ?? 'Sin dato'}</dd></div>
        <div className={FILA}><dt className="text-base text-texto">Zona horaria</dt><dd className="text-base text-texto-2">{ficha.zonaHoraria}</dd></div>
        <div className={FILA}><dt className="text-base text-texto">Seña</dt><dd className="text-base text-texto-2 tabular-nums">{ficha.senaPorcentaje > 0 ? `${ficha.senaPorcentaje}% del turno` : 'No pide seña'}</dd></div>
        <div className={FILA}><dt className="text-base text-texto">Cancelación sin cargo</dt><dd className="text-base text-texto-2 tabular-nums">Hasta {ficha.cancelacionHoras} h antes</dd></div>
      </dl>
      <p className="text-sm text-texto-2">La seña y la política de cancelación todavía no se editan desde la app.</p>

      <button type="button" onClick={salir} disabled={saliendo} className={`${BOTON_SECUNDARIO} w-fit`}>{saliendo ? 'Cerrando…' : 'Cerrar sesión'}</button>
    </section>
  );
}
