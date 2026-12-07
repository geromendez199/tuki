'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { BOTON_PRIMARIO, BOTON_SECUNDARIO, CAMPO, ETIQUETA, MEDIOS, MEDIO_ETIQUETA } from './datos';
import { usePanel } from './PanelProvider';
import { listarTurnos } from '@/lib/api/panel';
import { ErrorPanel, type MedioCobro, type Turno, type TipoMovimiento } from '@/types/panel';

const MONTO_MAXIMO = 10_000_000;

/** Registro manual de un movimiento de caja. El monto va en centavos y el servidor valida el saldo del turno. */
export function FormularioCobro({ onGuardado, onCancelar }: { onGuardado: () => void; onCancelar: () => void }) {
  const { ficha, hoy, registrarMovimiento, avisar } = usePanel();
  // Por defecto, los turnos de hoy. Se puede elegir otra fecha (turnos próximos o de días anteriores) y buscar por cliente o código.
  const [fecha, setFecha] = useState(hoy);
  const [carga, setCarga] = useState<{ fecha: string; turnos: Turno[]; error: string | null }>({ fecha, turnos: [], error: null });
  const cargandoTurnos = carga.fecha !== fecha;
  const errorTurnos = carga.error;
  const turnosDia = carga.turnos;
  const [busqueda, setBusqueda] = useState('');
  const cobrables = turnosDia
    .filter((t) => t.estado === 'confirmado' || t.estado === 'completado')
    .filter((t) => {
      const q = busqueda.trim().toLowerCase();
      return !q || t.cliente.toLowerCase().includes(q) || t.codigo.toLowerCase().includes(q);
    });
  const [tipo, setTipo] = useState<TipoMovimiento>('cobro_saldo');
  const [turnoId, setTurnoId] = useState('');
  const [concepto, setConcepto] = useState('');
  const [monto, setMonto] = useState('');
  const [medio, setMedio] = useState<MedioCobro>('efectivo');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!ficha) return;
    let vigente = true;
    listarTurnos(ficha, fecha)
      .then((lista) => {
        if (vigente) setCarga({ fecha, turnos: lista, error: null });
      })
      .catch((err) => {
        if (vigente) setCarga({ fecha, turnos: [], error: err instanceof ErrorPanel ? err.message : 'No pudimos cargar los turnos de esa fecha.' });
      });
    return () => {
      vigente = false;
    };
  }, [ficha, fecha]);

  const turnoSeleccionado = cobrables.some((t) => t.id === turnoId) ? turnoId : (cobrables[0]?.id ?? '');

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (enviando) return;
    const valor = Number(monto.replace(',', '.'));
    if (!monto.trim() || !Number.isFinite(valor) || valor <= 0) return setError('Escribí un monto mayor a cero.');
    if (valor > MONTO_MAXIMO) return setError('El monto supera el máximo permitido.');
    if (tipo === 'cobro_saldo' && !turnoSeleccionado) return setError('Elegí el turno que se está cobrando.');
    if (tipo === 'venta_extra' && concepto.trim().length < 2) return setError('Escribí qué se vendió.');
    setError(null);
    setEnviando(true);
    try {
      await registrarMovimiento({
        tipo,
        medio,
        montoCentavos: Math.round(valor * 100),
        concepto: tipo === 'cobro_saldo' ? 'Saldo del turno' : concepto,
        turnoId: tipo === 'cobro_saldo' ? turnoSeleccionado : undefined,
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
          <option value="cobro_saldo">Saldo de un turno</option>
          <option value="venta_extra">Venta sin turno</option>
        </select>
      </div>

      {tipo === 'cobro_saldo' ? (
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label htmlFor="cobro-fecha" className={ETIQUETA}>Fecha del turno</label>
            <input id="cobro-fecha" type="date" value={fecha} onChange={(e) => e.target.value && setFecha(e.target.value)} className={CAMPO} />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="cobro-buscar" className={ETIQUETA}>Buscar por cliente o código (opcional)</label>
            <input id="cobro-buscar" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} autoComplete="off" className={CAMPO} />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="cobro-turno" className={ETIQUETA}>Turno</label>
            {cargandoTurnos ? (
              <p role="status" className="text-sm text-texto-2">Cargando turnos…</p>
            ) : errorTurnos ? (
              <p role="alert" className="text-sm text-error">{errorTurnos}</p>
            ) : cobrables.length === 0 ? (
              <p className="text-sm text-texto-2">No hay turnos confirmados para cobrar en esa fecha{busqueda.trim() ? ' con esa búsqueda' : ''}.</p>
            ) : (
              <select id="cobro-turno" value={turnoSeleccionado} onChange={(e) => setTurnoId(e.target.value)} className={CAMPO}>
                {cobrables.map((t) => <option key={t.id} value={t.id}>{t.hora} · {t.cliente} · {t.cancha} · {t.codigo}</option>)}
              </select>
            )}
          </div>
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
