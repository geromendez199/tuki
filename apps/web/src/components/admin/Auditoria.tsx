'use client';

import { useState, type FormEvent } from 'react';
import { CAMPO, ETIQUETA } from '@/components/panel/datos';
import { useConsulta } from '@/components/panel/useConsulta';
import { auditoria } from '@/lib/api/admin';
import { BOTON_ACCION, Cargando, ErrorCarga, SECCION, TITULO_SECCION, Vacio, fechaCorta } from './comun';

export function Auditoria() {
  const [textoAccion, setTextoAccion] = useState('');
  const [accion, setAccion] = useState('');
  const [version, setVersion] = useState(0);
  const consulta = useConsulta(() => auditoria(accion), JSON.stringify([accion, version]));

  const filtrar = (e: FormEvent) => {
    e.preventDefault();
    setAccion(textoAccion.trim());
  };

  return (
    <div className={SECCION}>
      <h2 className={TITULO_SECCION}>Auditoría</h2>
      <p className="text-sm text-texto-2">Últimas 100 acciones sensibles. Los emails no se guardan en la auditoría.</p>
      <form onSubmit={filtrar} role="search" className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex flex-1 flex-col gap-2">
          <label htmlFor="auditoria-accion" className={ETIQUETA}>Acción (exacta)</label>
          <input id="auditoria-accion" value={textoAccion} onChange={(e) => setTextoAccion(e.target.value)} placeholder="admin_cambiar_estado" autoCapitalize="none" className={CAMPO} />
        </div>
        <button type="submit" className={BOTON_ACCION}>Filtrar</button>
      </form>

      {consulta.cargando ? <Cargando texto="Cargando auditoría…" /> : null}
      {!consulta.cargando && (consulta.error || !consulta.datos) ? (
        <ErrorCarga mensaje={consulta.error ?? 'No pudimos cargar la auditoría.'} onReintentar={() => setVersion((v) => v + 1)} />
      ) : null}
      {!consulta.cargando && consulta.datos && consulta.datos.length === 0 ? <Vacio>No hay registros con ese filtro.</Vacio> : null}
      {consulta.datos && consulta.datos.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] border-collapse text-left text-sm text-texto">
            <thead>
              <tr className="border-b border-linea text-texto-2">
                <th scope="col" className="py-2 pr-4 font-medium">Cuándo</th>
                <th scope="col" className="py-2 pr-4 font-medium">Acción</th>
                <th scope="col" className="py-2 pr-4 font-medium">Tabla</th>
                <th scope="col" className="py-2 pr-4 font-medium">Registro</th>
                <th scope="col" className="py-2 font-medium">Detalle</th>
              </tr>
            </thead>
            <tbody>
              {consulta.datos.map((r) => (
                <tr key={r.id} className="border-b border-linea align-top">
                  <td className="py-2 pr-4 whitespace-nowrap">{fechaCorta(r.creado_en)}</td>
                  <td className="py-2 pr-4">{r.accion}</td>
                  <td className="py-2 pr-4">{r.tabla}</td>
                  <td className="py-2 pr-4 font-mono text-xs break-all">{r.registro_id}</td>
                  <td className="py-2 font-mono text-xs break-all">{JSON.stringify(r.detalle)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
