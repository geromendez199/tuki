import { WORDMARK_LETRAS, WORDMARK_ORIGEN, WORDMARK_VIEWBOX } from './wordmark';

// Wordmark TUKI con los trazos originales, una letra por grupo (para la entrada letra a letra) y sombra dura
// de 0,055 del alto de la palabra, dibujada como copia desplazada en noche (no depende de drop-shadow con em).
const SOMBRA = Math.round(356 * 0.055 * 10) / 10;

export function Wordmark({ className, sombra = 'var(--lp-noche)' }: { className?: string; sombra?: string }) {
  return (
    <svg viewBox={WORDMARK_VIEWBOX} className={className} aria-hidden="true" focusable="false">
      <g transform={`translate(${WORDMARK_ORIGEN[0]} ${WORDMARK_ORIGEN[1]})`}>
        {WORDMARK_LETRAS.map((l, i) => (
          <g key={i} data-letra={i}>
            <path d={l.relleno} fill={sombra} transform={`translate(${l.x + SOMBRA} ${l.y + SOMBRA})`} />
            <path d={l.relleno} fill="var(--lp-amarillo)" transform={`translate(${l.x} ${l.y})`} />
            <path d={l.trazo} fill="var(--lp-marino)" transform={`translate(${l.x} ${l.y})`} />
          </g>
        ))}
      </g>
    </svg>
  );
}
