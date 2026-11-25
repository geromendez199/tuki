import type { EstadoCasoAdmin } from '@tuki/core/src/domain/soporte';

export const tonoCaso = (e: EstadoCasoAdmin) => (e === 'resuelto' ? 'ok' : e === 'abierto' ? 'alerta' : 'marca') as 'ok' | 'alerta' | 'marca';
