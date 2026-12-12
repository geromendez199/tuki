import type { Metadata } from 'next';
import { PanelTurnos } from '@/components/panel/PanelTurnos';

export const metadata: Metadata = { title: 'Turnos · Panel · Tuki', description: 'La agenda de turnos de tu local por día y cancha.' };

export default function PaginaTurnos() {
  return <PanelTurnos />;
}
