'use client';

import { useState, type FormEvent } from 'react';
import { BOTON_PRIMARIO, BOTON_SECUNDARIO, CAMPO, ETIQUETA, fechaLarga, horaDeMinutos } from './datos';
import { usePanel } from './PanelProvider';
import { crearBloqueo, crearBloqueoDescubiertas, MOTIVOS_BLOQUEO, type MotivoBloqueo } from '@/lib/api/panel';
import { ErrorPanel, type FichaLocal } from '@/types/panel';

type Props = {
  ficha: FichaLocal;
  fecha: string;
  onGuardado: () => void;
  onCancelar: () => void;
};

/** Destino del bloqueo: 'local' = todo el local, 'descubiertas' = canchas sin techo, o el id de una cancha. */
type Destino = 'local' | 'descubiertas' | string;
type Errores = { destino?: string; horario?: string; detalle?: string };

// Horarios cada 30 minutos. 1440 = fin del día (00:00 del día siguiente).
const MINUTOS = Array.from({ length: 49 }, (_, i) => i * 30);
const etiquetaMinuto = (m: number) => (m === 1440 ? '24:00' : horaDeMinutos(m));

/** Bloqueo de una cancha, de las descubiertas o de todo el local. El servidor valida solapamientos y permisos. */
export function FormularioBloqueo({ ficha, fecha, onGuardado, onCancelar }: Props) {
  const { avisar, refrescarTurnos } = usePanel();
  const [motivo, setMotivo] = useState<MotivoBloqueo>('lluvia');
  const [destino, setDestino] = useState<Destino>(ficha.canchas[0]?.id ?? 'local');
  const [desdeMin, setDesdeMin] = useState(18 * 60);
  const [hastaMin, setHastaMin] = useState(22 * 60);
  const [detalle, setDetalle] = useState('');
  const [errores, setErrores] = useState<Errores>({});
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (enviando) return;
    const nuevos: Errores = {};
    if (hastaMin <= desdeMin) nuevos.horario = 'La hora de fin tiene que ser posterior a la de inicio.';
    if (detalle.trim().length > 300) nuevos.detalle = 'El detalle no puede tener más de 300 caracteres.';
    setErrores(nuevos);
    if (nuevos.horario || nuevos.detalle) return;

    setEnviando(true);
    const base = { motivo, detalle, fecha, desdeMin, hastaMin };
    try {
      const resultado =
        destino === 'descubiertas'
          ? await crearBloqueoDescubiertas(ficha, base)
          : await crearBloqueo(ficha, { ...base, canchaId: destino === 'local' ? null : destino });
      refrescarTurnos();
      const canchas = 'canchas' in resultado ? ` en ${resultado.canchas} canchas` : '';
      const n = resultado.reservasAfectadas;
      if (n > 0) {
        avisar(
          `Bloqueo guardado${canchas}. ${n === 1 ? 'Queda 1 turno reservado' : `Quedan ${n} turnos reservados`} dentro del horario: el bloqueo no los cancela. Revisalos en la agenda.`,
          'aviso',
        );
      } else {
        avisar(`Bloqueo guardado${canchas}.`);
      }
      onGuardado();
    } catch (err) {
      if (err instanceof ErrorPanel && err.codigo === 'validacion') setErrores({ horario: err.message });
      else avisar(err instanceof ErrorPanel ? err.message : 'No pudimos guardar el bloqueo. Probá de nuevo.', 'error');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={enviar} noValidate aria-busy={enviando} className="flex flex-col gap-5">
      <p className="text-base text-texto-2">{fechaLarga(fecha)}</p>

      <div className="flex flex-col gap-2">
        <label htmlFor="bloqueo-motivo" className={ETIQUETA}>Motivo</label>
        <select id="bloqueo-motivo" value={motivo} onChange={(e) => setMotivo(e.target.value as MotivoBloqueo)} className={CAMPO}>
          {MOTIVOS_BLOQUEO.map((m) => <option key={m.valor} value={m.valor}>{m.texto}</option>)}
        </select>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="bloqueo-destino" className={ETIQUETA}>Qué se bloquea</label>
        <select id="bloqueo-destino" value={destino} onChange={(e) => setDestino(e.target.value)} className={CAMPO}>
          <option value="local">Todo el local</option>
          <option value="descubiertas">Todas las canchas descubiertas</option>
          {ficha.canchas.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <label htmlFor="bloqueo-desde" className={ETIQUETA}>Desde</label>
          <select
            id="bloqueo-desde"
            value={desdeMin}
            onChange={(e) => setDesdeMin(Number(e.target.value))}
            aria-invalid={Boolean(errores.horario)}
            aria-describedby={errores.horario ? 'bloqueo-horario-error' : undefined}
            className={CAMPO}
          >
            {MINUTOS.filter((m) => m < 1440).map((m) => <option key={m} value={m}>{etiquetaMinuto(m)}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="bloqueo-hasta" className={ETIQUETA}>Hasta</label>
          <select
            id="bloqueo-hasta"
            value={hastaMin}
            onChange={(e) => setHastaMin(Number(e.target.value))}
            aria-invalid={Boolean(errores.horario)}
            className={CAMPO}
          >
            {MINUTOS.filter((m) => m > 0).map((m) => <option key={m} value={m}>{etiquetaMinuto(m)}</option>)}
          </select>
        </div>
      </div>
      {errores.horario ? <p id="bloqueo-horario-error" role="alert" className="-mt-3 text-sm text-error">{errores.horario}</p> : null}

      <div className="flex flex-col gap-2">
        <label htmlFor="bloqueo-detalle" className={ETIQUETA}>Detalle (opcional)</label>
        <input
          id="bloqueo-detalle"
          value={detalle}
          onChange={(e) => setDetalle(e.target.value)}
          maxLength={300}
          autoComplete="off"
          aria-invalid={Boolean(errores.detalle)}
          aria-describedby="bloqueo-detalle-ayuda"
          className={CAMPO}
        />
        <p id="bloqueo-detalle-ayuda" role={errores.detalle ? 'alert' : undefined} className={`text-sm ${errores.detalle ? 'text-error' : 'text-texto-2'}`}>
          {errores.detalle ?? 'Por ejemplo: "Torneo de verano, categoría 6ta".'}
        </p>
      </div>

      <p className="text-sm text-texto-2">
        Un bloqueo no cancela los turnos que ya están reservados en ese horario. Te los mostramos después de guardar para que los revises.
      </p>

      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancelar} className={BOTON_SECUNDARIO}>Volver</button>
        <button type="submit" disabled={enviando} className={BOTON_PRIMARIO}>
          {enviando ? 'Guardando…' : 'Bloquear cancha'}
        </button>
      </div>
    </form>
  );
}
