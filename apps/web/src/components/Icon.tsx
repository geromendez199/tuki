import type { ReactElement, SVGProps } from 'react';
import {
  ArrowLeft,
  Banknote,
  CalendarCheck,
  Car,
  ChevronDown,
  House,
  CalendarDays,
  Settings,
  TriangleAlert,
  Wallet,
  Plus,
  Globe,
  ImagePlus,
  Menu,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  Store,
  Trophy,
  Users,
  Check,
  Clock,
  Coffee,
  Copy,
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

// Íconos propios: servicios que Lucide no tiene. Misma grilla 24 × 24 y trazo que Lucide.
type PropioProps = { className?: string; strokeWidth?: number; 'aria-hidden'?: boolean | 'true' | 'false'; focusable?: boolean | 'true' | 'false' };
const base = (className: string | undefined, strokeWidth: number | undefined): SVGProps<SVGSVGElement> => ({
  viewBox: '0 0 24 24',
  className: className ?? 'size-6',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: strokeWidth ?? 1.75,
  strokeLinecap: 'square',
  strokeLinejoin: 'miter',
  'aria-hidden': true,
  focusable: false,
});

/** Baño: puerta con figura. */
function Banos({ className, strokeWidth }: PropioProps) {
  return (
    <svg {...base(className, strokeWidth)}>
      <path d="M6 21V3h12v18" />
      <path d="M3 21h18" />
      <circle cx="12" cy="8" r="1.4" />
      <path d="M12 10.5v4.5M10 21v-6h4v6" />
    </svg>
  );
}

/** Espacio social: mesa redonda con dos vasos. */
function EspacioSocial({ className, strokeWidth }: PropioProps) {
  return (
    <svg {...base(className, strokeWidth)}>
      <ellipse cx="12" cy="10" rx="7" ry="2.5" />
      <path d="M12 12.5V19M9 19h6" />
      <path d="M4.5 6.5v2M19.5 6.5v2M4.5 6.5h0M19.5 6.5h0" />
    </svg>
  );
}

/** Alquiler de raquetas (tenis): cabeza ovalada y mango. */
function Raqueta({ className, strokeWidth }: PropioProps) {
  return (
    <svg {...base(className, strokeWidth)}>
      <ellipse cx="10" cy="8.5" rx="4.5" ry="5.5" transform="rotate(30 10 8.5)" />
      <ellipse cx="10" cy="8.5" rx="2" ry="2.8" transform="rotate(30 10 8.5)" />
      <path d="M13.2 12.6 17.5 20" />
    </svg>
  );
}

/** Alquiler de paletas (pádel): pala cuadrada redondeada y mango. */
function Paleta({ className, strokeWidth }: PropioProps) {
  return (
    <svg {...base(className, strokeWidth)}>
      <path d="M8 3.5h8a2 2 0 0 1 2 2v5a6 6 0 0 1-6 6h-0a6 6 0 0 1-6-6v-5a2 2 0 0 1 2-2z" />
      <path d="M12 16.5V21" />
      <circle cx="9.5" cy="9" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="14.5" cy="9" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12.5" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Alquiler de pelotas: pelota con costuras. */
function Pelota({ className, strokeWidth }: PropioProps) {
  return (
    <svg {...base(className, strokeWidth)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M4.5 9.5c3 1 5 4 4.5 8.5M19.5 14.5c-3-1-5-4-4.5-8.5" />
    </svg>
  );
}

/** Consumición: vaso. */
function Consumicion({ className, strokeWidth }: PropioProps) {
  return (
    <svg {...base(className, strokeWidth)}>
      <path d="M6 3h12l-1.5 18h-9z" />
      <path d="M7 9h10" />
    </svg>
  );
}

/** Venta en el lugar: bolsa con etiqueta. */
function Venta({ className, strokeWidth }: PropioProps) {
  return (
    <svg {...base(className, strokeWidth)}>
      <path d="M5 8h14l-1 13H6z" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2" />
      <path d="M10 13h4" />
    </svg>
  );
}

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
  vestuarios: Shirt,
  duchas: ShowerHead,
  estacionamiento: Car,
  buffet: Coffee,
  calendario: CalendarCheck,
  torneo: Trophy,
  equipo: Users,
  whatsapp: MessageCircle,
  seguridad: ShieldCheck,
  celular: Smartphone,
  local: Store,
  pagoLocal: Banknote,
  fotos: ImagePlus,
  ciudades: Globe,
  menu: Menu,
  abajo: ChevronDown,
  inicio: House,
  agenda: CalendarDays,
  ajustes: Settings,
  caja: Wallet,
  alerta: TriangleAlert,
  mas: Plus,
  banos: Banos,
  espacioSocial: EspacioSocial,
  raquetas: Raqueta,
  paletas: Paleta,
  pelotas: Pelota,
  consumicion: Consumicion,
  venta: Venta,
} satisfies Record<string, LucideIcon | ((p: PropioProps) => ReactElement)>;

// Deportes: geometría propia de cancha, trazo constante. Lucide no tiene canchas.
// Coordenadas en un rectángulo de 20 × 12 (x 2–22, y 2–14), dibujado dentro de un viewBox 24 × 24.
export const DEPORTES = ['futbol5', 'padel', 'tenis'] as const;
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
  }
}

const ETIQUETA_DEPORTE: Record<Deporte, string> = {
  futbol5: 'Fútbol 5',
  padel: 'Pádel',
  tenis: 'Tenis',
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
  const Componente = ICONOS[nombre as keyof typeof ICONOS] as (p: PropioProps) => ReactElement;
  return <Componente aria-hidden="true" focusable="false" strokeWidth={1.75} className={className ?? 'size-6'} />;
}

export const ICONO_CATEGORIA: Record<string, Deporte | keyof typeof ICONOS> = {
  'futbol-5': 'futbol5',
  padel: 'padel',
  tenis: 'tenis',
};

export const ETIQUETA_DEPORTE_POR_CATEGORIA: Record<string, string> = {
  'futbol-5': ETIQUETA_DEPORTE.futbol5,
  padel: ETIQUETA_DEPORTE.padel,
  tenis: ETIQUETA_DEPORTE.tenis,
};

export const ICONO_SERVICIO: Record<string, keyof typeof ICONOS> = {
  vestuarios: 'vestuarios',
  duchas: 'duchas',
  banos: 'banos',
  estacionamiento: 'estacionamiento',
  buffet: 'buffet',
  espacio_social: 'espacioSocial',
  alquiler_raquetas: 'raquetas',
  alquiler_paletas: 'paletas',
  alquiler_pelotas: 'pelotas',
  consumicion: 'consumicion',
  venta: 'venta',
};
