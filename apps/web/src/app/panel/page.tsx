import type { Metadata } from 'next';
import { PanelHoy } from '@/components/panel/PanelHoy';

export const metadata: Metadata = { title: 'Hoy · Panel · Tuki', description: 'Los turnos de hoy en tu local.' };

export default function PaginaHoy() {
  return <PanelHoy />;
}
