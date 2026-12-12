// Piezas dibujadas a mano para la portada: pelota, paleta de pádel y sello giratorio.
// Trazo uniforme, relleno plano, sin degradados ni blur. Colores por variables --lp-* del contenedor.

const M = 'var(--lp-marino)';
const A = 'var(--lp-amarillo)';
const P = 'var(--lp-papel)';
const N = 'var(--lp-noche)';

/** Pelota: círculo amarillo, borde marino, costura en S (8% del diámetro), brillo plano y sombra dura. */
export function Pelota({ className, sombra = N }: { className?: string; sombra?: string }) {
  return (
    <svg viewBox="-56 -56 118 118" className={className} aria-hidden="true" focusable="false">
      <circle cx={6} cy={6} r={50} fill={sombra} />
      <g data-pelota="">
        <circle r={50} fill={A} stroke={M} strokeWidth={2} />
        <path d="M-47 -17C-22 -11 -13 18 -17 47M47 17C22 11 13 -18 17 -47" fill="none" stroke={M} strokeWidth={8} strokeLinecap="round" />
        <path d="M-35.7 -13A38 38 0 0 1 -13 -35.7" fill="none" stroke={P} strokeOpacity={0.6} strokeWidth={6} strokeLinecap="round" />
      </g>
    </svg>
  );
}

// Perforaciones en patrón hexagonal de 7 filas dentro de la cara (elipse aproximada de la gota).
const AGUJEROS: Array<[number, number]> = (() => {
  const out: Array<[number, number]> = [];
  for (let f = 0; f < 7; f++) {
    const y = 38 + f * 10.5;
    const desfase = f % 2 ? 5.25 : 0;
    for (let x = 18 + desfase; x <= 102; x += 10.5) {
      const dx = (x - 60) / 36, dy = (y - 70) / 47;
      if (dx * dx + dy * dy < 1) out.push([Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
    }
  }
  return out;
})();

const GOTA = 'M60 10C95 10 110 35 110 70C110 105 85 130 60 135C35 130 10 105 10 70C10 35 25 10 60 10Z';

/** Paleta de pádel: gota 1,25:1, marco doble amarillo y marino, perforaciones hexagonales, garganta en V, grip de 6 franjas. */
export function Paleta({ className, sombra = N }: { className?: string; sombra?: string }) {
  return (
    <svg viewBox="0 0 128 292" className={className} aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="lp-grip"><rect x={52} y={170} width={16} height={96} rx={2} /></clipPath>
      </defs>
      <g transform="translate(7 7)" fill={sombra}>
        <path d={GOTA} />
        <path d="M42 124L54 172H66L78 124Z" />
        <rect x={52} y={170} width={16} height={96} rx={2} />
        <rect x={49} y={264} width={22} height={16} rx={7} />
      </g>
      <path d="M42 124L54 172H66L78 124Z" fill={M} />
      <path d="M52 131L60 161L68 131Z" fill={P} />
      <path d={GOTA} fill={M} />
      <path d={GOTA} fill={A} transform="translate(60 72.5) scale(0.9) translate(-60 -72.5)" />
      <path d={GOTA} fill={P} stroke={M} strokeWidth={3} transform="translate(60 72.5) scale(0.8) translate(-60 -72.5)" />
      {AGUJEROS.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={1.7} fill={M} />)}
      <rect x={52} y={170} width={16} height={96} rx={2} fill={M} />
      <g clipPath="url(#lp-grip)" fill={A}>
        {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M44 ${178 + i * 16}L76 ${166 + i * 16}V${172 + i * 16}L44 ${184 + i * 16}Z`} />)}
      </g>
      <rect x={49} y={264} width={22} height={16} rx={7} fill={M} />
    </svg>
  );
}

const TEXTO_SELLO = 'TURNOS • FÚTBOL 5 • PÁDEL • TENIS • ';
const R_SELLO = 53;

/** Sello redondo: texto circular con textLength igual a la circunferencia y la pelota al centro. Gira 18 s por vuelta (CSS). */
export function Sello({ className }: { className?: string }) {
  const largo = Math.round(2 * Math.PI * R_SELLO * 100) / 100;
  return (
    <svg viewBox="0 0 140 140" className={`lp-sello ${className ?? ''}`} aria-hidden="true" focusable="false">
      <circle cx={74} cy={74} r={68} fill={M} />
      <g className="lp-sello__giro">
        <circle cx={70} cy={70} r={68} fill={A} stroke={M} strokeWidth={2} />
        <path id="lp-sello-curva" d={`M70 ${70 - R_SELLO}a${R_SELLO} ${R_SELLO} 0 1 1 0 ${2 * R_SELLO}a${R_SELLO} ${R_SELLO} 0 1 1 0 ${-2 * R_SELLO}`} fill="none" />
        <text fill={M} fontSize={11} fontWeight={800} letterSpacing="0.12em">
          <textPath href="#lp-sello-curva" textLength={largo} lengthAdjust="spacing">{TEXTO_SELLO}</textPath>
        </text>
      </g>
      <g transform="translate(70 70) scale(0.52)">
        <circle r={50} fill={A} stroke={M} strokeWidth={4} />
        <path d="M-47 -17C-22 -11 -13 18 -17 47M47 17C22 11 13 -18 17 -47" fill="none" stroke={M} strokeWidth={8} strokeLinecap="round" />
      </g>
    </svg>
  );
}
