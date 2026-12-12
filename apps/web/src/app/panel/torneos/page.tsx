import type { Metadata } from 'next';
import { PanelTorneos } from '@/components/panel/PanelTorneos';

export const metadata: Metadata = { title: 'Torneos · Panel · Tuki', description: 'Los torneos de tu local: armado, inscripciones y publicación.' };

export default function PaginaTorneos() {
  return <PanelTorneos />;
}
