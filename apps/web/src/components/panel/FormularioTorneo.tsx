'use client';

import { useState, type FormEvent } from 'react';
import { BOTON_PRIMARIO, BOTON_SECUNDARIO, CAMPO, ETIQUETA } from './datos';
import { usePanel } from './PanelProvider';
import { guardarTorneo, instanteDelLocal, NIVELES_TORNEO, type DatosTorneo, type NivelTorneo, type TorneoPanel } from '@/lib/api/panel';
import { sumarDias } from '@/lib/api/panel/base';
import { fechaDeInstante, horaLocal } from '@/lib/publico';
import { ErrorPanel, type FichaLocal } from '@/types/panel';

type Props = {
  ficha: FichaLocal;
  hoy: string;
  torneo: TorneoPanel | null;
  deportes: Array<{ id: string; nombre: string }>;
  onGuardado: () => void;
  onCancelar: () => void;
};

type Errores = Partial<Record<'nombre' | 'deporte' | 'inicio' | 'fin' | 'cierre' | 'cupos' | 'precio' | 'bases' | 'general', string>>;

function inicial(ficha: FichaLocal, hoy: string, t: TorneoPanel | null, deportes: Props['deportes']): DatosTorneo {
  if (t) {
    const z = ficha.zonaHoraria;
    return {
      id: t.id,
      categoriaId: t.categoriaId,
      nombre: t.nombre,
      nivel: t.nivel,
      inicioFecha: fechaDeInstante(new Date(t.inicio), z),
      inicioHora: horaLocal(new Date(t.inicio), z),
      finFecha: fechaDeInstante(new Date(t.fin), z),
      finHora: horaLocal(new Date(t.fin), z),
      cierreFecha: fechaDeInstante(new Date(t.cierreInscripcion), z),
      cierreHora: horaLocal(new Date(t.cierreInscripcion), z),
      cupos: t.cupos,
      precio: t.precioCentavos === null ? '' : String(Math.round(t.precioCentavos / 100)),
      bases: t.bases,
    };
  }
  const dia = sumarDias(hoy, 14);
  return {
    id: null,
    categoriaId: deportes[0]?.id ?? '',
    nombre: '',
    nivel: 'libre',
    inicioFecha: dia,
    inicioHora: '10:00',
    finFecha: dia,
    finHora: '20:00',
    cierreFecha: sumarDias(hoy, 10),
    cierreHora: '20:00',
    cupos: 8,
    precio: '',
    bases: '',
  };
}

/** Crear o editar un torneo del local. Las fechas son del local; el servidor valida todo otra vez. */
export function FormularioTorneo({ ficha, hoy, torneo, deportes, onGuardado, onCancelar }: Props) {
  const { avisar } = usePanel();
  const [d, setD] = useState<DatosTorneo>(() => inicial(ficha, hoy, torneo, deportes));
  const [errores, setErrores] = useState<Errores>({});
  const [enviando, setEnviando] = useState(false);
  const cambiar = <K extends keyof DatosTorneo>(k: K, v: DatosTorneo[K]) => setD((a) => ({ ...a, [k]: v }));
  const zona = ficha.zonaHoraria;

  const validar = (): Errores => {
    const e: Errores = {};
    const nombre = d.nombre.trim();
    if (nombre.length < 3 || nombre.length > 80) e.nombre = 'El nombre tiene entre 3 y 80 caracteres.';
    if (!d.categoriaId) e.deporte = 'Elegí el deporte.';
    const inicio = instanteDelLocal(d.inicioFecha, d.inicioHora, zona);
    const fin = instanteDelLocal(d.finFecha, d.finHora, zona);
    const cierre = instanteDelLocal(d.cierreFecha, d.cierreHora, zona);
    if (!inicio) e.inicio = 'Completá la fecha y la hora de inicio.';
    else if (!torneo && inicio.getTime() <= Date.now()) e.inicio = 'El torneo tiene que empezar en el futuro.';
    if (!fin) e.fin = 'Completá la fecha y la hora de fin.';
    else if (inicio && fin.getTime() <= inicio.getTime()) e.fin = 'El fin tiene que ser posterior al inicio.';
    if (!cierre) e.cierre = 'Completá cuándo cierran las inscripciones.';
    else if (inicio && cierre.getTime() > inicio.getTime()) e.cierre = 'Las inscripciones tienen que cerrar antes del inicio.';
    if (!Number.isInteger(d.cupos) || d.cupos < 2 || d.cupos > 128) e.cupos = 'Los cupos van de 2 a 128 equipos.';
    if (d.precio.trim() !== '' && !/^\d{1,9}$/.test(d.precio.trim())) e.precio = 'Escribí un número entero, sin puntos ni signos.';
    if (d.bases.length > 4000) e.bases = 'Las bases pueden tener hasta 4.000 caracteres.';
    return e;
  };

  const enviar = async (ev: FormEvent) => {
    ev.preventDefault();
    if (enviando) return;
    const nuevos = validar();
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) return;
    setEnviando(true);
    try {
      await guardarTorneo(ficha, { ...d, nombre: d.nombre.trim(), precio: d.precio.trim() });
      avisar(torneo ? 'Torneo guardado.' : 'Torneo creado como borrador. Publicalo cuando esté listo.');
      onGuardado();
    } catch (err) {
      const mensaje = err instanceof ErrorPanel ? err.message : 'No pudimos guardar el torneo. Probá de nuevo.';
      if (err instanceof ErrorPanel && err.codigo === 'validacion') setErrores({ general: mensaje });
      else avisar(mensaje, 'error');
    } finally {
      setEnviando(false);
    }
  };

  const error = (id: string, texto?: string) => (texto ? <p id={`${id}-error`} role="alert" className="text-sm text-error">{texto}</p> : null);
  const inv = (id: string, texto?: string) => ({ 'aria-invalid': texto ? true : undefined, 'aria-describedby': texto ? `${id}-error` : undefined });

  return (
    <form onSubmit={enviar} noValidate aria-busy={enviando} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <label htmlFor="torneo-nombre" className={ETIQUETA}>Nombre del torneo</label>
        <input id="torneo-nombre" value={d.nombre} onChange={(e) => cambiar('nombre', e.target.value)} maxLength={80} autoComplete="off" className={CAMPO} {...inv('torneo-nombre', errores.nombre)} />
        {error('torneo-nombre', errores.nombre)}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="torneo-deporte" className={ETIQUETA}>Deporte</label>
          <select id="torneo-deporte" value={d.categoriaId} onChange={(e) => cambiar('categoriaId', e.target.value)} className={CAMPO} {...inv('torneo-deporte', errores.deporte)}>
            {deportes.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
          </select>
          {error('torneo-deporte', errores.deporte)}
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="torneo-nivel" className={ETIQUETA}>Nivel</label>
          <select id="torneo-nivel" value={d.nivel} onChange={(e) => cambiar('nivel', e.target.value as NivelTorneo)} className={CAMPO}>
            {NIVELES_TORNEO.map((n) => <option key={n.valor} value={n.valor}>{n.texto}</option>)}
          </select>
        </div>
      </div>

      {([
        ['inicio', 'Empieza', 'inicioFecha', 'inicioHora', errores.inicio],
        ['fin', 'Termina', 'finFecha', 'finHora', errores.fin],
        ['cierre', 'Cierre de inscripciones', 'cierreFecha', 'cierreHora', errores.cierre],
      ] as const).map(([id, titulo, kf, kh, err]) => (
        <fieldset key={id} className="flex flex-col gap-2">
          <legend className={ETIQUETA}>{titulo}</legend>
          <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-[minmax(0,1fr)_9rem]">
            <input type="date" aria-label={`${titulo}: fecha`} value={d[kf]} onChange={(e) => cambiar(kf, e.target.value)} className={CAMPO} {...inv(`torneo-${id}`, err)} />
            <input type="time" aria-label={`${titulo}: hora`} value={d[kh]} onChange={(e) => cambiar(kh, e.target.value)} className={CAMPO} {...inv(`torneo-${id}`, err)} />
          </div>
          {error(`torneo-${id}`, err)}
        </fieldset>
      ))}
      <p className="-mt-2 text-sm text-texto-2">Horario de {ficha.nombre} ({zona.replace('_', ' ')}).</p>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="torneo-cupos" className={ETIQUETA}>Cupos (equipos)</label>
          <input id="torneo-cupos" type="number" inputMode="numeric" min={2} max={128} value={Number.isNaN(d.cupos) ? '' : d.cupos} onChange={(e) => cambiar('cupos', e.target.value === '' ? Number.NaN : Number(e.target.value))} className={CAMPO} {...inv('torneo-cupos', errores.cupos)} />
          {error('torneo-cupos', errores.cupos)}
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="torneo-precio" className={ETIQUETA}>Inscripción por equipo ({ficha.moneda})</label>
          <input id="torneo-precio" inputMode="numeric" value={d.precio} onChange={(e) => cambiar('precio', e.target.value)} autoComplete="off" aria-describedby={errores.precio ? 'torneo-precio-error' : 'torneo-precio-ayuda'} aria-invalid={errores.precio ? true : undefined} className={CAMPO} />
          {errores.precio ? error('torneo-precio', errores.precio) : <p id="torneo-precio-ayuda" className="text-sm text-texto-2">Vacío o 0 = sin costo. Se cobra en el local: no hay pago en línea.</p>}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="torneo-bases" className={ETIQUETA}>Bases (opcional)</label>
        <textarea id="torneo-bases" value={d.bases} onChange={(e) => cambiar('bases', e.target.value)} rows={6} maxLength={4000} className={`${CAMPO} py-3`} {...inv('torneo-bases', errores.bases)} />
        {error('torneo-bases', errores.bases)}
        <p className="text-sm text-texto-2">Formato, premios, reglas y horarios. Lo ven quienes entran al torneo. {d.bases.length}/4000</p>
      </div>

      {errores.general ? <p role="alert" className="text-sm text-error">{errores.general}</p> : null}

      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancelar} className={BOTON_SECUNDARIO}>Volver</button>
        <button type="submit" disabled={enviando} className={BOTON_PRIMARIO}>{enviando ? 'Guardando…' : torneo ? 'Guardar cambios' : 'Crear torneo'}</button>
      </div>
    </form>
  );
}
