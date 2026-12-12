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
          className={`min-h-12 shrink-0 rounded-full px-4 text-sm font-semibold transition-[background-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
            o.valor === valor ? 'bg-marca text-sobre-marca' : 'text-texto-2 hover:text-texto'
          }`}
        >
          {o.texto}
        </button>
      ))}
    </div>
  );
}
