// Feature flags locales. Lo que requiere proveedor pago o credenciales queda apagado.
// Esta lista es solo la capa de cliente; la validación real debe ocurrir en el backend (RLS / RPC).

export type ClaseRequisito = 'CORE' | 'ADVANCED' | 'EXTERNAL_DEPENDENCY' | 'FUTURE_ACTIVATION';

export interface Flag {
  clase: ClaseRequisito;
  activa: boolean;
  motivo: string;
}

export const FLAGS: Record<string, Flag> = {
  pedidos_vecino: { clase: 'CORE', activa: true, motivo: 'Pedidos y ficha de comercios' },
  turnos: { clase: 'CORE', activa: true, motivo: 'Reserva de turnos con horario verificado en servidor' },
  reclamos: { clase: 'CORE', activa: true, motivo: 'Casos y reintegros' },
  alta_comercio: { clase: 'CORE', activa: true, motivo: 'Solicitud de alta con revisión manual' },
  pagos_mercadopago: { clase: 'EXTERNAL_DEPENDENCY', activa: false, motivo: 'Requiere credenciales y backend de cobro (bloqueado)' },
  gps_repartidor: { clase: 'FUTURE_ACTIVATION', activa: false, motivo: 'Requiere app nativa para seguimiento en segundo plano' },
  notificaciones_push: { clase: 'EXTERNAL_DEPENDENCY', activa: false, motivo: 'Requiere credenciales del proveedor de push' },
  mapas_rutas: { clase: 'ADVANCED', activa: false, motivo: 'Sin proveedor de rutas; solo enlaces a Google Maps' },
};

export function flagActiva(nombre: string): boolean {
  return FLAGS[nombre]?.activa === true;
}
