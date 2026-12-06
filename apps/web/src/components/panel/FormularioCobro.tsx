'use client';

import { useState, type FormEvent } from 'react';
import { MEDIO_ETIQUETA, turnosActivos, type ConceptoCobro, type MedioCobro, type Transaccion } from './datos';
import { usePanel } from './PanelProvider';

const CAMPO = 'h-11 w-full rounded-xl border border-control-borde bg-superficie px-3 text-base text-texto';
const ETIQUETA = 'text-sm font-medium text-texto';
const MONTO_MAXIMO_PESOS = 10_000_000;

/** Registro manual de un cobro. Valida el monto en pesos y lo guarda en centavos. */
export function FormularioCobro({ onGuardado, onCancelar }: { onGuardado: () => void; onCancelar: () => void }) {
  const { turnos, nuevoId, registrarTransaccion, avisar } = usePanel();
  const activos = turnosActivos(turnos);
  const [turnoId, setTurnoId] = useState<string>(activos[0]?.id ?? '');
  const [monto, setMonto] = useState('');
  const [concepto, setConcepto] = useState<ConceptoCobro>('Seña');
  const [medio, setMedio] = useState<MedioCobro>('efectivo');
  const [error, setError] = useState<string | null>(null);

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const pesos = Number(monto.replace(',', '.'));
    if (!monto.trim() || !Number.isFinite(pesos) || pesos <= 0) {
      setError('Escribí un monto mayor a cero.');
      return;
    }
    if (pesos > MONTO_MAXIMO_PESOS) {
      setError('El monto supera el máximo permitido.');
      return;
    }
    const turno = activos.find((t) => t.id === turnoId);
    const ahora = new Date();
    const hora = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;
    const nueva: Transaccion = {
      id: nuevoId(),
      hora,
      cliente: turno?.cliente ?? 'Sin turno asociado',
      concepto,
      medio,
      montoCentavos: Math.round(pesos * 100),
      turnoId: turno?.id,
    };
    registrarTransaccion(nueva);
    avisar('Cobro registrado en esta vista de ejemplo');
    onGuardado();
  };

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <label htmlFor="cobro-monto" className={ETIQUETA}>Monto en pesos</label>
        <input
          id="cobro-monto"
          value={monto}
          onChange={(e) => setMonto(e.target.value)}
          inputMode="decimal"
          placeholder="0"
          autoComplete="off"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'cobro-error' : undefined}
          className={`${CAMPO} tabular-nums`}
        />
        {error ? <p id="cobro-error" role="alert" className="text-sm text-error">{error}</p> : null}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="cobro-concepto" className={ETIQUETA}>Concepto</label>
          <select id="cobro-concepto" value={concepto} onChange={(e) => setConcepto(e.target.value as ConceptoCobro)} className={CAMPO}>
            <option value="Seña">Seña</option>
            <option value="Pago total">Pago total</option>
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="cobro-medio" className={ETIQUETA}>Medio</label>
          <select id="cobro-medio" value={medio} onChange={(e) => setMedio(e.target.value as MedioCobro)} className={CAMPO}>
            {(Object.keys(MEDIO_ETIQUETA) as MedioCobro[]).map((m) => (
              <option key={m} value={m}>{MEDIO_ETIQUETA[m]}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="cobro-turno" className={ETIQUETA}>Turno</label>
        <select id="cobro-turno" value={turnoId} onChange={(e) => setTurnoId(e.target.value)} className={CAMPO}>
          <option value="">Sin turno asociado</option>
          {activos.map((t) => (
            <option key={t.id} value={t.id}>{t.hora} · {t.cliente} · {t.cancha}</option>
          ))}
        </select>
      </div>

      <p className="text-sm text-texto-2">Se registra a mano. Todavía no hay cobro en línea: el local confirma el pago.</p>

      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancelar} className="inline-flex min-h-12 items-center justify-center rounded-full border border-control-borde px-6 text-base font-semibold text-texto transition-colors duration-300 hover:bg-marca-suave">
          Volver
        </button>
        <button type="submit" className="inline-flex min-h-12 items-center justify-center rounded-full bg-marca px-6 text-base font-semibold text-sobre-marca transition-[transform,background-color] duration-300 hover:bg-marca/90 active:scale-[0.98]">
          Registrar cobro
        </button>
      </div>
    </form>
  );
}
