import React from 'react';
import {
  Banknote,
  Bike,
  Check,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleQuestionMark,
  Clock,
  Copy,
  House,
  Info,
  KeyRound,
  MapPin,
  Minus,
  PackageCheck,
  Pencil,
  Pizza,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  Store,
  TriangleAlert,
  Undo2,
  UserRound,
  WifiOff,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { useTema } from './tema';

// Íconos Lucide con nombres semánticos de Tuki. Un solo lugar para cambiar la familia o el trazo.
export type IconName =
  | 'inicio' | 'actividad' | 'ayuda' | 'buscar' | 'comida' | 'tienda' | 'servicio'
  | 'volver' | 'cerrar' | 'mas' | 'menos' | 'check' | 'lugar' | 'nota' | 'copiar'
  | 'reiniciar' | 'reloj' | 'flecha' | 'reclamo' | 'cocina' | 'reparto' | 'retiro'
  | 'pago' | 'alerta' | 'info' | 'ok' | 'sinConexion' | 'llave' | 'persona' | 'deshacer';

const LUCIDE: Record<IconName, LucideIcon> = {
  inicio: House,
  actividad: Receipt,
  ayuda: CircleQuestionMark,
  buscar: Search,
  comida: Pizza,
  tienda: Store,
  servicio: Wrench,
  volver: ChevronLeft,
  cerrar: X,
  mas: Plus,
  menos: Minus,
  check: Check,
  lugar: MapPin,
  nota: Pencil,
  copiar: Copy,
  reiniciar: RotateCcw,
  reloj: Clock,
  flecha: ChevronRight,
  reclamo: TriangleAlert,
  cocina: ChefHat,
  reparto: Bike,
  retiro: PackageCheck,
  pago: Banknote,
  alerta: TriangleAlert,
  info: Info,
  ok: CircleCheck,
  sinConexion: WifiOff,
  llave: KeyRound,
  persona: UserRound,
  deshacer: Undo2,
};

interface Props {
  name: IconName;
  size?: number;
  color?: string;
}

export function Icon({ name, size = 24, color }: Props) {
  const { c } = useTema();
  const Componente = LUCIDE[name];
  return <Componente size={size} color={color ?? c.texto} strokeWidth={1.85} />;
}
