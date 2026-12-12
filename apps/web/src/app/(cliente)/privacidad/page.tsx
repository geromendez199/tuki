import type { Metadata } from 'next';
import { DocumentoLegalPagina } from '@/components/legal/DocumentoLegal';
import { leerDocumentoLegal } from '@/lib/legal';
import { metaPagina } from '@/lib/meta';

export const metadata: Metadata = metaPagina({ titulo: 'Política de privacidad · Tuki', descripcion: 'Política de privacidad de Tuki (borrador pendiente de revisión legal).', ruta: '/privacidad' });

export default async function Pagina() {
  const fuente = await leerDocumentoLegal('PRIVACIDAD');
  return <DocumentoLegalPagina fuente={fuente} otro={{ href: '/terminos', texto: 'Ver: Términos de uso' }} />;
}
