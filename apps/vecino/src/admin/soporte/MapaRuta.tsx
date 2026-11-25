// Versión nativa: el recorrido se ve en la versión web de la administración.
import { Aviso } from '@tuki/core/src/ui/Estados';

export interface PropsMapaRuta { ruta: { lat: number; lng: number }[]; comercio: { lat: number; lng: number } | null }

export function MapaRuta(_props: PropsMapaRuta) {
  return <Aviso tono="info" texto="El mapa se ve en la versión web de la administración." />;
}
