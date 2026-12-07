'use client';

import { useState, type FormEvent } from 'react';
import { BOTON_PRIMARIO, BOTON_SECUNDARIO, DIAS, ETIQUETA, horaDeMinutos } from './datos';
import { useConsulta } from './useConsulta';
import { guardarTarifa, listarTarifas } from '@/lib/api/panel';
import { importe } from '@/lib/publico';
import { ErrorPanel, type FichaLocal, type Tarifa } from '@/types/panel';
import { EsqueletoFilas } from '@/components/ui/Esqueleto';
import { EstadoError } from '@/components/ui/EstadoError';
import { EstadoVacio } from '@/components/ui/EstadoVacio';

const SECCION = 'flex flex-col gap-4 rounded-2xl border border-linea bg-superficie p-5';
const TITULO = 'text-lg font-semibold tracking-tight text-texto';
const CAMPO = 'h-12 w-full min-w-0 rounded-xl border border-control-borde bg-superficie px-3 text-base text-texto';
const BOTON_ICONO = 'inline-flex min-h-12 items-center rounded-full px-4 text-base font-semibold text-marca transition-colors duration-300 hover:bg-marca-suave disabled:opacity-60';

// Lunes primero. En la base: 0 domingo ... 6 sábado.
const ORDEN_DIAS = [1, 2, 3, 4, 5, 6, 0];

type Props = {
  ficha: FichaLocal;
  canchas: { id: string; nombre: string; activo: boolean }[];
  puedeEditar: boolean;
  onOk: (texto: string) => void;
  onError: (e: unknown) => void;
};

type Form = {
  id: string | null;
  canchaId: string;
  etiqueta: string;
  dias: number[];
  desde: string;
  hasta: string;
  precio: string;
  prioridad: string;
  vigenteDesde: string;
  vigenteHasta: string;
  activa: boolean;
};

const VACIO: Form = {
  id: null,
  canchaId: '',
  etiqueta: '',
  dias: [],
  desde: '18:00',
  hasta: '23:00',
  precio: '',
  prioridad: '10',
  vigenteDesde: '',
  vigenteHasta: '',
  activa: true,
};

const aMinutos = (hora: string): number => {
  const [h, m] = hora.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};

// "00:00" como fin de franja es medianoche del día siguiente (1440).
const finAMinutos = (hora: string): number => (aMinutos(hora) === 0 ? 1440 : aMinutos(hora));

/** Acepta "10000", "10000,5" o "10000.50". Sin separador de miles para no confundir 10.000 con 10,000. */
function aCentavos(texto: string): number | null {
  const t = texto.trim();
  if (!/^\d+([.,]\d{1,2})?$/.test(t)) return null;
  return Math.round(Number(t.replace(',', '.')) * 100);
}

const deTarifa = (t: Tarifa): Form => ({
  id: t.id,
  canchaId: t.canchaId ?? '',
  etiqueta: t.etiqueta,
  dias: t.dias ?? [],
  desde: horaDeMinutos(t.desdeMin),
  hasta: horaDeMinutos(t.hastaMin),
  precio: String(t.precioCentavos / 100).replace('.', ','),
  prioridad: String(t.prioridad),
  vigenteDesde: t.vigenteDesde ?? '',
  vigenteHasta: t.vigenteHasta ?? '',
  activa: t.activa,
});

function resumenDias(dias: number[] | null): string {
  if (!dias || dias.length === 0 || dias.length === 7) return 'Todos los días';
  return ORDEN_DIAS.filter((d) => dias.includes(d)).map((d) => DIAS[d]!.slice(0, 3)).join(', ');
}

/** Tarifas por franja: precio distinto para una hora, un día o una cancha. Sin tarifa aplica el precio base. */
export function TarifasLocal({ ficha, canchas, puedeEditar, onOk, onError }: Props) {
  const [version, setVersion] = useState(0);
  const [editando, setEditando] = useState<Form | null>(null);
  const consulta = useConsulta(() => listarTarifas(ficha), JSON.stringify([ficha.id, version]));
  const canchasActivas = canchas.filter((c) => c.activo);

  if (consulta.cargando) {
    return (
      <section aria-labelledby="tarifas-local" aria-busy="true" className={SECCION}>
        <h2 id="tarifas-local" className={TITULO}>Tarifas por franja</h2>
        <EsqueletoFilas filas={3} />
      </section>
    );
  }
  if (consulta.error || !consulta.datos) {
    return <EstadoError mensaje={consulta.error ?? 'No pudimos cargar las tarifas.'} onReintentar={() => setVersion((v) => v + 1)} />;
  }

  const tarifas = consulta.datos;
  const recargar = () => setVersion((v) => v + 1);

  const alternar = async (t: Tarifa) => {
    try {
      await guardarTarifa(ficha, {
        id: t.id,
        canchaId: t.canchaId,
        etiqueta: t.etiqueta,
        dias: t.dias,
        desdeMin: t.desdeMin,
        hastaMin: t.hastaMin,
        precioCentavos: t.precioCentavos,
        prioridad: t.prioridad,
        vigenteDesde: t.vigenteDesde,
        vigenteHasta: t.vigenteHasta,
        activa: !t.activa,
      });
      recargar();
      onOk(t.activa ? 'Tarifa desactivada. Vuelve a aplicar el precio base' : 'Tarifa activada');
    } catch (e) {
      onError(e);
    }
  };

  return (
    <section aria-labelledby="tarifas-local" className={SECCION}>
      <div className="flex flex-col gap-2">
        <h2 id="tarifas-local" className={TITULO}>Tarifas por franja</h2>
        <p className="text-sm text-texto-2">
          Cada turno cuesta el precio base de la cancha, salvo que una franja tenga tarifa. Si dos tarifas coinciden, gana la de mayor prioridad.
          Las tarifas no se borran: se desactivan.
        </p>
      </div>

      {tarifas.length === 0 ? (
        <EstadoVacio icono="agenda" titulo="Todavía no hay tarifas por franja." texto="Todos los turnos cobran el precio base de cada cancha." />
      ) : (
        <ul className="divide-y divide-linea overflow-hidden rounded-xl border border-linea">
          {tarifas.map((t) => (
            <li key={t.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 flex-col gap-1">
                <p className="text-base font-semibold text-texto">
                  {t.etiqueta}
                  {t.activa ? null : <span className="ml-2 text-sm font-medium text-texto-2">(inactiva)</span>}
                </p>
                <p className="text-sm text-texto-2">
                  {t.cancha} · {resumenDias(t.dias)} · <span className="tabular-nums">{horaDeMinutos(t.desdeMin)}–{horaDeMinutos(t.hastaMin)}</span> · prioridad {t.prioridad}
                </p>
                <p className="text-base text-texto tabular-nums">{importe(t.precioCentavos, ficha.moneda)} por turno</p>
              </div>
              {puedeEditar ? (
                <div className="flex shrink-0 gap-1">
                  <button type="button" onClick={() => setEditando(deTarifa(t))} className={BOTON_ICONO} aria-label={`Editar tarifa ${t.etiqueta}`}>Editar</button>
                  <button type="button" onClick={() => alternar(t)} className={BOTON_ICONO} aria-label={`${t.activa ? 'Desactivar' : 'Activar'} tarifa ${t.etiqueta}`}>
                    {t.activa ? 'Desactivar' : 'Activar'}
                  </button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {puedeEditar ? (
        editando ? (
          <FormTarifa
            key={editando.id ?? 'nueva'}
            ficha={ficha}
            inicial={editando}
            canchas={canchasActivas}
            onGuardado={(texto) => {
              setEditando(null);
              recargar();
              onOk(texto);
            }}
            onCancelar={() => setEditando(null)}
            onError={onError}
          />
        ) : (
          <button type="button" onClick={() => setEditando({ ...VACIO, canchaId: '' })} className={`${BOTON_PRIMARIO} w-fit`}>Nueva tarifa</button>
        )
      ) : (
        <p className="text-sm text-texto-2">Solo el titular del local puede cambiar las tarifas.</p>
      )}
    </section>
  );
}

function FormTarifa({
  ficha,
  inicial,
  canchas,
  onGuardado,
  onCancelar,
  onError,
}: {
  ficha: FichaLocal;
  inicial: Form;
  canchas: { id: string; nombre: string }[];
  onGuardado: (texto: string) => void;
  onCancelar: () => void;
  onError: (e: unknown) => void;
}) {
  const [f, setF] = useState<Form>(inicial);
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((prev) => ({ ...prev, [k]: v }));

  const alternarDia = (d: number) =>
    set('dias', f.dias.includes(d) ? f.dias.filter((x) => x !== d) : [...f.dias, d]);

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (enviando) return;
    const precio = aCentavos(f.precio);
    const prioridad = Number(f.prioridad);
    const desdeMin = aMinutos(f.desde);
    const hastaMin = finAMinutos(f.hasta);
    if (f.etiqueta.trim().length < 2) return setAviso('Ponele un nombre a la tarifa, por ejemplo "Nocturna con luz".');
    if (precio === null) return setAviso('Escribí el precio sin puntos: por ejemplo 10000 o 10000,50.');
    if (!Number.isInteger(prioridad) || prioridad < 0 || prioridad > 100) return setAviso('La prioridad es un número entero entre 0 y 100.');
    if (hastaMin <= desdeMin) return setAviso('La franja tiene que terminar después de empezar. Con 00:00 se termina a medianoche.');
    if (f.vigenteDesde && f.vigenteHasta && f.vigenteHasta < f.vigenteDesde) return setAviso('La vigencia termina antes de empezar.');
    setAviso(null);
    setEnviando(true);
    try {
      await guardarTarifa(ficha, {
        id: f.id,
        canchaId: f.canchaId || null,
        etiqueta: f.etiqueta,
        dias: f.dias.length === 0 || f.dias.length === 7 ? null : [...f.dias].sort((a, b) => a - b),
        desdeMin,
        hastaMin,
        precioCentavos: precio,
        prioridad,
        vigenteDesde: f.vigenteDesde || null,
        vigenteHasta: f.vigenteHasta || null,
        activa: f.activa,
      });
      onGuardado(f.id ? 'Tarifa actualizada' : 'Tarifa creada');
    } catch (err) {
      if (err instanceof ErrorPanel && err.codigo === 'validacion') setAviso(err.message);
      else onError(err);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={guardar} noValidate aria-busy={enviando} className="flex flex-col gap-5 rounded-2xl bg-superficie-hundida p-4">
      <h3 className="text-base font-semibold text-texto">{f.id ? 'Editar tarifa' : 'Nueva tarifa'}</h3>

      {aviso ? <p role="alert" className="text-sm text-error">{aviso}</p> : null}

      <div className="flex flex-col gap-2">
        <label htmlFor="tarifa-etiqueta" className={ETIQUETA}>Nombre</label>
        <input id="tarifa-etiqueta" value={f.etiqueta} onChange={(e) => set('etiqueta', e.target.value)} placeholder="Nocturna con luz" maxLength={60} className={CAMPO} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="tarifa-cancha" className={ETIQUETA}>Cancha</label>
          <select id="tarifa-cancha" value={f.canchaId} onChange={(e) => set('canchaId', e.target.value)} className={CAMPO}>
            <option value="">Todas las canchas</option>
            {canchas.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="tarifa-precio" className={ETIQUETA}>Precio por turno ({ficha.moneda})</label>
          <input id="tarifa-precio" value={f.precio} onChange={(e) => set('precio', e.target.value)} inputMode="decimal" placeholder="10000" className={`${CAMPO} tabular-nums`} />
        </div>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className={ETIQUETA}>Días</legend>
        <p className="text-sm text-texto-2">Si no marcás ninguno, la tarifa vale todos los días.</p>
        <div className="flex flex-wrap gap-2">
          {ORDEN_DIAS.map((d) => (
            <label key={d} className={`inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full border px-4 text-base transition-colors duration-300 ${f.dias.includes(d) ? 'border-marca bg-marca-suave text-texto' : 'border-control-borde text-texto'}`}>
              <input type="checkbox" checked={f.dias.includes(d)} onChange={() => alternarDia(d)} className="size-5 accent-marca" />
              {DIAS[d]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <label htmlFor="tarifa-desde" className={ETIQUETA}>Desde</label>
          <input id="tarifa-desde" type="time" value={f.desde} onChange={(e) => set('desde', e.target.value)} className={`${CAMPO} tabular-nums`} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="tarifa-hasta" className={ETIQUETA}>Hasta</label>
          <input id="tarifa-hasta" type="time" value={f.hasta} onChange={(e) => set('hasta', e.target.value)} aria-describedby="tarifa-hasta-ayuda" className={`${CAMPO} tabular-nums`} />
          <p id="tarifa-hasta-ayuda" className="text-sm text-texto-2">00:00 significa medianoche.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-2">
          <label htmlFor="tarifa-prioridad" className={ETIQUETA}>Prioridad</label>
          <input id="tarifa-prioridad" type="number" min={0} max={100} value={f.prioridad} onChange={(e) => set('prioridad', e.target.value)} aria-describedby="tarifa-prioridad-ayuda" className={`${CAMPO} tabular-nums`} />
          <p id="tarifa-prioridad-ayuda" className="text-sm text-texto-2">Más alto gana si dos tarifas coinciden.</p>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="tarifa-vigente-desde" className={ETIQUETA}>Vigente desde (opcional)</label>
          <input id="tarifa-vigente-desde" type="date" value={f.vigenteDesde} onChange={(e) => set('vigenteDesde', e.target.value)} className={CAMPO} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="tarifa-vigente-hasta" className={ETIQUETA}>Vigente hasta (opcional)</label>
          <input id="tarifa-vigente-hasta" type="date" value={f.vigenteHasta} onChange={(e) => set('vigenteHasta', e.target.value)} className={CAMPO} />
        </div>
      </div>

      <label className="flex min-h-12 items-center gap-3 text-base text-texto">
        <input type="checkbox" checked={f.activa} onChange={(e) => set('activa', e.target.checked)} className="size-5 accent-marca" />
        Tarifa activa
      </label>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancelar} className={BOTON_SECUNDARIO}>Cancelar</button>
        <button type="submit" disabled={enviando} className={BOTON_PRIMARIO}>{enviando ? 'Guardando…' : 'Guardar tarifa'}</button>
      </div>
    </form>
  );
}
