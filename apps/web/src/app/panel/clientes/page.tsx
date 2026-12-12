import type { Metadata } from 'next';
import { PanelClientes } from '@/components/panel/PanelClientes';

export const metadata: Metadata = { title: 'Clientes · Panel · Tuki', description: 'Las personas que reservaron en tu local.' };

export default function PaginaClientes() {
  return <PanelClientes />;
}
