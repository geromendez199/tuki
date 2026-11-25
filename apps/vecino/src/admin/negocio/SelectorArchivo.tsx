// Versión nativa: la carga de archivos es solo web.
import { Aviso } from '@tuki/core/src/ui/Estados';

export interface PropsSelectorArchivo { onElegir: (a: { name: string; type: string; size: number }) => void; deshabilitado?: boolean }

export function SelectorArchivo(_props: PropsSelectorArchivo) {
  return <Aviso tono="info" texto="La carga de documentos está disponible en la versión web de la administración." />;
}
