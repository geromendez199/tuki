'use client';

import { useState } from 'react';
import { BOTON_SECUNDARIO } from './datos';
import { useConsulta } from './useConsulta';
import { listarResenasPanel, moderarResena, type ResenaPanel } from '@/lib/api/panel';
import { fechaConAnio } from '@/lib/publico';
import { ErrorPanel } from '@/types/panel';
import { Estrellas } from '@/components/Estrellas';
import { EsqueletoFilas } from '@/components/ui/Esqueleto';
import { EstadoError } from '@/components/ui/EstadoError';
import { EstadoVacio } from '@/components/ui/EstadoVacio';

type Props = {
  venueId: string;
  zonaHoraria: string;
  /** Titular del local o administración de la plataforma. El resto del equipo las ve pero no las oculta. */
  puedeOcultar: boolean;
  /** Administración de la plataforma: además restaura. */
  puedeRestaurar: boolean;
  onOk: (texto: string) => void;
  onError: (e: unknown) => void;
};

/** Reseñas del local tal como las ve el público, más las ocultas. Ocultar no borra: la reseña queda guardada. */
export function ResenasLocal({ venueId, zonaHoraria, puedeOcultar, puedeRestaurar, onOk, onError }: Props) {
  const [version, setVersion] = useState(0);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [armada, setArmada] = useState<string | null>(null);
  const consulta = useConsulta(() => listarResenasPanel(venueId), `${venueId}:${version}`);

  const cambiar = async (r: ResenaPanel, oculta: boolean) => {
    if (ocupado) return;
    setOcupado(r.id);
    try {
      await moderarResena(r.id, oculta);
      setArmada(null);
      onOk(oculta ? 'Ocultaste la reseña. Ya no se ve en la ficha ni cuenta en el promedio.' : 'Restauraste la reseña.');
      setVersion((v) => v + 1);
    } catch (e) {
      onError(e instanceof ErrorPanel ? e : new ErrorPanel('No pudimos guardar el cambio. Probá de nuevo.', 'servidor'));
      setVersion((v) => v + 1);
    } finally {
      setOcupado(null);
    }
  };

  if (consulta.cargando) return <EsqueletoFilas filas={3} />;
  if (consulta.error) return <EstadoError mensaje={consulta.error} onReintentar={() => setVersion((v) => v + 1)} />;
  const lista = consulta.datos ?? [];
  if (lista.length === 0) {
    return <EstadoVacio icono="estrella" titulo="Todavía no hay reseñas" texto="Aparecen cuando alguien califica un turno completado en tu local." />;
  }

  return (
    <section aria-labelledby="resenas-local" className="flex flex-col gap-4">
      <h2 id="resenas-local" className="text-lg font-semibold tracking-tight text-texto">Reseñas</h2>
      <p className="text-sm text-texto-2">
        Las reseñas son de quienes completaron un turno acá. {puedeOcultar ? 'Podés ocultar una que incumpla las normas: no se borra y Tuki puede revisarla.' : 'Solo el titular puede ocultarlas.'}
      </p>
      <ul className="flex flex-col divide-y divide-linea border-y border-linea">
        {lista.map((r) => (
          <li key={r.id} className="flex flex-col gap-2 py-4">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-base text-texto">
              <Estrellas puntaje={r.puntaje} />
              <span className="font-semibold">{r.puntaje} de 5</span>
              <span className="text-texto-2">{r.autor} · {fechaConAnio(r.creadoEn, zonaHoraria)}</span>
              {r.oculta ? <span className="rounded-full bg-superficie-hundida px-3 py-1 text-sm font-medium text-texto">Oculta</span> : null}
              {r.reportesAbiertos > 0 ? (
                <span className="rounded-full bg-alerta-suave px-3 py-1 text-sm font-medium text-alerta">
                  {r.reportesAbiertos} {r.reportesAbiertos === 1 ? 'reporte abierto' : 'reportes abiertos'}
                </span>
              ) : null}
            </p>
            {r.comentario ? <p className="max-w-prose text-base text-texto">{r.comentario}</p> : <p className="text-sm text-texto-2">Sin comentario.</p>}
            {puedeOcultar && !r.oculta && !r.restaurada ? (
              <div>
                {armada === r.id ? (
                  <button type="button" disabled={ocupado !== null} onClick={() => cambiar(r, true)} className="inline-flex min-h-12 items-center justify-center rounded-full bg-error px-6 text-base font-semibold text-fondo disabled:opacity-60">
                    {ocupado === r.id ? 'Ocultando…' : 'Tocá de nuevo para ocultar'}<span className="sr-only"> la reseña de {r.autor}</span>
                  </button>
                ) : (
                  <button type="button" disabled={ocupado !== null} onClick={() => setArmada(r.id)} className={BOTON_SECUNDARIO}>
                    Ocultar<span className="sr-only"> la reseña de {r.autor}</span>
                  </button>
                )}
              </div>
            ) : null}
            {r.restaurada && !r.oculta && puedeOcultar && !puedeRestaurar ? (
              <p className="text-sm text-texto-2">Tuki la revisó y la dejó visible.</p>
            ) : null}
            {puedeRestaurar && r.oculta ? (
              <div>
                <button type="button" disabled={ocupado !== null} onClick={() => cambiar(r, false)} className={BOTON_SECUNDARIO}>
                  Restaurar<span className="sr-only"> la reseña de {r.autor}</span>
                </button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
