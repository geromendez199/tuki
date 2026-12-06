'use client';

// Segmented control estilo Apple: un grupo de opciones excluyentes con aspecto de píldora.
export function Segmentado<T extends string>({
  etiqueta,
  opciones,
  valor,
  onCambio,
}: {
  etiqueta: string;
  opciones: { valor: T; texto: string }[];
  valor: T;
  onCambio: (v: T) => void;
}) {
  return (
    <div role="group" aria-label={etiqueta} className="inline-flex max-w-full overflow-x-auto rounded-full bg-superficie-hundida p-1">
      {opciones.map((o) => (
        <button
          key={o.valor}
          type="button"
          aria-pressed={o.valor === valor}
          onClick={() => onCambio(o.valor)}
          className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold transition-[background-color,color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            o.valor === valor ? 'bg-superficie text-texto shadow-[0_2px_8px_rgb(0,0,0,0.06)]' : 'text-texto-2 hover:text-texto'
          }`}
        >
          {o.texto}
        </button>
      ))}
    </div>
  );
}

// Interruptor tipo iOS: role="switch" con estado anunciado.
export function Interruptor({
  etiqueta,
  descripcion,
  activo,
  ocupado = false,
  onCambio,
}: {
  etiqueta: string;
  descripcion?: string;
  activo: boolean;
  ocupado?: boolean;
  onCambio: (v: boolean) => void;
}) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-4 px-4 py-3">
      <div className="min-w-0">
        <p id={`${etiqueta}-lbl`} className="text-base font-medium text-texto">{etiqueta}</p>
        {descripcion ? <p className="text-sm text-texto-2">{descripcion}</p> : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={activo}
        aria-labelledby={`${etiqueta}-lbl`}
        disabled={ocupado}
        aria-busy={ocupado}
        onClick={() => onCambio(!activo)}
        className="inline-flex min-h-11 w-16 shrink-0 items-center justify-center rounded-full transition-opacity duration-300 disabled:opacity-60"
      >
        <span
          aria-hidden="true"
          className={`relative inline-flex h-7 w-12 items-center rounded-full p-0.5 transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            activo ? 'bg-marca' : 'bg-control-borde'
          }`}
        >
          <span
            className={`block size-6 rounded-full bg-superficie shadow-[0_1px_3px_rgb(0,0,0,0.12)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              activo ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </span>
      </button>
    </div>
  );
}
