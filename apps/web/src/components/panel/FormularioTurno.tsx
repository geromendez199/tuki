'use client';

import { useState, type FormEvent } from 'react';
import { CANCHAS, ETIQUETA_ESTADO, HORAS, type EstadoTurno, type Turno } from './datos';
import { usePanel } from './PanelProvider';

const CAMPO = 'h-11 w-full rounded-xl border border-control-borde bg-superficie px-3 text-base text-texto';
const ETIQUETA = 'text-sm font-medium text-texto';

type Props = { turno?: Turno; inicial?: { cancha: string; hora: string }; onGuardado: () => void; onCancelar: () => void };

/** Alta o edición de un turno. Valida en el cliente y repite la regla de conflicto contra la lista de la sesión. */
export function FormularioTurno({ turno, inicial, onGuardado, onCancelar }: Props) {
  const { turnos, guardarTurno, cambiarEstado, nuevoId, avisar } = usePanel();
  const [cliente, setCliente] = useState(turno?.cliente ?? '');
  const [cancha, setCancha] = useState<string>(turno?.cancha ?? inicial?.cancha ?? CANCHAS[0]);
  const [hora, setHora] = useState<string>(turno?.hora ?? inicial?.hora ?? HORAS[0]);
  const [estado, setEstado] = useState<EstadoTurno>(turno?.estado ?? 'pendiente');
  const [errores, setErrores] = useState<{ cliente?: string; hora?: string }>({});

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const nuevo: Partial<{ cliente: string; hora: string }> = {};
    if (cliente.trim().length < 2) nuevo.cliente = 'Escribí el nombre de quien reserva.';
    const choca = turnos.some((t) => t.id !== turno?.id && t.cancha === cancha && t.hora === hora && t.estado !== 'cancelado');
    if (choca) nuevo.hora = 'Esa cancha ya tiene un turno a esa hora.';
    setErrores(nuevo);
    if (nuevo.cliente || nuevo.hora) return;
    guardarTurno({ id: turno?.id ?? nuevoId(), cliente: cliente.trim(), cancha, hora, estado });
    avisar(turno ? 'Turno actualizado en esta vista de ejemplo' : 'Turno creado en esta vista de ejemplo');
    onGuardado();
  };

  const cancelarTurno = () => {
    if (!turno) return;
    cambiarEstado(turno.id, 'cancelado');
    avisar('Turno cancelado en esta vista de ejemplo');
    onGuardado();
  };

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <label htmlFor="turno-cliente" className={ETIQUETA}>Cliente</label>
        <input
          id="turno-cliente"
          value={cliente}
          onChange={(e) => setCliente(e.target.value)}
          autoComplete="off"
          aria-invalid={Boolean(errores.cliente)}
          aria-describedby={errores.cliente ? 'turno-cliente-error' : undefined}
          className={CAMPO}
        />
        {errores.cliente ? <p id="turno-cliente-error" role="alert" className="text-sm text-error">{errores.cliente}</p> : null}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="turno-cancha" className={ETIQUETA}>Cancha</label>
          <select id="turno-cancha" value={cancha} onChange={(e) => setCancha(e.target.value)} className={CAMPO}>
            {CANCHAS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="turno-hora" className={ETIQUETA}>Hora</label>
          <select
            id="turno-hora"
            value={hora}
            onChange={(e) => setHora(e.target.value)}
            aria-invalid={Boolean(errores.hora)}
            aria-describedby={errores.hora ? 'turno-hora-error' : undefined}
            className={CAMPO}
          >
            {HORAS.map((h) => <option key={h} value={h}>{h}</option>)}
          </select>
        </div>
      </div>
      {errores.hora ? <p id="turno-hora-error" role="alert" className="-mt-3 text-sm text-error">{errores.hora}</p> : null}

      <div className="flex flex-col gap-2">
        <label htmlFor="turno-estado" className={ETIQUETA}>Estado</label>
        <select id="turno-estado" value={estado} onChange={(e) => setEstado(e.target.value as EstadoTurno)} className={CAMPO}>
          {(['pendiente', 'confirmado'] as const).map((s) => <option key={s} value={s}>{ETIQUETA_ESTADO[s]}</option>)}
        </select>
      </div>

      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
        {turno && turno.estado !== 'cancelado' ? (
          <button type="button" onClick={cancelarTurno} className="inline-flex min-h-11 items-center justify-center rounded-full px-4 text-base font-semibold text-error transition-colors duration-300 hover:bg-error-suave">
            Cancelar turno
          </button>
        ) : <span />}
        <div className="flex flex-col-reverse gap-3 sm:flex-row">
          <button type="button" onClick={onCancelar} className="inline-flex min-h-12 items-center justify-center rounded-full border border-control-borde px-6 text-base font-semibold text-texto transition-colors duration-300 hover:bg-marca-suave">
            Volver
          </button>
          <button type="submit" className="inline-flex min-h-12 items-center justify-center rounded-full bg-marca px-6 text-base font-semibold text-sobre-marca transition-[transform,background-color] duration-300 hover:bg-marca/90 active:scale-[0.98]">
            Guardar
          </button>
        </div>
      </div>
    </form>
  );
}
