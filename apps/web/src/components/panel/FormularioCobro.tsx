'use client';

import { useState, type FormEvent } from 'react';
import { BOTON_PRIMARIO, BOTON_SECUNDARIO, CAMPO, ETIQUETA, MEDIOS, MEDIO_ETIQUETA } from './datos';
import { usePanel } from './PanelProvider';
import { ErrorPanel, type MedioCobro, type TipoMovimiento } from '@/types/panel';

const MONTO_MAXIMO = 10_000_000;

/** Registro manual de un movimiento de caja. El monto va en centavos y el servidor valida el saldo del turno. */
export function FormularioCobro({ onGuardado, onCancelar }: { onGuardado: () => void; onCancelar: () => void }) {
  const { turnos, registrarMovimiento, avisar } = usePanel();
  const cobrables = turnos.filter((t) => t.estado === 'confirmado' || t.estado === 'completado');
  const [tipo, setTipo] = useState<TipoMovimiento>(cobrables.length > 0 ? 'cobro_saldo' : 'venta_extra');
  const [turnoId, setTurnoId] = useState(cobrables[0]?.id ?? '');
  const [concepto, setConcepto] = useState('');
  const [monto, setMonto] = useState('');
  const [medio, setMedio] = useState<MedioCobro>('efectivo');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (enviando) return;
    const valor = Number(monto.replace(',', '.'));
    if (!monto.trim() || !Number.isFinite(valor) || valor <= 0) return setError('Escribí un monto mayor a cero.');
    if (valor > MONTO_MAXIMO) return setError('El monto supera el máximo permitido.');
    if (tipo === 'cobro_saldo' && !turnoId) return setError('Elegí el turno que se está cobrando.');
    if (tipo === 'venta_extra' && concepto.trim().length < 2) return setError('Escribí qué se vendió.');
    setError(null);
    setEnviando(true);
    try {
      await registrarMovimiento({
        tipo,
        medio,
        montoCentavos: Math.round(valor * 100),
        concepto: tipo === 'cobro_saldo' ? 'Saldo del turno' : concepto,
        turnoId: tipo === 'cobro_saldo' ? turnoId : undefined,
      });
      avisar('Cobro registrado');
      onGuardado();
    } catch (err) {
      setError(err instanceof ErrorPanel ? err.message : 'No pudimos registrar el cobro. Probá de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={enviar} noValidate aria-busy={enviando} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <label htmlFor="cobro-tipo" className={ETIQUETA}>Qué se cobra</label>
        <select id="cobro-tipo" value={tipo} onChange={(e) => setTipo(e.target.value as TipoMovimiento)} className={CAMPO}>
          <option value="cobro_saldo" disabled={cobrables.length === 0}>Saldo de un turno de hoy</option>
          <option value="venta_extra">Venta sin turno</option>
        </select>
      </div>

      {tipo === 'cobro_saldo' ? (
        <div className="flex flex-col gap-2">
          <label htmlFor="cobro-turno" className={ETIQUETA}>Turno</label>
          <select id="cobro-turno" value={turnoId} onChange={(e) => setTurnoId(e.target.value)} className={CAMPO}>
            {cobrables.map((t) => <option key={t.id} value={t.id}>{t.hora} · {t.cliente} · {t.cancha}</option>)}
          </select>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <label htmlFor="cobro-concepto" className={ETIQUETA}>Concepto</label>
          <input id="cobro-concepto" value={concepto} onChange={(e) => setConcepto(e.target.value)} maxLength={120} autoComplete="off" className={CAMPO} />
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="cobro-monto" className={ETIQUETA}>Monto</label>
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
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="cobro-medio" className={ETIQUETA}>Medio</label>
          <select id="cobro-medio" value={medio} onChange={(e) => setMedio(e.target.value as MedioCobro)} className={CAMPO}>
            {MEDIOS.map((m) => <option key={m} value={m}>{MEDIO_ETIQUETA[m]}</option>)}
          </select>
        </div>
      </div>
      {error ? <p id="cobro-error" role="alert" className="-mt-2 text-sm text-error">{error}</p> : null}

      <p className="text-sm text-texto-2">Se registra a mano: Tuki no cobra en línea. La seña se registra desde el detalle del turno.</p>

      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancelar} className={BOTON_SECUNDARIO}>Volver</button>
        <button type="submit" disabled={enviando} className={BOTON_PRIMARIO}>{enviando ? 'Registrando…' : 'Registrar cobro'}</button>
      </div>
    </form>
  );
}
