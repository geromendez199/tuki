import { GEOMETRIA, LineasCancha, type DeporteCancha } from '@/components/cartel/PlanoCancha';

// Panorama 3:1 (viewBox 3600 × 1200): fútbol 5, pádel y tenis vistos desde arriba sobre noche, con postes de
// reflectores, conos de luz de línea fina (sin relleno ni degradado) y vallado punteado entre canchas.
// Cada cancha ocupa un tercio con ~7% de aire. Es decorativo: la información va en las etiquetas-enlace encima.

const ANCHO_CANCHA = 860; // ancho de dibujo de cada cancha dentro de su tercio de 1200 (aire incluido)
const CENTRO_Y = 600;

function ubicar(deporte: DeporteCancha, centroX: number) {
  const g = GEOMETRIA[deporte];
  const total = g.largo + 2 * g.margen;
  const escala = ANCHO_CANCHA / total;
  const x = centroX - (g.largo * escala) / 2;
  const y = CENTRO_Y - (g.ancho * escala) / 2;
  return { escala, x, y, w: g.largo * escala, h: g.ancho * escala };
}

const CANCHAS: Array<{ deporte: DeporteCancha; cx: number }> = [
  { deporte: 'futbol5', cx: 600 },
  { deporte: 'padel', cx: 1800 },
  { deporte: 'tenis', cx: 3000 },
];

const POSTES: Array<[number, number]> = [[1200, 150], [2400, 150], [1200, 1050], [2400, 1050]];

export function Panorama({ className }: { className?: string }) {
  const ubic = CANCHAS.map((c) => ({ ...c, ...ubicar(c.deporte, c.cx) }));
  // Cada poste ilumina la esquina más cercana de las dos canchas vecinas: triángulos de línea fina.
  const conos = POSTES.flatMap(([px, py]) =>
    ubic
      .filter((u) => Math.abs(u.cx - px) === 600)
      .map((u) => {
        const yCerca = py < CENTRO_Y ? u.y : u.y + u.h;
        const xCerca = u.cx < px ? u.x + u.w : u.x;
        const xLejos = u.cx < px ? u.x + u.w * 0.45 : u.x + u.w * 0.55;
        return `M${px} ${py}L${Math.round(xCerca)} ${Math.round(yCerca)}M${px} ${py}L${Math.round(xLejos)} ${Math.round(yCerca)}`;
      }),
  );
  return (
    <svg viewBox="0 0 3600 1200" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true" focusable="false">
      <rect width={3600} height={1200} fill="var(--lp-noche)" />
      <path d={conos.join('')} fill="none" stroke="var(--lp-amarillo)" strokeOpacity={0.55} strokeWidth={2} strokeLinecap="round" />
      <path d="M1200 230V970M2400 230V970" fill="none" stroke="var(--lp-papel)" strokeOpacity={0.5} strokeWidth={4} strokeDasharray="2 22" strokeLinecap="round" />
      {ubic.map((u) => (
        <g key={u.deporte} transform={`translate(${Math.round(u.x)} ${Math.round(u.y)}) scale(${u.escala.toFixed(3)})`}>
          <LineasCancha deporte={u.deporte} linea="var(--lp-papel)" relleno="var(--lp-noche2)" grosor={6 / u.escala} />
        </g>
      ))}
      {POSTES.map(([x, y]) => (
        <g key={`${x}-${y}`} stroke="var(--lp-amarillo)" strokeWidth={6} strokeLinecap="round" fill="none">
          <path d={y < CENTRO_Y ? `M${x} ${y}V${y - 110}` : `M${x} ${y}V${y + 110}`} />
          <rect x={x - 26} y={y - 10} width={52} height={20} rx={4} fill="var(--lp-noche)" />
        </g>
      ))}
    </svg>
  );
}
