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
