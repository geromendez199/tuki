// Canchas a línea, vista cenital, con medidas reales en metros. Única fuente de verdad de la geometría:
// la usan la portada (apertura, hero, panorama, tarjetas, cierre). El SVG se dibuja en metros y se escala
// con el viewBox del contenedor o con `transform`. Los grupos tienen id/clase para animar con stroke-dashoffset.

export type DeporteCancha = 'padel' | 'futbol5' | 'futbol7' | 'tenis';

type Tramo = { d: string; punteado?: boolean };
interface Geometria {
  largo: number;
  ancho: number;
  /** Margen que ocupan arcos, postes de red y paredes por fuera del rectángulo de juego. */
  margen: number;
  contorno: Tramo[];
  red: Tramo[];
  lineas: Tramo[];
  puntos: Array<[number, number]>;
}

const r1 = (n: number) => Math.round(n * 1000) / 1000;
const L = (x1: number, y1: number, x2: number, y2: number) => `M${r1(x1)} ${r1(y1)}L${r1(x2)} ${r1(y2)}`;
const R = (x: number, y: number, w: number, h: number) => `M${r1(x)} ${r1(y)}h${r1(w)}v${r1(h)}h${r1(-w)}Z`;
const C = (cx: number, cy: number, r: number) => `M${r1(cx - r)} ${cy}a${r} ${r} 0 1 0 ${r1(2 * r)} 0a${r} ${r} 0 1 0 ${r1(-2 * r)} 0`;

// Pádel 20 × 10 m: red al centro, líneas de saque a 6,95 m de la red, central de saque, paredes a 0,4 m.
function padel(): Geometria {
  const largo = 20, ancho = 10, red = 10, saque = 6.95, p = 0.4;
  return {
    largo, ancho, margen: 0.6,
    contorno: [{ d: R(0, 0, largo, ancho) }],
    red: [{ d: L(red - 0.06, -0.3, red - 0.06, ancho + 0.3) }, { d: L(red + 0.06, -0.3, red + 0.06, ancho + 0.3) }],
    lineas: [
      { d: L(red - saque, 0, red - saque, ancho) },
      { d: L(red + saque, 0, red + saque, ancho) },
      { d: L(red - saque, ancho / 2, red - 0.06, ancho / 2) },
      { d: L(red + 0.06, ancho / 2, red + saque, ancho / 2) },
      // Paredes de vidrio: fondos completos y los 3 m laterales de cada fondo.
      { d: `${L(-p, -p, -p, ancho + p)}${L(-p, -p, 3, -p)}${L(-p, ancho + p, 3, ancho + p)}`, punteado: true },
      { d: `${L(largo + p, -p, largo + p, ancho + p)}${L(largo + p, -p, largo - 3, -p)}${L(largo + p, ancho + p, largo - 3, ancho + p)}`, punteado: true },
    ],
    puntos: [],
  };
}

// Fútbol: área semicircular centrada en el arco, punto penal y segundo punto, arcos de 1 m de fondo.
function futbol(largo: number, ancho: number, circulo: number, area: number, penal: number, segundo: number, arco: number): Geometria {
  const cy = ancho / 2;
  return {
    largo, ancho, margen: 1.3,
    contorno: [{ d: R(0, 0, largo, ancho) }],
    red: [{ d: R(-1, cy - arco / 2, 1, arco) }, { d: R(largo, cy - arco / 2, 1, arco) }],
    lineas: [
      { d: L(largo / 2, 0, largo / 2, ancho) },
      { d: C(largo / 2, cy, circulo) },
      { d: `M0 ${r1(cy - area)}A${area} ${area} 0 0 1 0 ${r1(cy + area)}` },
      { d: `M${largo} ${r1(cy - area)}A${area} ${area} 0 0 0 ${largo} ${r1(cy + area)}` },
    ],
    puntos: [[largo / 2, cy], [penal, cy], [segundo, cy], [largo - penal, cy], [largo - segundo, cy]],
  };
}

// Tenis 23,77 × 10,97 m (dobles): individuales a 1,37 m, saque a 6,40 m de la red, central de saque.
function tenis(): Geometria {
  const largo = 23.77, ancho = 10.97, red = largo / 2, saque = 6.4, s = 1.37;
  return {
    largo, ancho, margen: 1,
    contorno: [{ d: R(0, 0, largo, ancho) }],
    red: [{ d: L(red, -0.914, red, ancho + 0.914) }],
    lineas: [
      { d: L(0, s, largo, s) },
      { d: L(0, ancho - s, largo, ancho - s) },
      { d: L(red - saque, s, red - saque, ancho - s) },
      { d: L(red + saque, s, red + saque, ancho - s) },
      { d: L(red - saque, ancho / 2, red + saque, ancho / 2) },
      { d: `${L(0, ancho / 2, 0.3, ancho / 2)}${L(largo, ancho / 2, largo - 0.3, ancho / 2)}` },
    ],
    puntos: [],
  };
}

export const GEOMETRIA: Record<DeporteCancha, Geometria> = {
  padel: padel(),
  futbol5: futbol(40, 20, 3, 6, 6, 10, 3),
  // Fútbol 7 (solo tarjeta chica): mismo trazo a 50 × 30 m.
  futbol7: futbol(50, 30, 4.5, 8, 8, 11, 5),
  tenis: tenis(),
};

/** viewBox en metros de una cancha, con su margen. */
export function viewBoxCancha(deporte: DeporteCancha) {
  const g = GEOMETRIA[deporte];
  return `${-g.margen} ${-g.margen} ${r1(g.largo + 2 * g.margen)} ${r1(g.ancho + 2 * g.margen)}`;
}

/**
 * Grupo SVG de una cancha en metros. `grosor` en metros; por defecto 1/70 del lado corto.
 * Cada trazo lleva pathLength=1 para animar el dibujo con stroke-dashoffset de 1 a 0.
 */
export function LineasCancha({
  deporte,
  linea,
  relleno = 'none',
  grosor,
  className,
}: {
  deporte: DeporteCancha;
  linea: string;
  relleno?: string;
  grosor?: number;
  className?: string;
}) {
  const g = GEOMETRIA[deporte];
  const w = grosor ?? g.ancho / 70;
  const trazo = { stroke: linea, strokeWidth: w, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const punteado = { ...trazo, strokeWidth: w * 0.7, strokeDasharray: `${r1(w * 0.2)} ${r1(w * 2.4)}` };
  return (
    <g className={className}>
      <rect x={0} y={0} width={g.largo} height={g.ancho} fill={relleno} />
      <g data-trazo="contorno">
        {g.contorno.map((t, i) => <path key={i} d={t.d} pathLength={1} {...trazo} />)}
      </g>
      <g data-trazo="red">
        {g.red.map((t, i) => <path key={i} d={t.d} pathLength={1} {...trazo} />)}
      </g>
      <g data-trazo="lineas">
        {g.lineas.map((t, i) => (t.punteado ? <path key={i} d={t.d} {...punteado} /> : <path key={i} d={t.d} pathLength={1} {...trazo} />))}
        {g.puntos.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={w * 1.1} fill={linea} />)}
      </g>
    </g>
  );
}

/** Cancha suelta como SVG decorativo (aria-hidden). */
/** Plano de cancha a escala (decorativo, aria-hidden). Por defecto toma el color del texto: sirve en los tres niveles y en
 * claro y oscuro. `grosor` en metros; sin él, 1/70 del lado corto. */
export function PlanoCancha({
  deporte,
  linea = 'currentColor',
  relleno,
  grosor,
  className,
}: {
  deporte: DeporteCancha;
  linea?: string;
  relleno?: string;
  grosor?: number;
  className?: string;
}) {
  return (
    <svg viewBox={viewBoxCancha(deporte)} className={className} aria-hidden="true" focusable="false">
      <LineasCancha deporte={deporte} linea={linea} relleno={relleno} grosor={grosor} />
    </svg>
  );
}

/** Plano que corresponde a una categoría de la base (slug). Los servicios por horario no tienen cancha. */
export function deporteDeCategoria(slug: string | null | undefined): DeporteCancha | null {
  switch (slug) {
    case 'futbol-5':
      return 'futbol5';
    case 'futbol-7':
      return 'futbol7';
    case 'padel':
      return 'padel';
    case 'tenis':
      return 'tenis';
    default:
      return null;
  }
}
