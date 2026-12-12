'use client';

import { useState } from 'react';
import { METRICA } from '@/components/panel/datos';
import { useConsulta } from '@/components/panel/useConsulta';
import { resumen } from '@/lib/api/admin';
import type { Destino } from './PanelAdmin';
import { Cargando, ErrorCarga, SECCION, TITULO_SECCION, Vacio } from './comun';

type Ir = (d: Omit<Destino, 'n'>) => void;

export function Inicio({ onIr }: { onIr: Ir }) {
  const [version, setVersion] = useState(0);
  const consulta = useConsulta(() => resumen(), String(version));
  const datos = consulta.datos;

  if (consulta.cargando) return <Cargando texto="Cargando el resumen…" />;
  if (consulta.error || !datos) {
    return <ErrorCarga mensaje={consulta.error ?? 'No pudimos cargar el resumen.'} onReintentar={() => setVersion((v) => v + 1)} />;
  }

  const clubes = Object.values(datos.locales).reduce((total, n) => total + Number(n), 0);
  const pendientes = Number(datos.locales.pendiente ?? 0);

  return (
    <div className={SECCION}>
      <section aria-labelledby="kpis" className="flex flex-col gap-3">
        <h2 id="kpis" className="sr-only">Números principales</h2>
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className={METRICA}>
            <dt className="text-sm text-texto-2">Clubes</dt>
            <dd className="text-2xl font-bold text-texto">{clubes}</dd>
          </div>
          <div className={METRICA}>
            <dt className="text-sm text-texto-2">Canchas activas</dt>
            <dd className="text-2xl font-bold text-texto">{datos.canchas_activas}</dd>
          </div>
          <div className={METRICA}>
            <dt className="text-sm text-texto-2">Reservas hoy</dt>
            <dd className="text-2xl font-bold text-texto">{datos.reservas_hoy}</dd>
          </div>
          <div className={METRICA}>
            <dt className="text-sm text-texto-2">Reservas en el mes</dt>
            <dd className="text-2xl font-bold text-texto">{datos.reservas_mes}</dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="acciones" className="flex flex-col gap-3">
        <h2 id="acciones" className={TITULO_SECCION}>Acciones rápidas</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => onIr({ seccion: 'clubes', filtroClubes: 'pendiente' })}
            className="flex min-h-20 flex-col items-start justify-center gap-1 rounded-sm bg-marca px-5 py-4 text-left text-sobre-marca"
          >
            <span className="text-base font-semibold">Aprobar o gestionar clubes</span>
            <span className="text-sm">{pendientes} pendiente{pendientes === 1 ? '' : 's'} de activar</span>
          </button>
          <button
            type="button"
            onClick={() => onIr({ seccion: 'usuarios' })}
            className="flex min-h-20 flex-col items-start justify-center gap-1 rounded-sm border border-control-borde px-5 py-4 text-left text-texto hover:bg-marca-suave"
          >
            <span className="text-base font-semibold">Blanquear clave a un usuario</span>
            <span className="text-sm text-texto-2">Buscá por DNI o NIE</span>
          </button>
          <button
            type="button"
            onClick={() => onIr({ seccion: 'ajustes', ajuste: 'ciudades' })}
            className="flex min-h-20 flex-col items-start justify-center gap-1 rounded-sm border border-control-borde px-5 py-4 text-left text-texto hover:bg-marca-suave"
          >
            <span className="text-base font-semibold">Agregar ciudad o deporte</span>
            <span className="text-sm text-texto-2">Ciudades, canchas y categorías</span>
          </button>
        </div>
      </section>

      <section aria-labelledby="por-ciudad" className="flex flex-col gap-3">
        <h2 id="por-ciudad" className={TITULO_SECCION}>Por ciudad</h2>
        {datos.ciudades.length === 0 ? (
          <Vacio>Todavía no hay ciudades cargadas. Agregalas en Ajustes.</Vacio>
        ) : (
          <ul className="flex flex-col divide-y divide-linea border-y border-linea">
            {datos.ciudades.map((c) => (
              <li key={c.id} className="flex flex-col gap-2 py-4">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-base font-semibold text-texto">{c.nombre}</h3>
                  <span className="text-sm text-texto-2">{c.pais}</span>
                </div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
                  <div><dt className="inline text-texto-2">Clubes activos: </dt><dd className="inline text-texto">{c.locales_activos} de {c.locales}</dd></div>
                  <div><dt className="inline text-texto-2">Canchas: </dt><dd className="inline text-texto">{c.canchas_activas}</dd></div>
                  <div><dt className="inline text-texto-2">Hoy: </dt><dd className="inline text-texto">{c.reservas_hoy}</dd></div>
                  <div><dt className="inline text-texto-2">Mes: </dt><dd className="inline text-texto">{c.reservas_mes}</dd></div>
                </dl>
              </li>
            ))}
          </ul>
        )}
        <p className="text-sm text-texto-2">Hoy y el mes se cuentan en la hora de cada ciudad.</p>
      </section>
    </div>
  );
}
