import type { Metadata } from 'next';
import { PanelCaja } from '@/components/panel/PanelCaja';

export const metadata: Metadata = { title: 'Caja · Panel · Tuki', description: 'Cobros y movimientos de caja de tu local.' };

export default function PaginaCaja() {
  return <PanelCaja />;
}
