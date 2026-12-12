import type { Metadata } from 'next';
import { DocumentoLegalPagina } from '@/components/legal/DocumentoLegal';
import { leerDocumentoLegal } from '@/lib/legal';
import { metaPagina } from '@/lib/meta';

export const metadata: Metadata = metaPagina({ titulo: 'Términos de uso · Tuki', descripcion: 'Términos de uso de Tuki (borrador pendiente de revisión legal).', ruta: '/terminos' });

export default async function Pagina() {
  const fuente = await leerDocumentoLegal('TERMINOS');
  return <DocumentoLegalPagina fuente={fuente} otro={{ href: '/privacidad', texto: 'Ver: Política de privacidad' }} />;
}
