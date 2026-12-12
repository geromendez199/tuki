import type { Metadata } from 'next';
import { DocumentoLegalPagina } from '@/components/legal/DocumentoLegal';
import { leerDocumentoLegal } from '@/lib/legal';

export const metadata: Metadata = { title: 'Política de privacidad · Tuki', description: 'Política de privacidad de Tuki (borrador pendiente de revisión legal).' };

export default async function Pagina() {
  const fuente = await leerDocumentoLegal('PRIVACIDAD');
  return <DocumentoLegalPagina fuente={fuente} otro={{ href: '/terminos', texto: 'Ver: Términos de uso' }} />;
}
