// Insignia de estado compartida. El significado va en el texto; el color solo lo refuerza.
import { Insignia } from '@tuki/core/src/ui/Estados';
import { ETIQUETA_ESTADO } from '@tuki/core/src/domain/estados';

type Tono = 'neutro' | 'marca' | 'ok' | 'alerta' | 'error';
export type TipoEstado = 'pedido' | 'kyb' | 'presencia' | 'liquidacion';

const MAPA: Record<TipoEstado, Record<string, { texto: string; tono: Tono }>> = {
  pedido: {
    confirmado: { texto: 'Sin aceptar', tono: 'alerta' },
    preparacion: { texto: 'En preparación', tono: 'marca' },
    listo_reparto: { texto: 'Listo, sin repartidor', tono: 'alerta' },
    en_camino: { texto: 'En camino', tono: 'marca' },
    entregado: { texto: 'Entregado', tono: 'ok' },
    listo_retiro: { texto: 'Listo para retirar', tono: 'marca' },
    retirado: { texto: 'Retirado', tono: 'ok' },
    cancelado: { texto: 'Cancelado', tono: 'error' },
  },
  kyb: {
    pending_review: { texto: 'Por revisar', tono: 'alerta' },
    approved: { texto: 'Aprobado', tono: 'ok' },
    rejected: { texto: 'Rechazado', tono: 'error' },
    suspended: { texto: 'Suspendido', tono: 'error' },
  },
  presencia: {
    online_free: { texto: 'Libre', tono: 'ok' },
    online_busy: { texto: 'Ocupado', tono: 'marca' },
    offline: { texto: 'Desconectado', tono: 'neutro' },
  },
  liquidacion: {
    pending: { texto: 'Pendiente', tono: 'alerta' },
    processing: { texto: 'En proceso', tono: 'marca' },
    paid: { texto: 'Pagada', tono: 'ok' },
    failed: { texto: 'Falló', tono: 'error' },
  },
};

export function InsigniaEstado({ tipo, valor }: { tipo: TipoEstado; valor: string }) {
  const m = MAPA[tipo][valor];
  const texto = m?.texto ?? (tipo === 'pedido' ? ETIQUETA_ESTADO[valor as keyof typeof ETIQUETA_ESTADO] : undefined) ?? valor;
  return <Insignia texto={texto} tono={m?.tono ?? 'neutro'} />;
}
