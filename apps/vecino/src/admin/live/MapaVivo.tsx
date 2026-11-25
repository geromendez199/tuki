// Versión nativa: el mapa de Operación en vivo es solo web (la administración se usa desde el navegador).
import { Aviso } from '@tuki/core/src/ui/Estados';
import type { PropsMapaVivo } from './tipos';

export function MapaVivo(_props: PropsMapaVivo) {
  return <Aviso tono="info" texto="El mapa se ve en la versión web de la administración." />;
}
