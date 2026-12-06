import {
  ArrowLeft,
  Car,
  Check,
  Clock,
  Coffee,
  Copy,
  Droplets,
  MapPin,
  Search,
  Share2,
  ShowerHead,
  Shirt,
  SlidersHorizontal,
  Timer,
  X,
  Lock,
  type LucideIcon,
} from 'lucide-react';

// Íconos Lucide centralizados. Todos son decorativos: el texto al lado es lo que comunica.
const ICONOS = {
  ubicacion: MapPin,
  horario: Clock,
  buscar: Search,
  filtros: SlidersHorizontal,
  cerrar: X,
  ok: Check,
  compartir: Share2,
  copiar: Copy,
  cronometro: Timer,
  volver: ArrowLeft,
  candado: Lock,
  lavadero: Droplets,
  vestuarios: Shirt,
  duchas: ShowerHead,
  estacionamiento: Car,
  buffet: Coffee,
} satisfies Record<string, LucideIcon>;

// Deportes: geometría propia de cancha, trazo constante. Lucide no tiene canchas.
// Coordenadas en un rectángulo de 20 × 12 (x 2–22, y 2–14), dibujado dentro de un viewBox 24 × 24.
export const DEPORTES = ['futbol5', 'futbol7', 'padel', 'tenis', 'basquet'] as const;
export type Deporte = (typeof DEPORTES)[number];

export function LineasCancha({ deporte }: { deporte: Deporte }) {
  const perimetro = <rect x="2" y="2" width="20" height="12" />;
  switch (deporte) {
    case 'futbol5':
      return (
        <>
          {perimetro}
          <path d="M12 2v12" />
          <circle cx="12" cy="8" r="1.75" />
          <path d="M2 5.5h2.5v5H2M22 5.5h-2.5v5H22" />
        </>
      );
    case 'futbol7':
      return (
        <>
          {perimetro}
          <path d="M12 2v12" />
          <circle cx="12" cy="8" r="1.75" />
          <path d="M2 4h4.5v8H2M22 4h-4.5v8H22" />
          <path d="M2 6.5h1.5v3H2M22 6.5h-1.5v3H22" />
        </>
      );
    case 'padel':
      return (
        <>
          {perimetro}
          <path d="M12 2v12" />
          <path d="M5.5 5h13v6h-13z" />
        </>
      );
    case 'tenis':
      return (
        <>
          {perimetro}
          <path d="M12 2v12" />
          <path d="M6 2v12M18 2v12" />
        </>
      );
    case 'basquet':
      return (
        <>
          {perimetro}
          <path d="M12 2v12" />
          <circle cx="12" cy="8" r="2.25" />
          <path d="M2 4.5h4v7H2M22 4.5h-4v7h4" />
        </>
      );
  }
}

const ETIQUETA_DEPORTE: Record<Deporte, string> = {
  futbol5: 'Fútbol 5',
  futbol7: 'Fútbol 7',
  padel: 'Pádel',
  tenis: 'Tenis',
  basquet: 'Básquet',
};

// Dibujo de la cancha (plano) en el tamaño que le den. Usa currentColor.
export function Cancha({ deporte, className }: { deporte: Deporte; className?: string }) {
  return (
    <svg viewBox="0 0 24 16" className={className} aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth={1} strokeLinecap="square" vectorEffect="non-scaling-stroke">
      <LineasCancha deporte={deporte} />
    </svg>
  );
}

export function Icono({ nombre, className }: { nombre: keyof typeof ICONOS | Deporte; className?: string }) {
  if ((DEPORTES as readonly string[]).includes(nombre)) {
    return (
      <svg viewBox="0 0 24 24" className={className ?? 'size-6'} aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="square">
        <g transform="translate(0 4)">
          <LineasCancha deporte={nombre as Deporte} />
        </g>
      </svg>
    );
  }
  const Componente = ICONOS[nombre as keyof typeof ICONOS];
  return <Componente aria-hidden="true" focusable="false" strokeWidth={1.75} className={className ?? 'size-6'} />;
}

export const ICONO_CATEGORIA: Record<string, Deporte | keyof typeof ICONOS> = {
  'futbol-5': 'futbol5',
  'futbol-7': 'futbol7',
  padel: 'padel',
  tenis: 'tenis',
  basquet: 'basquet',
  'lavadero-autos': 'lavadero',
};

export const ETIQUETA_DEPORTE_POR_CATEGORIA: Record<string, string> = {
  'futbol-5': ETIQUETA_DEPORTE.futbol5,
  'futbol-7': ETIQUETA_DEPORTE.futbol7,
  padel: ETIQUETA_DEPORTE.padel,
  tenis: ETIQUETA_DEPORTE.tenis,
  basquet: ETIQUETA_DEPORTE.basquet,
};

export const ICONO_SERVICIO: Record<string, keyof typeof ICONOS> = {
  vestuarios: 'vestuarios',
  duchas: 'duchas',
  estacionamiento: 'estacionamiento',
  buffet: 'buffet',
};
