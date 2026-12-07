'use client';

import { useState } from 'react';
import { METRICA } from '@/components/panel/datos';
import { useConsulta } from '@/components/panel/useConsulta';
import { resumen } from '@/lib/api/admin';
import { Cargando, ErrorCarga, SECCION, TITULO_SECCION, Vacio } from './comun';

const ESTADO_TEXTO: Record<string, string> = {
  pendiente: 'Pendientes',
  activo: 'Activos',
  suspendido: 'Suspendidos',
  archivado: 'Archivados',
};

export function Resumen() {
  const [version, setVersion] = useState(0);
  const consulta = useConsulta(() => resumen(), String(version));
  const datos = consulta.datos;

  if (consulta.cargando) return <Cargando texto="Cargando el resumen…" />;
  if (consulta.error || !datos) {
    return <ErrorCarga mensaje={consulta.error ?? 'No pudimos cargar el resumen.'} onReintentar={() => setVersion((v) => v + 1)} />;
  }

  const estados = Object.entries(datos.locales);

  return (
    <div className={SECCION}>
      <h2 className={TITULO_SECCION}>Resumen de la plataforma</h2>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className={METRICA}>
          <dt className="text-sm text-texto-2">Canchas activas</dt>
          <dd className="text-2xl font-semibold text-texto">{datos.canchas_activas}</dd>
        </div>
        <div className={METRICA}>
          <dt className="text-sm text-texto-2">Reservas de hoy</dt>
          <dd className="text-2xl font-semibold text-texto">{datos.reservas_hoy}</dd>
        </div>
        <div className={METRICA}>
          <dt className="text-sm text-texto-2">Reservas del mes</dt>
          <dd className="text-2xl font-semibold text-texto">{datos.reservas_mes}</dd>
        </div>
        <div className={METRICA}>
          <dt className="text-sm text-texto-2">Locales</dt>
          <dd className="text-2xl font-semibold text-texto">
            {estados.reduce((total, [, n]) => total + Number(n), 0)}
          </dd>
        </div>
      </dl>

      <div className="flex flex-wrap gap-x-6 gap-y-2 text-base text-texto">
        {estados.length === 0 ? <Vacio>Todavía no hay locales cargados.</Vacio> : null}
        {estados.map(([estado, n]) => (
          <p key={estado}>
            <span className="text-texto-2">{ESTADO_TEXTO[estado] ?? estado}:</span> {Number(n)}
          </p>
        ))}
      </div>

      <h3 className="text-base font-semibold text-texto">Por ciudad</h3>
      {datos.ciudades.length === 0 ? (
        <Vacio>No hay ciudades cargadas.</Vacio>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[32rem] border-collapse text-left text-base text-texto">
            <thead>
              <tr className="border-b border-linea text-sm text-texto-2">
                <th scope="col" className="py-2 pr-4 font-medium">Ciudad</th>
                <th scope="col" className="py-2 pr-4 font-medium">Locales (activos)</th>
                <th scope="col" className="py-2 pr-4 font-medium">Canchas activas</th>
                <th scope="col" className="py-2 pr-4 font-medium">Hoy</th>
                <th scope="col" className="py-2 font-medium">Mes</th>
              </tr>
            </thead>
            <tbody>
              {datos.ciudades.map((c) => (
                <tr key={c.id} className="border-b border-linea">
                  <th scope="row" className="py-3 pr-4 font-medium">{c.nombre}</th>
                  <td className="py-3 pr-4">{c.locales} ({c.locales_activos})</td>
                  <td className="py-3 pr-4">{c.canchas_activas}</td>
                  <td className="py-3 pr-4">{c.reservas_hoy}</td>
                  <td className="py-3">{c.reservas_mes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-sm text-texto-2">Hoy y el mes se calculan en la zona horaria de cada ciudad.</p>
    </div>
  );
}
