import {
  Activity,
  Car,
  Check,
  Circle,
  CircleDot,
  Clock,
  Coffee,
  Copy,
  Droplets,
  Goal,
  MapPin,
  Search,
  Share2,
  ShowerHead,
  Shirt,
  SlidersHorizontal,
  Trophy,
  Volleyball,
  X,
  ArrowLeft,
  Timer,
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
  futbol: Goal,
  padel: Circle,
  tenis: CircleDot,
  basquet: Volleyball,
  lavadero: Droplets,
  trofeo: Trophy,
  actividad: Activity,
  vestuarios: Shirt,
  duchas: ShowerHead,
  estacionamiento: Car,
  buffet: Coffee,
} satisfies Record<string, LucideIcon>;

export type NombreIcono = keyof typeof ICONOS;

export function Icono({ nombre, className }: { nombre: NombreIcono; className?: string }) {
  const Componente = ICONOS[nombre];
  return <Componente aria-hidden="true" focusable="false" strokeWidth={1.75} className={className ?? 'size-6'} />;
}

// Lucide no tiene raqueta ni cancha: pádel y tenis usan formas de pelota. El nombre de la categoría lo aclara.
export const ICONO_CATEGORIA: Record<string, NombreIcono> = {
  'futbol-5': 'futbol',
  'futbol-7': 'futbol',
  padel: 'padel',
  tenis: 'tenis',
  basquet: 'basquet',
  'lavadero-autos': 'lavadero',
};

export const ICONO_SERVICIO: Record<string, NombreIcono> = {
  vestuarios: 'vestuarios',
  duchas: 'duchas',
  estacionamiento: 'estacionamiento',
  buffet: 'buffet',
};
