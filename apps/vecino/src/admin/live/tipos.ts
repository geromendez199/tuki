import type { LiveRepartidor } from '@tuki/core/src/domain/live';

export interface PuntoComercio { id: string; nombre: string; lat: number; lng: number; pedidos: number; conProblema: boolean }
export interface PuntoCliente { id: string; nombre: string; lat: number; lng: number }
export interface PropsMapaVivo {
  comercios: PuntoComercio[];
  repartidores: LiveRepartidor[];
  clientes: PuntoCliente[];
  /** Al cambiar, el mapa se centra en este punto. */
  foco: { lat: number; lng: number; clave: string } | null;
}
