import { Fragment } from 'react';

// Franja que corre sola (marquee CSS). El contenido se duplica para el bucle; la copia es aria-hidden.
// Con movimiento reducido o fuera de pantalla queda quieta (ver portada.css y motion/franjas).

function Separador() {
  return (
    <svg viewBox="-12 -12 24 24" className="lp-franja__sep" aria-hidden="true" focusable="false">
      <circle r={10} fill="var(--lp-amarillo)" stroke="var(--lp-marino)" strokeWidth={2} />
      <path d="M-9.4 -3.4C-4.4 -2.2 -2.6 3.6 -3.4 9.4M9.4 3.4C4.4 2.2 2.6 -3.6 3.4 -9.4" fill="none" stroke="var(--lp-marino)" strokeWidth={1.6} strokeLinecap="round" />
    </svg>
  );
}

export function Franja({ palabras, tono, sentido, className }: { palabras: string[]; tono: 'marino' | 'amarillo' | 'noche'; sentido: 1 | -1; className?: string }) {
  const tira = (copia: boolean) => (
    <span className="lp-franja__tira" aria-hidden={copia || undefined}>
      {palabras.map((p, i) => (
        <Fragment key={i}>
          <span>{p}</span>
          <Separador />
        </Fragment>
      ))}
    </span>
  );
  return (
    <div className={`lp-franja lp-franja--${tono} ${className ?? ''}`} data-franja={sentido}>
      <p className="lp-franja__pista">
        {tira(false)}
        {tira(true)}
      </p>
    </div>
  );
}
