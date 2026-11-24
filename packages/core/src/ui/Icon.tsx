import React from 'react';
import {
  Banknote,
  Check,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  CircleQuestionMark,
  House,
  Minus,
  Pencil,
  PackageCheck,
  Pizza,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  Store,
  TriangleAlert,
  Wrench,
  X,
  MapPin,
  Bike,
  type LucideIcon,
} from 'lucide-react-native';
import { color } from './theme';

// Íconos Lucide con nombres semánticos de Tuki. Un solo lugar para cambiar la familia.
export type IconName =
  | 'inicio' | 'actividad' | 'ayuda' | 'buscar' | 'filtro' | 'comida' | 'tienda'
  | 'servicio' | 'volver' | 'cerrar' | 'mas' | 'menos' | 'check' | 'lugar'
  | 'nota' | 'copiar' | 'reiniciar' | 'reloj' | 'flecha' | 'reclamo'
  | 'cocina' | 'reparto' | 'retiro' | 'pago' | 'empaque';

const LUCIDE: Record<IconName, LucideIcon> = {
  inicio: House,
  actividad: Receipt,
  ayuda: CircleQuestionMark,
  buscar: Search,
  filtro: Receipt,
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
  empaque: PackageCheck,
};

interface Props {
  name: IconName;
  size?: number;
  color?: string;
}

export function Icon({ name, size = 24, color: c = color.ink }: Props) {
  const Componente = LUCIDE[name];
  return <Componente size={size} color={c} strokeWidth={2} />;
}
