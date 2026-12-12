'use client';

import { useState, type FormEvent } from 'react';
import { BOTON_PRIMARIO, ETIQUETA } from './datos';
import { useConsulta } from './useConsulta';
import { guardarCuentaCobro, guardarSenaPorcentaje, obtenerCuentaCobro } from '@/lib/api/panel';
import { ErrorPanel, type ProveedorCobro } from '@/types/panel';
import { EsqueletoFilas } from '@/components/ui/Esqueleto';
import { EstadoError } from '@/components/ui/EstadoError';

const SECCION = 'flex flex-col gap-4 rounded-sm border border-linea bg-superficie p-5';
const TITULO = 'text-base font-semibold tracking-tight text-texto';
const CAMPO = 'h-12 w-full min-w-0 rounded-sm border border-control-borde bg-superficie px-3 text-base text-texto';

const PROVEEDORES: { valor: ProveedorCobro; texto: string; ayuda: string }[] = [
  { valor: 'transferencia', texto: 'Transferencia', ayuda: 'Escribí el CBU o el alias.' },
  { valor: 'mercado_pago', texto: 'Mercado Pago', ayuda: 'Escribí el alias o el usuario de la cuenta.' },
  { valor: 'efectivo', texto: 'Efectivo en el local', ayuda: 'No hace falta un dato de cobro. Podés dejarlo vacío.' },
];

type Props = {
  venueId: string;
  senaInicial: number;
  /** Solo el titular (o administración) puede guardar. El equipo ve los datos en modo lectura. */
  puedeEditar: boolean;
  onOk: (texto: string) => void;
  onError: (e: unknown) => void;
};

/** Datos de cobro (alias, CBU, medio) y porcentaje de seña. Se guardan en el servidor con sus RPC. */
export function CobrosLocal(props: Props) {
  const [version, setVersion] = useState(0);
  const consulta = useConsulta(() => obtenerCuentaCobro(props.venueId), JSON.stringify([props.venueId, version]));

  if (consulta.cargando) {
    return (
      <section aria-labelledby="cobros-local" aria-busy="true" className={SECCION}>
        <h2 id="cobros-local" className={TITULO}>Cobros y señas</h2>
        <EsqueletoFilas filas={3} />
      </section>
    );
  }
  if (consulta.error || !consulta.datos) {
    return <EstadoError mensaje={consulta.error ?? 'No pudimos cargar los datos de cobro.'} onReintentar={() => setVersion((v) => v + 1)} />;
  }
  return (
    <div className="flex flex-col gap-6">
      <FormCuenta
        key={`cuenta-${version}`}
        venueId={props.venueId}
        inicial={consulta.datos}
        puedeEditar={props.puedeEditar}
        onGuardado={(t) => {
          setVersion((v) => v + 1);
          props.onOk(t);
        }}
        onError={props.onError}
      />
      <FormSena venueId={props.venueId} inicial={props.senaInicial} puedeEditar={props.puedeEditar} onOk={props.onOk} onError={props.onError} />
    </div>
  );
}

function FormCuenta({
  venueId,
  inicial,
  puedeEditar,
  onGuardado,
  onError,
}: {
  venueId: string;
  inicial: { proveedor: ProveedorCobro | null; referencia: string };
  puedeEditar: boolean;
  onGuardado: (t: string) => void;
  onError: (e: unknown) => void;
}) {
  const [proveedor, setProveedor] = useState<ProveedorCobro | ''>(inicial.proveedor ?? '');
  const [referencia, setReferencia] = useState(inicial.referencia);
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const ayuda = PROVEEDORES.find((p) => p.valor === proveedor)?.ayuda ?? 'Elegí cómo te pagan los jugadores.';

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (enviando) return;
    if (!proveedor) return setAviso('Elegí un medio de cobro.');
    if (proveedor !== 'efectivo' && referencia.trim().length < 4) return setAviso('Escribí el alias o el CBU para que el jugador pueda pagarte.');
    setAviso(null);
    setEnviando(true);
    try {
      await guardarCuentaCobro(venueId, proveedor, referencia);
      onGuardado('Datos de cobro guardados');
    } catch (err) {
      if (err instanceof ErrorPanel && err.codigo === 'validacion') setAviso(err.message);
      else onError(err);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section aria-labelledby="cuenta-cobro" className={SECCION}>
      <h2 id="cuenta-cobro" className={TITULO}>Datos de cobro</h2>
      <form onSubmit={guardar} noValidate aria-busy={enviando} className="flex flex-col gap-5">
        {aviso ? <p role="alert" className="text-sm text-error">{aviso}</p> : null}
        <div className="flex flex-col gap-2">
          <label htmlFor="cobro-proveedor" className={ETIQUETA}>Medio de cobro</label>
          <select id="cobro-proveedor" value={proveedor} onChange={(e) => setProveedor(e.target.value as ProveedorCobro | '')} disabled={!puedeEditar} className={CAMPO}>
            <option value="">Elegí un medio</option>
            {PROVEEDORES.map((p) => <option key={p.valor} value={p.valor}>{p.texto}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="cobro-referencia" className={ETIQUETA}>Alias, CBU o cuenta</label>
          <input
            id="cobro-referencia"
            value={referencia}
            onChange={(e) => setReferencia(e.target.value)}
            maxLength={120}
            disabled={!puedeEditar}
            aria-describedby="cobro-ayuda"
            autoComplete="off"
            className={CAMPO}
          />
          <p id="cobro-ayuda" className="text-sm text-texto-2">{ayuda}</p>
        </div>
        {puedeEditar ? (
          <button type="submit" disabled={enviando} className={`${BOTON_PRIMARIO} w-fit`}>{enviando ? 'Guardando…' : 'Guardar datos de cobro'}</button>
        ) : (
          <p className="text-sm text-texto-2">Solo el titular del local puede cambiar los datos de cobro.</p>
        )}
      </form>
    </section>
  );
}

function FormSena({
  venueId,
  inicial,
  puedeEditar,
  onOk,
  onError,
}: {
  venueId: string;
  inicial: number;
  puedeEditar: boolean;
  onOk: (t: string) => void;
  onError: (e: unknown) => void;
}) {
  const [valor, setValor] = useState(String(inicial));
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (enviando) return;
    const n = Number(valor);
    if (!/^\d{1,3}$/.test(valor.trim()) || n > 100) return setAviso('La seña es un número entre 0 y 100.');
    setAviso(null);
    setEnviando(true);
    try {
      await guardarSenaPorcentaje(venueId, n);
      onOk(n === 0 ? 'Sin seña: los turnos se confirman al reservar' : `Seña guardada: ${n}% del total`);
    } catch (err) {
      if (err instanceof ErrorPanel && err.codigo === 'validacion') setAviso(err.message);
      else onError(err);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section aria-labelledby="sena-local" className={SECCION}>
      <h2 id="sena-local" className={TITULO}>Seña</h2>
      <form onSubmit={guardar} noValidate aria-busy={enviando} className="flex flex-col gap-5">
        {aviso ? <p role="alert" className="text-sm text-error">{aviso}</p> : null}
        <div className="flex flex-col gap-2">
          <label htmlFor="sena-porcentaje" className={ETIQUETA}>Porcentaje del total que se paga al reservar</label>
          <div className="flex items-center gap-3">
            <input
              id="sena-porcentaje"
              type="text"
              inputMode="numeric"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              disabled={!puedeEditar}
              aria-describedby="sena-ayuda"
              className={`${CAMPO} w-28 tabular-nums`}
            />
            <span className="text-base text-texto">%</span>
          </div>
          <p id="sena-ayuda" className="text-sm text-texto-2">0 significa que no pedís seña. Si la pedís, el turno queda esperando el cobro.</p>
        </div>
        {puedeEditar ? (
          <button type="submit" disabled={enviando} className={`${BOTON_PRIMARIO} w-fit`}>{enviando ? 'Guardando…' : 'Guardar seña'}</button>
        ) : (
          <p className="text-sm text-texto-2">Solo el titular del local puede cambiar la seña.</p>
        )}
      </form>
    </section>
  );
}
