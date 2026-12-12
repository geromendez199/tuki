import type { Metadata } from 'next';
import { EdicionLocal } from '@/components/panel/EdicionLocal';

export const metadata: Metadata = { title: 'Editar local · Panel · Tuki', description: 'Datos públicos de tu local: dirección, contacto, fotos y servicios.', robots: { index: false, follow: false } };

export default function PaginaEditarLocal() {
  return <EdicionLocal />;
}
