import { useId, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { Icono } from '@/components/Icon';

// Campos del kit: etiqueta visible, ayuda y error unidos con aria-describedby; borde de control ≥ 3:1.
// El error dice qué pasó y qué hacer (lo escribe quien usa el campo).

type Marco = { etiqueta: string; ayuda?: ReactNode; error?: string | null };

function Pie({ idAyuda, idError, ayuda, error }: { idAyuda: string; idError: string; ayuda?: ReactNode; error?: string | null }) {
  return (
    <>
      {ayuda ? <p id={idAyuda} className="ct-ayuda">{ayuda}</p> : null}
      {error ? (
        <p id={idError} className="ct-error-campo">
          <Icono nombre="alerta" className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      ) : null}
    </>
  );
}

const describir = (ayuda: unknown, error: unknown, a: string, e: string) => [ayuda ? a : '', error ? e : ''].filter(Boolean).join(' ') || undefined;

export function Campo({ etiqueta, ayuda, error, id, className, ...resto }: Marco & ComponentPropsWithoutRef<'input'>) {
  const propio = useId();
  const idCampo = id ?? propio;
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={idCampo} className="ct-etiqueta">{etiqueta}</label>
      <input
        {...resto}
        id={idCampo}
        aria-invalid={error ? true : undefined}
        aria-describedby={describir(ayuda, error, `${idCampo}-ayuda`, `${idCampo}-error`)}
        className={`ct-campo ${className ?? ''}`}
      />
      <Pie idAyuda={`${idCampo}-ayuda`} idError={`${idCampo}-error`} ayuda={ayuda} error={error} />
    </div>
  );
}

export function Selector({ etiqueta, ayuda, error, id, className, children, ...resto }: Marco & ComponentPropsWithoutRef<'select'>) {
  const propio = useId();
  const idCampo = id ?? propio;
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={idCampo} className="ct-etiqueta">{etiqueta}</label>
      <select
        {...resto}
        id={idCampo}
        aria-invalid={error ? true : undefined}
        aria-describedby={describir(ayuda, error, `${idCampo}-ayuda`, `${idCampo}-error`)}
        className={`ct-select ${className ?? ''}`}
      >
        {children}
      </select>
      <Pie idAyuda={`${idCampo}-ayuda`} idError={`${idCampo}-error`} ayuda={ayuda} error={error} />
    </div>
  );
}

/** Chip de filtro que se prende y apaga (botón con aria-pressed). Prendido: relleno y tilde. */
export function Chip({ activo, children, className, ...resto }: { activo: boolean; children: ReactNode } & Omit<ComponentPropsWithoutRef<'button'>, 'children'>) {
  return (
    <button type="button" {...resto} aria-pressed={activo} className={`ct-chip ${className ?? ''}`}>
      <Icono nombre="ok" className="ct-chip__tilde size-4" />
      {children}
    </button>
  );
}

/** Opciones excluyentes como grupo de radios con aspecto segmentado. */
export function Segmentado({
  nombre,
  leyenda,
  opciones,
  valor,
  alCambiar,
}: {
  nombre: string;
  leyenda: string;
  opciones: Array<{ valor: string; texto: string }>;
  valor: string;
  alCambiar: (v: string) => void;
}) {
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
      <legend className="ct-etiqueta mb-2 p-0">{leyenda}</legend>
      <div className="ct-segmentado">
        {opciones.map((o) => (
          <label key={o.valor} className="ct-segmentado__opcion">
            <input type="radio" name={nombre} value={o.valor} checked={valor === o.valor} onChange={() => alCambiar(o.valor)} />
            <span className="ct-segmentado__texto">{o.texto}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
