import { readFile } from 'node:fs/promises';
import path from 'node:path';

/** Documentos legales: la fuente es docs/*.md (se lee en el servidor; ver outputFileTracingIncludes en next.config.ts). */
export type DocumentoLegal = 'PRIVACIDAD' | 'TERMINOS';

export async function leerDocumentoLegal(nombre: DocumentoLegal): Promise<string> {
  const candidatos = [
    path.join(process.cwd(), 'docs', `${nombre}.md`),
    path.join(process.cwd(), '..', '..', 'docs', `${nombre}.md`),
  ];
  for (const ruta of candidatos) {
    try {
      return await readFile(ruta, 'utf8');
    } catch {
      /* probar la siguiente */
    }
  }
  throw new Error(`No se encontró docs/${nombre}.md`);
}

/** Queda algún campo sin completar: el texto todavía es un borrador. */
export const esBorrador = (md: string): boolean => md.includes('[COMPLETAR');
