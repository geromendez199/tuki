'use client';

import { useState, type FormEvent } from 'react';
import { BOTON_PRIMARIO, BOTON_SECUNDARIO, CAMPO, ETIQUETA } from './datos';
import { useConsulta } from './useConsulta';
import { guardarExtra, listarExtras } from '@/lib/api/panel';
import { importe } from '@/lib/publico';
import { ErrorPanel, type Extra, type FichaLocal } from '@/types/panel';

type Props = {
  ficha: FichaLocal;
  puedeEditar: boolean;
  onOk: (texto: string) => void;
  onError: (e: unknown) => void;
};

/** Importe en la moneda del local, con coma o punto decimal (hasta 2). Devuelve centavos o null si no es válido. */
function aCentavos(texto: string): number | null {
  const t = texto.trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  return Math.round(Number(t) * 100);
}

/** Catálogo de extras del local (alquiler de paletas, pelotas, bebidas). Cambiar el precio no altera los turnos ya cargados. */
export function ExtrasLocal({ ficha, puedeEditar, onOk, onError }: Props) {
  const [recarga, setRecarga] = useState(0);
  const lista = useConsulta(() => listarExtras(ficha), JSON.stringify([ficha.id, recarga]));
  const [editando, setEditando] = useState<Extra | 'nuevo' | null>(null);

  return (
    <section aria-labelledby="extras-titulo" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="extras-titulo" className="text-xl font-semibold tracking-tight text-texto">Extras</h2>
        {puedeEditar && editando === null ? (
          <button type="button" onClick={() => setEditando('nuevo')} className={BOTON_PRIMARIO}>Nuevo extra</button>
        ) : null}
      </div>
      <p className="text-base text-texto-2">Lo que se suma a un turno: alquiler de paletas, pelotas, bebidas. El precio queda congelado en cada turno al cargarlo.</p>

      {editando !== null ? (
        <FormExtra
          key={editando === 'nuevo' ? 'nuevo' : editando.id}
          ficha={ficha}
          extra={editando === 'nuevo' ? null : editando}
          onCancelar={() => setEditando(null)}
          onGuardado={(t) => {
            setEditando(null);
            setRecarga((n) => n + 1);
            onOk(t);
          }}
          onError={onError}
        />
      ) : null}

      {lista.cargando ? (
        <p className="text-sm text-texto-2" aria-live="polite">Cargando extras…</p>
      ) : lista.error ? (
        <p role="alert" className="text-sm text-error">{lista.error}</p>
      ) : (lista.datos ?? []).length === 0 ? (
        <p className="text-base text-texto-2">Todavía no hay extras activos. Cargá el primero para poder sumarlo a un turno.</p>
      ) : (
        <ul className="divide-y divide-linea overflow-hidden rounded-2xl border border-linea bg-superficie">
          {(lista.datos ?? []).map((e) => (
            <li key={e.id} className="flex min-h-14 items-center justify-between gap-4 px-4 py-3">
              <span className="min-w-0">
                <span className="block truncate text-base text-texto">{e.nombre}</span>
                <span className="block text-sm text-texto-2 tabular-nums">
                  {importe(e.precioCentavos, ficha.moneda)}
                  {e.activo ? null : <span className="font-medium text-texto"> · Inactivo, no se suma a turnos</span>}
                </span>
              </span>
              {puedeEditar ? (
                <button type="button" onClick={() => setEditando(e)} aria-label={`Editar ${e.nombre}`} className="inline-flex min-h-12 items-center rounded-sm px-4 text-sm font-semibold text-marca hover:bg-marca-suave">
                  Editar
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function FormExtra({ ficha, extra, onCancelar, onGuardado, onError }: {
  ficha: FichaLocal;
  extra: Extra | null;
  onCancelar: () => void;
  onGuardado: (texto: string) => void;
  onError: (e: unknown) => void;
}) {
  const [nombre, setNombre] = useState(extra?.nombre ?? '');
  const [precio, setPrecio] = useState(extra ? (extra.precioCentavos / 100).toString().replace('.', ',') : '');
  const [activo, setActivo] = useState(extra?.activo ?? true);
  const [errorPrecio, setErrorPrecio] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (enviando) return;
    const centavos = aCentavos(precio);
    if (centavos === null) return setErrorPrecio('Escribí un precio, por ejemplo 1500 o 1500,50.');
    setErrorPrecio(null);
    setEnviando(true);
    try {
      await guardarExtra(ficha, { id: extra?.id ?? null, nombre, precioCentavos: centavos, activo });
      onGuardado(extra ? 'Extra actualizado.' : 'Extra cargado.');
    } catch (err) {
      if (err instanceof ErrorPanel && err.codigo === 'validacion') setErrorPrecio(err.message);
      else onError(err);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={enviar} noValidate aria-busy={enviando} className="flex flex-col gap-4 rounded-2xl border border-linea bg-superficie p-4">
      <div className="flex flex-col gap-2">
        <label htmlFor="extra-nombre" className={ETIQUETA}>Nombre</label>
        <input id="extra-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={60} autoComplete="off" className={CAMPO} />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="extra-precio" className={ETIQUETA}>Precio</label>
        <input
          id="extra-precio"
          value={precio}
          onChange={(e) => setPrecio(e.target.value)}
          inputMode="decimal"
          aria-invalid={Boolean(errorPrecio)}
          aria-describedby={errorPrecio ? 'extra-precio-error' : undefined}
          className={CAMPO}
        />
        {errorPrecio ? <p id="extra-precio-error" role="alert" className="text-sm text-error">{errorPrecio}</p> : null}
      </div>
      <label className="flex min-h-11 items-center gap-3 text-base text-texto">
        <input type="checkbox" checked={activo} onChange={(e) => setActivo(e.target.checked)} className="size-5 accent-marca" />
        Disponible para sumar a turnos
      </label>
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancelar} className={BOTON_SECUNDARIO}>Cancelar</button>
        <button type="submit" disabled={enviando} className={BOTON_PRIMARIO}>{enviando ? 'Guardando…' : 'Guardar extra'}</button>
      </div>
    </form>
  );
}
