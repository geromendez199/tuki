'use client';

import { useState, type FormEvent } from 'react';
import { BOTON_PRIMARIO, BOTON_SECUNDARIO, ETIQUETA } from './datos';
import { useConsulta } from './useConsulta';
import { cambiarPublicacionLocal, guardarHorarios, obtenerEstadoLocal, obtenerHorarios } from '@/lib/api/panel';
import { ErrorPanel, type TramoHorario } from '@/types/panel';
import { EsqueletoFilas } from '@/components/ui/Esqueleto';
import { EstadoError } from '@/components/ui/EstadoError';

const SECCION = 'flex flex-col gap-4 rounded-sm border border-linea bg-superficie p-5';
const TITULO = 'text-base font-semibold tracking-tight text-texto';
const CASILLA = 'flex min-h-12 items-center gap-3 text-base text-texto';
const CAMPO_HORA = 'h-12 w-full min-w-0 rounded-sm border border-control-borde bg-superficie px-3 text-base text-texto tabular-nums';
const MAX_TRAMOS = 3;

// Lunes primero. dia_semana en la base: 0 domingo a 6 sábado.
const DIAS: { dia: number; nombre: string }[] = [
  { dia: 1, nombre: 'Lunes' },
  { dia: 2, nombre: 'Martes' },
  { dia: 3, nombre: 'Miércoles' },
  { dia: 4, nombre: 'Jueves' },
  { dia: 5, nombre: 'Viernes' },
  { dia: 6, nombre: 'Sábado' },
  { dia: 0, nombre: 'Domingo' },
];

type Tramo = { abre: string; cierra: string };
type DiaEdit = { abierto: boolean; tramos: Tramo[] };
type Edicion = Record<number, DiaEdit>;

const VACIO: DiaEdit = { abierto: false, tramos: [] };

const aMinutos = (hora: string): number => {
  const [h, m] = hora.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};

// "00:00" como cierre significa medianoche del mismo día (1440), que el input de hora no puede expresar.
const cierreAMinutos = (hora: string): number => (aMinutos(hora) === 0 ? 1440 : aMinutos(hora));

const aHora = (min: number): string => {
  const m = min >= 1440 ? 0 : min;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

function desdeTramos(lista: TramoHorario[]): Edicion {
  const ed: Edicion = {};
  for (const { dia } of DIAS) ed[dia] = { abierto: false, tramos: [] };
  for (const t of lista) {
    const d = ed[t.diaSemana];
    if (!d) continue;
    d.abierto = true;
    d.tramos.push({ abre: aHora(t.abreMin), cierra: aHora(t.cierraMin) });
  }
  return ed;
}

/** Valida en el navegador para dar un mensaje claro antes de enviar. El servidor vuelve a validar todo. */
function aTramos(ed: Edicion): TramoHorario[] {
  const salida: TramoHorario[] = [];
  for (const { dia, nombre } of DIAS) {
    const d = ed[dia] ?? VACIO;
    if (!d.abierto) continue;
    if (d.tramos.length === 0) throw new ErrorPanel(`${nombre}: agregá al menos un tramo o marcalo como cerrado.`, 'validacion');
    if (d.tramos.some((t) => !t.abre || !t.cierra)) throw new ErrorPanel(`${nombre}: completá las horas de apertura y cierre.`, 'validacion');
    const filas = d.tramos.map((t) => ({ abreMin: aMinutos(t.abre), cierraMin: cierreAMinutos(t.cierra) }));
    if (filas.some((f) => f.cierraMin <= f.abreMin)) throw new ErrorPanel(`${nombre}: cada tramo tiene que cerrar después de abrir.`, 'validacion');
    const orden = [...filas].sort((a, b) => a.abreMin - b.abreMin);
    for (let i = 1; i < orden.length; i += 1) {
      if (orden[i]!.abreMin < orden[i - 1]!.cierraMin) throw new ErrorPanel(`${nombre}: hay tramos que se pisan. Corregí las horas.`, 'validacion');
    }
    for (const f of filas) salida.push({ diaSemana: dia, abreMin: f.abreMin, cierraMin: f.cierraMin });
  }
  return salida;
}

/** Horarios de atención: un día abierto tiene uno a tres tramos. Un día sin tramos figura cerrado. */
export function HorariosLocal({ venueId, onOk }: { venueId: string; onOk: (t: string) => void }) {
  const [version, setVersion] = useState(0);
  const consulta = useConsulta(() => obtenerHorarios(venueId), JSON.stringify([venueId, version]));

  if (consulta.cargando) {
    return (
      <section aria-labelledby="horarios-local" aria-busy="true" className={SECCION}>
        <h2 id="horarios-local" className={TITULO}>Horarios de atención</h2>
        <EsqueletoFilas filas={3} />
      </section>
    );
  }
  if (consulta.error || !consulta.datos) {
    return (
      <EstadoError
        mensaje={consulta.error ?? 'No pudimos cargar los horarios.'}
        onReintentar={() => setVersion((v) => v + 1)}
      />
    );
  }
  return (
    <FormHorarios
      key={`horarios-${version}`}
      venueId={venueId}
      inicial={consulta.datos}
      onOk={(t) => {
        setVersion((v) => v + 1);
        onOk(t);
      }}
    />
  );
}

function FormHorarios({ venueId, inicial, onOk }: { venueId: string; inicial: TramoHorario[]; onOk: (t: string) => void }) {
  const [ed, setEd] = useState<Edicion>(() => desdeTramos(inicial));
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  const cambiarDia = (dia: number, cambio: Partial<DiaEdit>) =>
    setEd((prev) => ({ ...prev, [dia]: { ...(prev[dia] ?? VACIO), ...cambio } }));

  const cambiarTramo = (dia: number, i: number, campo: keyof Tramo, valor: string) =>
    setEd((prev) => {
      const d = prev[dia] ?? VACIO;
      return { ...prev, [dia]: { ...d, tramos: d.tramos.map((t, j) => (j === i ? { ...t, [campo]: valor } : t)) } };
    });

  const quitarTramo = (dia: number, i: number) =>
    setEd((prev) => {
      const d = prev[dia] ?? VACIO;
      return { ...prev, [dia]: { ...d, tramos: d.tramos.filter((_, j) => j !== i) } };
    });

  const agregarTramo = (dia: number) =>
    setEd((prev) => {
      const d = prev[dia] ?? VACIO;
      return { ...prev, [dia]: { ...d, tramos: [...d.tramos, { abre: '18:00', cierra: '23:00' }] } };
    });

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAviso(null);
    let tramos: TramoHorario[];
    try {
      tramos = aTramos(ed);
    } catch (err) {
      setAviso(err instanceof ErrorPanel ? err.message : 'Revisá los horarios.');
      return;
    }
    setEnviando(true);
    try {
      await guardarHorarios(venueId, tramos);
      onOk(tramos.length > 0 ? 'Horarios guardados.' : 'Horarios guardados. El local figura cerrado todos los días.');
    } catch (err) {
      setAviso(err instanceof ErrorPanel ? err.message : 'No pudimos guardar los horarios. Probá de nuevo.');
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={guardar} aria-labelledby="horarios-local" aria-busy={enviando} className={SECCION}>
      <h2 id="horarios-local" className={TITULO}>Horarios de atención</h2>
      <p className="text-sm text-texto-2">
        Marcá los días que abrís y cargá los tramos. Si cerrás a medianoche, poné 00:00 como hora de cierre.
      </p>

      {aviso ? <p role="alert" className="text-sm text-error">{aviso}</p> : null}

      <div className="flex flex-col">
        {DIAS.map(({ dia, nombre }) => {
          const d = ed[dia] ?? VACIO;
          const id = `dia-${dia}`;
          return (
            <fieldset key={dia} className="flex flex-col gap-3 border-t border-linea py-4 first:border-t-0 first:pt-0">
              <legend className="text-base font-semibold text-texto">{nombre}</legend>
              <label className={CASILLA}>
                <input
                  type="checkbox"
                  name={`${id}-abierto`}
                  checked={d.abierto}
                  onChange={(e) =>
                    cambiarDia(dia, {
                      abierto: e.target.checked,
                      tramos: e.target.checked && d.tramos.length === 0 ? [{ abre: '18:00', cierra: '23:00' }] : d.tramos,
                    })
                  }
                  className="size-5 accent-marca"
                />
                Abierto
              </label>

              {d.abierto ? (
                <ul className="flex flex-col gap-3">
                  {d.tramos.map((t, i) => (
                    <li key={i} className="flex flex-col gap-2 sm:flex-row sm:items-end">
                      <div className="flex flex-1 flex-col gap-2">
                        <label htmlFor={`${id}-${i}-abre`} className={ETIQUETA}>
                          Abre<span className="sr-only"> {nombre}, tramo {i + 1}</span>
                        </label>
                        <input
                          id={`${id}-${i}-abre`}
                          type="time"
                          value={t.abre}
                          onChange={(e) => cambiarTramo(dia, i, 'abre', e.target.value)}
                          className={CAMPO_HORA}
                        />
                      </div>
                      <div className="flex flex-1 flex-col gap-2">
                        <label htmlFor={`${id}-${i}-cierra`} className={ETIQUETA}>
                          Cierra<span className="sr-only"> {nombre}, tramo {i + 1}</span>
                        </label>
                        <input
                          id={`${id}-${i}-cierra`}
                          type="time"
                          value={t.cierra}
                          onChange={(e) => cambiarTramo(dia, i, 'cierra', e.target.value)}
                          className={CAMPO_HORA}
                        />
                      </div>
                      <button type="button" onClick={() => quitarTramo(dia, i)} className={`${BOTON_SECUNDARIO} sm:shrink-0`}>
                        Quitar<span className="sr-only"> tramo {i + 1} de {nombre}</span>
                      </button>
                    </li>
                  ))}
                  {d.tramos.length < MAX_TRAMOS ? (
                    <li>
                      <button type="button" onClick={() => agregarTramo(dia)} className={`${BOTON_SECUNDARIO} w-fit`}>
                        Agregar tramo<span className="sr-only"> para {nombre}</span>
                      </button>
                    </li>
                  ) : null}
                </ul>
              ) : (
                <p className="text-sm text-texto-2">Cerrado</p>
              )}
            </fieldset>
          );
        })}
      </div>

      <div className="flex justify-end">
        <button type="submit" disabled={enviando} className={BOTON_PRIMARIO}>{enviando ? 'Guardando…' : 'Guardar horarios'}</button>
      </div>
    </form>
  );
}

/** Interruptor para publicar u ocultar el local. Publicar exige cancha activa y horarios; el servidor también lo valida. */
export function PublicacionLocal({ venueId, canchasActivas, onOk }: { venueId: string; canchasActivas: number; onOk: (t: string) => void }) {
  const [version, setVersion] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const consulta = useConsulta(
    async () => {
      const [estado, horarios] = await Promise.all([obtenerEstadoLocal(venueId), obtenerHorarios(venueId)]);
      return { estado, tramos: horarios.length };
    },
    JSON.stringify([venueId, version, canchasActivas]),
  );

  if (consulta.cargando) {
    return (
      <section aria-labelledby="publicacion-local" aria-busy="true" className={SECCION}>
        <h2 id="publicacion-local" className={TITULO}>Publicación</h2>
        <EsqueletoFilas filas={2} />
      </section>
    );
  }
  if (consulta.error || !consulta.datos) {
    return <EstadoError mensaje={consulta.error ?? 'No pudimos cargar la publicación.'} onReintentar={() => setVersion((v) => v + 1)} />;
  }

  const { estado, tramos } = consulta.datos;
  const editable = estado === 'pendiente' || estado === 'activo';
  const publicado = estado === 'activo';
  const listo = canchasActivas > 0 && tramos > 0;

  async function cambiar() {
    setAviso(null);
    setEnviando(true);
    try {
      await cambiarPublicacionLocal(venueId, !publicado);
      onOk(publicado ? 'Local oculto. Ya no aparece en Tuki.' : 'Local publicado. Ya se pueden reservar turnos.');
      setVersion((v) => v + 1);
    } catch (err) {
      setAviso(err instanceof ErrorPanel ? err.message : 'No pudimos cambiar la publicación. Probá de nuevo.');
      setEnviando(false);
    }
  }

  const texto = publicado
    ? 'Publicado: los turnos se pueden reservar desde Tuki.'
    : estado === 'pendiente'
      ? 'Oculto: Tuki no muestra el local todavía.'
      : `Estado: ${estado}. Escribinos si necesitás cambiarlo.`;

  return (
    <section aria-labelledby="publicacion-local" aria-busy={enviando} className={SECCION}>
      <h2 id="publicacion-local" className={TITULO}>Publicación</h2>
      <p className="text-base text-texto">{texto}</p>

      <ul className="flex flex-col gap-2 text-base text-texto-2">
        <li>Canchas activas: {canchasActivas}{canchasActivas === 0 ? ' · falta cargar una' : ''}</li>
        <li>Horarios: {tramos > 0 ? `${tramos} tramos cargados` : 'falta cargarlos'}</li>
      </ul>

      {editable && !publicado && !listo ? (
        <p className="text-sm text-texto-2">Para publicar hacen falta al menos una cancha activa y los horarios.</p>
      ) : null}

      {aviso ? <p role="alert" className="text-sm text-error">{aviso}</p> : null}

      {editable ? (
        <button
          type="button"
          role="switch"
          aria-checked={publicado}
          onClick={cambiar}
          disabled={enviando || (!publicado && !listo)}
          className="flex min-h-12 items-center justify-between gap-4 rounded-sm border border-control-borde px-4 text-base text-texto transition-colors duration-150 hover:bg-marca-suave disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span>Publicado en Tuki</span>
          <span aria-hidden="true" className={`relative inline-flex h-7 w-12 shrink-0 rounded-full transition-colors duration-150 ${publicado ? 'bg-marca' : 'bg-superficie-hundida'}`}>
            <span className={`absolute top-0.5 size-6 rounded-full bg-fondo transition-transform duration-150 ${publicado ? 'translate-x-5' : 'translate-x-0.5'}`} />
          </span>
        </button>
      ) : null}
    </section>
  );
}
