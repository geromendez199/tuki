'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Icono } from '@/components/Icon';
import { CAMPO, ETIQUETA } from './datos';
import {
  AVISO_APROXIMADA,
  detalleDireccion,
  PROVINCIAS_AR,
  textoDireccion,
  type DireccionSugerida,
  type Provincia,
} from '@tuki/core/src/domain/direcciones';

/** Lo que el formulario necesita para crear el local: dirección, ciudad, provincia y, si vino de una sugerencia, coordenadas. */
export interface ValorDireccion {
  direccion: string;
  ciudad: string;
  provincia: Provincia | '';
  latitud: number | null;
  longitud: number | null;
  /** "sugerida": la eligió de la lista. "manual": la escribió ella o él. */
  origen: 'sugerida' | 'manual';
}

export const DIRECCION_VACIA: ValorDireccion = { direccion: '', ciudad: '', provincia: '', latitud: null, longitud: null, origen: 'manual' };

type Estado = 'reposo' | 'buscando' | 'resultados' | 'vacio' | 'error' | 'sin-conexion';

const DEMORA_MS = 350;
const MIN_CARACTERES = 3;

/**
 * Campo de dirección con sugerencias mientras se escribe (combobox con lista).
 * Las sugerencias vienen de /api/direcciones. Si el servicio no responde o la dirección no aparece,
 * se puede cargar a mano con ciudad y provincia.
 */
export function BuscadorDireccion({ valor, onChange }: { valor: ValorDireccion; onChange: (v: ValorDireccion) => void }) {
  const id = useId();
  const idLista = `${id}-lista`;
  const idEstado = `${id}-estado`;
  const [texto, setTexto] = useState(valor.direccion);
  const [sugerencias, setSugerencias] = useState<DireccionSugerida[]>([]);
  const [estado, setEstado] = useState<Estado>('reposo');
  const [abierta, setAbierta] = useState(false);
  const [activa, setActiva] = useState(-1);
  const [manual, setManual] = useState(false);
  const [reintento, setReintento] = useState(0);
  const control = useRef<AbortController | null>(null);
  const eligio = valor.origen === 'sugerida' && valor.ciudad !== '';

  // Busca con demora y cancela la consulta anterior: una sola consulta viva por vez.
  useEffect(() => {
    control.current?.abort();
    const consulta = texto.trim();
    if (eligio || manual || consulta.length < MIN_CARACTERES) return;
    const ac = new AbortController();
    control.current = ac;
    const espera = setTimeout(async () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setEstado('sin-conexion');
        return;
      }
      setEstado('buscando');
      try {
        const r = await fetch(`/api/direcciones?q=${encodeURIComponent(consulta)}`, { signal: ac.signal });
        if (!r.ok) throw new Error(String(r.status));
        const datos = (await r.json()) as { sugerencias?: DireccionSugerida[] };
        const lista = Array.isArray(datos.sugerencias) ? datos.sugerencias : [];
        setSugerencias(lista);
        setActiva(-1);
        setEstado(lista.length > 0 ? 'resultados' : 'vacio');
      } catch (e) {
        if ((e as { name?: string }).name === 'AbortError') return;
        setEstado(typeof navigator !== 'undefined' && navigator.onLine === false ? 'sin-conexion' : 'error');
      }
    }, DEMORA_MS);
    return () => {
      clearTimeout(espera);
      ac.abort();
    };
  }, [texto, eligio, manual, reintento]);

  function escribir(t: string) {
    setTexto(t);
    setAbierta(true);
    if (t.trim().length < MIN_CARACTERES) {
      setEstado('reposo');
      setSugerencias([]);
    }
    // Escribir invalida la sugerencia elegida: la ciudad y las coordenadas ya no corresponden.
    onChange(manual ? { ...valor, direccion: t } : { ...DIRECCION_VACIA, direccion: t });
  }

  function elegir(d: DireccionSugerida) {
    const t = textoDireccion(d);
    setTexto(t);
    setAbierta(false);
    setActiva(-1);
    onChange({ direccion: t, ciudad: d.ciudad, provincia: d.provincia, latitud: d.latitud, longitud: d.longitud, origen: 'sugerida' });
  }

  function alTeclado(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (sugerencias.length === 0) return;
      e.preventDefault();
      setAbierta(true);
      const n = sugerencias.length;
      setActiva((a) => (e.key === 'ArrowDown' ? (a + 1) % n : (a - 1 + n) % n));
    } else if (e.key === 'Enter' && abierta && activa >= 0 && sugerencias[activa]) {
      e.preventDefault();
      elegir(sugerencias[activa]);
    } else if (e.key === 'Escape' && abierta) {
      e.preventDefault();
      setAbierta(false);
    }
  }

  function pasarAManual() {
    setManual(true);
    setAbierta(false);
    setEstado('reposo');
    onChange({ direccion: texto, ciudad: '', provincia: '', latitud: null, longitud: null, origen: 'manual' });
  }

  function volverALista() {
    setManual(false);
    setEstado('reposo');
    onChange({ ...DIRECCION_VACIA, direccion: texto });
    setReintento((n) => n + 1);
  }

  const listaVisible = abierta && !eligio && !manual && estado === 'resultados';
  const mensaje: Record<Estado, string> = {
    reposo: '',
    buscando: 'Buscando direcciones…',
    resultados: `${sugerencias.length} ${sugerencias.length === 1 ? 'dirección sugerida' : 'direcciones sugeridas'}. Usá las flechas para recorrerlas.`,
    vacio: 'No encontramos esa dirección. Revisá la calle y el número, o cargala a mano.',
    error: 'No pudimos buscar direcciones ahora.',
    'sin-conexion': 'Sin conexión. Podés cargar la dirección a mano.',
  };
  const hayMensaje = !eligio && !manual && estado !== 'reposo' && (estado !== 'resultados' || listaVisible);

  return (
    <div className="flex flex-col gap-2 sm:col-span-2">
      <label htmlFor={id} className={ETIQUETA}>Dirección del local</label>
      <div className="relative">
        <input
          id={id}
          name="direccion"
          type="text"
          role="combobox"
          required
          minLength={3}
          maxLength={160}
          autoComplete="off"
          autoCapitalize="words"
          enterKeyHint="search"
          aria-expanded={listaVisible}
          aria-controls={idLista}
          aria-autocomplete="list"
          aria-activedescendant={listaVisible && activa >= 0 ? `${id}-op-${activa}` : undefined}
          aria-describedby={idEstado}
          placeholder={manual ? 'Calle y número' : 'Calle y número, por ejemplo Bv. Lehmann 1200'}
          value={texto}
          onChange={(e) => escribir(e.target.value)}
          onFocus={() => setAbierta(true)}
          onBlur={() => setAbierta(false)}
          onKeyDown={alTeclado}
          className={`${CAMPO} ${estado === 'buscando' ? 'pr-10' : ''}`}
        />
        {estado === 'buscando' && !eligio && !manual ? (
          <span aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin rounded-full border-2 border-control-borde border-t-marca motion-reduce:animate-none" />
        ) : null}
        <ul
          id={idLista}
          role="listbox"
          aria-label="Direcciones sugeridas"
          hidden={!listaVisible}
          className="absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-y-auto rounded-xl border border-control-borde bg-superficie py-1"
        >
          {sugerencias.map((d, i) => (
            <li
              key={d.id}
              id={`${id}-op-${i}`}
              role="option"
              aria-selected={i === activa}
              // pointerdown con preventDefault evita que el input pierda el foco (y cierre la lista) antes de elegir.
              onPointerDown={(e) => {
                e.preventDefault();
                elegir(d);
              }}
              onPointerEnter={() => setActiva(i)}
              className={`flex min-h-12 cursor-pointer items-start gap-3 px-3 py-2 ${i === activa ? 'bg-marca-suave' : ''}`}
            >
              <Icono nombre="ubicacion" className="mt-0.5 size-4 shrink-0 text-marca" />
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-base font-medium text-texto">{textoDireccion(d)}</span>
                <span className="truncate text-sm text-texto-2">{detalleDireccion(d)}</span>
                {d.aproximada ? <span className="text-sm text-texto-2">{AVISO_APROXIMADA}</span> : null}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <p id={idEstado} aria-live="polite" className="text-sm text-texto-2">
        {eligio ? (
          <span className="inline-flex items-center gap-2 font-medium text-ok">
            <Icono nombre="ok" className="size-4 shrink-0" />
            <span>{valor.ciudad}, {valor.provincia}</span>
          </span>
        ) : hayMensaje ? (
          mensaje[estado]
        ) : manual ? (
          'Completá la ciudad y la provincia.'
        ) : (
          'Escribí la calle, el número y la ciudad. Te vamos sugiriendo direcciones.'
        )}
      </p>

      {(estado === 'error' || estado === 'sin-conexion') && !manual && !eligio ? (
        <button
          type="button"
          onClick={() => setReintento((n) => n + 1)}
          className="inline-flex min-h-12 w-fit items-center rounded-full border border-control-borde px-4 text-base font-semibold text-texto transition-colors hover:bg-marca-suave"
        >
          Reintentar
        </button>
      ) : null}

      {manual ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label htmlFor={`${id}-ciudad`} className={ETIQUETA}>Ciudad</label>
            <input
              id={`${id}-ciudad`}
              name="ciudad"
              required
              minLength={2}
              maxLength={80}
              autoComplete="address-level2"
              value={valor.ciudad}
              onChange={(e) => onChange({ ...valor, ciudad: e.target.value, origen: 'manual' })}
              className={CAMPO}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor={`${id}-provincia`} className={ETIQUETA}>Provincia</label>
            <select
              id={`${id}-provincia`}
              name="provincia"
              required
              autoComplete="address-level1"
              value={valor.provincia}
              onChange={(e) => onChange({ ...valor, provincia: e.target.value as Provincia | '', origen: 'manual' })}
              className={CAMPO}
            >
              <option value="" disabled>Elegir provincia</option>
              {PROVINCIAS_AR.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
        </div>
      ) : null}

      {eligio ? null : (
        <button
          type="button"
          onClick={manual ? volverALista : pasarAManual}
          className="inline-flex min-h-12 w-fit items-center text-base font-semibold text-marca underline underline-offset-4"
        >
          {manual ? 'Buscar con sugerencias' : 'Mi dirección no aparece: cargarla a mano'}
        </button>
      )}
    </div>
  );
}
