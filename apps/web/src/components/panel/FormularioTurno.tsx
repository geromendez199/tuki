'use client';

import { useState, type FormEvent } from 'react';
import { BOTON_PRIMARIO, BOTON_SECUNDARIO, CAMPO, ETIQUETA, fechaLarga } from './datos';
import { usePanel } from './PanelProvider';
import { useConsulta } from './useConsulta';
import { listarHorarios } from '@/lib/api/panel';
import { importe } from '@/lib/publico';
import { ErrorPanel, type FichaLocal } from '@/types/panel';

type Props = {
  ficha: FichaLocal;
  fecha: string;
  inicial?: { canchaId: string; iniciaEn: string };
  onGuardado: () => void;
  onCancelar: () => void;
};
type Errores = { cliente?: string; hora?: string };

/** Alta de un turno a nombre de un cliente. Horarios, precio, seña y solapamientos los decide el servidor. */
export function FormularioTurno({ ficha, fecha, inicial, onGuardado, onCancelar }: Props) {
  const { crearTurno, avisar, versionTurnos } = usePanel();
  const [cliente, setCliente] = useState('');
  const [telefono, setTelefono] = useState('');
  const [canchaId, setCanchaId] = useState(inicial?.canchaId ?? ficha.canchas[0]?.id ?? '');
  const [elegido, setElegido] = useState(inicial?.iniciaEn ?? '');
  const [confirmar, setConfirmar] = useState(true);
  const [errores, setErrores] = useState<Errores>({});
  const [enviando, setEnviando] = useState(false);

  const horarios = useConsulta(
    () => (canchaId ? listarHorarios(ficha, canchaId, fecha) : Promise.resolve([])),
    JSON.stringify([canchaId, fecha, versionTurnos]),
  );
  const libres = (horarios.datos ?? []).filter((h) => h.disponible);
  const iniciaEn = libres.some((h) => h.iniciaEn === elegido) ? elegido : (libres[0]?.iniciaEn ?? '');
  const horario = libres.find((h) => h.iniciaEn === iniciaEn);
  const pideSena = ficha.senaPorcentaje > 0;

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (enviando) return;
    const nuevos: Errores = {};
    if (cliente.trim().length < 2) nuevos.cliente = 'Escribí el nombre de quien reserva.';
    if (!iniciaEn) nuevos.hora = 'Elegí un horario libre.';
    setErrores(nuevos);
    if (nuevos.cliente || nuevos.hora) return;
    setEnviando(true);
    try {
      const t = await crearTurno({ canchaId, iniciaEn, cliente, telefono, confirmar });
      avisar(t.estado === 'pendiente' ? 'Turno cargado. Queda esperando la seña.' : 'Turno cargado y confirmado');
      onGuardado();
    } catch (err) {
      if (err instanceof ErrorPanel && err.codigo === 'conflicto') setErrores({ hora: err.message });
      else if (err instanceof ErrorPanel && err.codigo === 'validacion') setErrores({ cliente: err.message });
      else avisar(err instanceof ErrorPanel ? err.message : 'No pudimos cargar el turno. Probá de nuevo.', 'error');
    } finally {
      setEnviando(false);
    }
  };

  if (ficha.canchas.length === 0) {
    return <p className="text-base text-texto-2">Este local todavía no tiene canchas activas. Cargalas desde la ficha del local.</p>;
  }

  return (
    <form onSubmit={enviar} noValidate aria-busy={enviando} className="flex flex-col gap-5">
      <p className="text-base text-texto-2">{fechaLarga(fecha)}</p>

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

      <div className="flex flex-col gap-2">
        <label htmlFor="turno-telefono" className={ETIQUETA}>Teléfono (opcional)</label>
        <input id="turno-telefono" value={telefono} onChange={(e) => setTelefono(e.target.value)} type="tel" inputMode="tel" autoComplete="off" className={CAMPO} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="turno-cancha" className={ETIQUETA}>Cancha</label>
          <select id="turno-cancha" value={canchaId} onChange={(e) => setCanchaId(e.target.value)} className={CAMPO}>
            {ficha.canchas.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="turno-hora" className={ETIQUETA}>Horario</label>
          <select
            id="turno-hora"
            value={iniciaEn}
            onChange={(e) => setElegido(e.target.value)}
            disabled={horarios.cargando || libres.length === 0}
            aria-invalid={Boolean(errores.hora)}
            aria-describedby="turno-hora-ayuda"
            className={`${CAMPO} disabled:opacity-60`}
          >
            {horarios.cargando ? <option value="">Buscando horarios…</option> : null}
            {!horarios.cargando && libres.length === 0 ? <option value="">Sin horarios libres</option> : null}
            {libres.map((h) => <option key={h.iniciaEn} value={h.iniciaEn}>{h.hora}</option>)}
          </select>
        </div>
      </div>
      <p id="turno-hora-ayuda" role={errores.hora || horarios.error ? 'alert' : undefined} className={`-mt-3 text-sm ${errores.hora || horarios.error ? 'text-error' : 'text-texto-2'}`}>
        {errores.hora ?? horarios.error ?? (horario ? `Precio del turno: ${importe(horario.precioCentavos, ficha.moneda)}` : 'Elegí otra cancha u otro día.')}
      </p>

      {pideSena ? (
        <label className="flex min-h-11 items-start gap-3 text-base text-texto">
          <input type="checkbox" checked={confirmar} onChange={(e) => setConfirmar(e.target.checked)} className="mt-1 size-5 shrink-0 accent-marca" />
          <span>
            Confirmar sin esperar la seña
            <span className="block text-sm text-texto-2">
              Este local pide {ficha.senaPorcentaje}% de seña. Si lo desmarcás, el turno se libera solo a los 15 minutos si no registrás la seña.
            </span>
          </span>
        </label>
      ) : null}

      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancelar} className={BOTON_SECUNDARIO}>Volver</button>
        <button type="submit" disabled={enviando || horarios.cargando} className={BOTON_PRIMARIO}>
          {enviando ? 'Cargando…' : 'Cargar turno'}
        </button>
      </div>
    </form>
  );
}
