'use client';

import { useState } from 'react';
import { BOTON_SECUNDARIO } from './datos';
import { usePanel } from './PanelProvider';
import { useConsulta } from './useConsulta';
import { cancelarInscripcion, listarInscriptos, responderInscripcion, type InscriptoPanel, type TorneoPanel } from '@/lib/api/panel';
import { enlaceWhatsapp, fechaHoraLocal } from '@/lib/publico';
import { ErrorPanel, type FichaLocal } from '@/types/panel';
import { EsqueletoFilas } from '@/components/ui/Esqueleto';
import { EstadoError } from '@/components/ui/EstadoError';
import { EstadoVacio } from '@/components/ui/EstadoVacio';

const ESTADO: Record<InscriptoPanel['estado'], { texto: string; clase: string }> = {
  pendiente: { texto: 'Pendiente de confirmar', clase: 'bg-alerta-suave text-alerta' },
  confirmada: { texto: 'Confirmada', clase: 'bg-ok-suave text-ok' },
  cancelada: { texto: 'Cancelada', clase: 'bg-error-suave text-error' },
};

/** Equipos inscriptos a un torneo: contacto por WhatsApp y respuesta (confirmar o rechazar). Sólo el equipo del local. */
export function InscriptosTorneo({ ficha, torneo, onCambio }: { ficha: FichaLocal; torneo: TorneoPanel; onCambio: () => void }) {
  const { avisar } = usePanel();
  const [version, setVersion] = useState(0);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [armado, setArmado] = useState<string | null>(null);
  const consulta = useConsulta(() => listarInscriptos(torneo.id), `${torneo.id}:${version}`);

  const responder = async (i: InscriptoPanel, estado: 'confirmada' | 'cancelada') => {
    if (ocupado) return;
    setOcupado(i.id);
    try {
      await responderInscripcion(i.id, estado);
      avisar(estado === 'confirmada' ? `Confirmaste a ${i.equipo}.` : `Rechazaste la inscripción de ${i.equipo}. El cupo quedó libre.`);
      setArmado(null);
      setVersion((v) => v + 1);
      onCambio();
    } catch (e) {
      avisar(e instanceof ErrorPanel ? e.message : 'No pudimos guardar la respuesta. Probá de nuevo.', 'error');
      setVersion((v) => v + 1);
    } finally {
      setOcupado(null);
    }
  };

  const cancelar = async (i: InscriptoPanel) => {
    if (ocupado) return;
    setOcupado(i.id);
    try {
      await cancelarInscripcion(i.id);
      avisar(`Cancelaste la inscripción de ${i.equipo}. El cupo quedó libre.`);
      setArmado(null);
      setVersion((v) => v + 1);
      onCambio();
    } catch (e) {
      avisar(e instanceof ErrorPanel ? e.message : 'No pudimos cancelar la inscripción. Probá de nuevo.', 'error');
      setVersion((v) => v + 1);
    } finally {
      setOcupado(null);
    }
  };

  if (consulta.cargando) return <EsqueletoFilas filas={3} />;
  if (consulta.error) return <EstadoError mensaje={consulta.error} onReintentar={() => setVersion((v) => v + 1)} />;
  const lista = consulta.datos ?? [];
  if (lista.length === 0) {
    return <EstadoVacio icono="equipo" titulo="Todavía no hay equipos inscriptos" texto="Aparecen acá cuando alguien se anota desde la página del torneo." />;
  }

  return (
    <div className="flex flex-col gap-4">
      <p aria-live="polite" className="text-sm text-texto-2">
        {torneo.confirmadas} confirmados y {torneo.pendientes} pendientes de {torneo.cupos} cupos. Escribile al equipo por WhatsApp y después confirmá o rechazá.
      </p>
      <ul className="flex flex-col divide-y divide-linea border-y border-linea">
        {lista.map((i) => {
          const e = ESTADO[i.estado];
          const mensaje = `Hola, te escribo de ${ficha.nombre} por la inscripción de ${i.equipo} al torneo ${torneo.nombre}.`;
          return (
            <li key={i.id} className="flex flex-col gap-3 py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-base font-semibold text-texto">{i.equipo}</span>
                <span className={`rounded-full px-3 py-1 text-sm font-medium ${e.clase}`}>{e.texto}</span>
              </div>
              <p className="text-sm text-texto-2">
                Se anotó el {fechaHoraLocal(i.creadoEn, ficha.zonaHoraria)} · <span className="tabular-nums">{i.whatsapp}</span>
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href={enlaceWhatsapp(i.whatsapp, mensaje)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={BOTON_SECUNDARIO}
                >
                  Escribir por WhatsApp<span className="sr-only"> a {i.equipo} (se abre en otra pestaña)</span>
                </a>
                {i.estado === 'pendiente' ? (
                  <>
                    <button type="button" disabled={ocupado !== null} onClick={() => responder(i, 'confirmada')} className="inline-flex min-h-12 items-center justify-center rounded-full bg-marca px-6 text-base font-semibold text-sobre-marca transition-[transform,background-color] duration-300 hover:bg-marca/90 active:scale-[0.98] disabled:opacity-60">
                      {ocupado === i.id ? 'Guardando…' : 'Confirmar'}<span className="sr-only"> a {i.equipo}</span>
                    </button>
                    {armado === i.id ? (
                      <button type="button" disabled={ocupado !== null} onClick={() => responder(i, 'cancelada')} className="inline-flex min-h-12 items-center justify-center rounded-full bg-error px-6 text-base font-semibold text-fondo disabled:opacity-60">
                        Tocá de nuevo para rechazar<span className="sr-only"> a {i.equipo}. No se puede deshacer.</span>
                      </button>
                    ) : (
                      <button type="button" disabled={ocupado !== null} onClick={() => setArmado(i.id)} className={BOTON_SECUNDARIO}>
                        Rechazar<span className="sr-only"> a {i.equipo}</span>
                      </button>
                    )}
                  </>
                ) : null}
                {i.estado === 'confirmada' && torneo.estado !== 'finalizado' ? (
                  armado === `cancelar-${i.id}` ? (
                    <button type="button" disabled={ocupado !== null} onClick={() => cancelar(i)} className="inline-flex min-h-12 items-center justify-center rounded-full bg-error px-6 text-base font-semibold text-fondo disabled:opacity-60">
                      {ocupado === i.id ? 'Cancelando…' : 'Tocá de nuevo para cancelar'}<span className="sr-only"> la inscripción de {i.equipo}. Libera el cupo y no se puede deshacer.</span>
                    </button>
                  ) : (
                    <button type="button" disabled={ocupado !== null} onClick={() => setArmado(`cancelar-${i.id}`)} className={BOTON_SECUNDARIO}>
                      Cancelar inscripción<span className="sr-only"> de {i.equipo}</span>
                    </button>
                  )
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
