// Pelota del kit: círculo amarillo, borde marino, costura en S (8% del diámetro), brillo plano y sombra dura.
// Decorativa (aria-hidden). Dentro de la portada toma los --lp-*; en el resto de la app, los tokens de la paleta.

const A = 'var(--lp-amarillo, var(--tuki-paleta-amarillo))';
const M = 'var(--lp-marino, var(--tuki-paleta-marino))';
const P = 'var(--lp-papel, var(--tuki-paleta-papel))';
const N = 'var(--lp-noche, var(--tuki-sombra-dura))';

export function Pelota({ className, sombra = N }: { className?: string; /** Color de la sombra dura; "none" la quita. */ sombra?: string }) {
  return (
    <svg viewBox="-56 -56 118 118" className={className} aria-hidden="true" focusable="false">
      {sombra === 'none' ? null : <circle cx={6} cy={6} r={50} fill={sombra} />}
      <g data-pelota="">
        <circle r={50} fill={A} stroke={M} strokeWidth={2} />
        <path d="M-47 -17C-22 -11 -13 18 -17 47M47 17C22 11 13 -18 17 -47" fill="none" stroke={M} strokeWidth={8} strokeLinecap="round" />
        <path d="M-35.7 -13A38 38 0 0 1 -13 -35.7" fill="none" stroke={P} strokeOpacity={0.6} strokeWidth={6} strokeLinecap="round" />
      </g>
    </svg>
  );
}
