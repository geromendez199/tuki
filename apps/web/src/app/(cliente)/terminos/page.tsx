import type { Metadata } from 'next';
import { DocumentoLegalPagina } from '@/components/legal/DocumentoLegal';
import { leerDocumentoLegal } from '@/lib/legal';

export const metadata: Metadata = { title: 'Términos de uso · Tuki', description: 'Términos de uso de Tuki (borrador pendiente de revisión legal).' };

export default async function Pagina() {
  const fuente = await leerDocumentoLegal('TERMINOS');
  return <DocumentoLegalPagina fuente={fuente} otro={{ href: '/privacidad', texto: 'Ver: Política de privacidad' }} />;
}
