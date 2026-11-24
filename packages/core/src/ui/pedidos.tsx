import React from 'react';
import { Text, View } from 'react-native';
import { Insignia } from './componentes';
import { color, font, space } from './theme';
import { ETIQUETA_ESTADO } from '../domain/operaciones';
import { formatPesos } from '../domain/money';
import type { Caso, EstadoCaso, EstadoPedido, Pedido } from '../domain/types';

export function InsigniaPedido({ estado }: { estado: EstadoPedido }) {
  const tono =
    estado === 'entregado' || estado === 'retirado'
      ? 'ok'
      : estado === 'listo_reparto' || estado === 'listo_retiro'
        ? 'alerta'
        : 'marca';
  return <Insignia texto={ETIQUETA_ESTADO[estado]} tono={tono} />;
}

const ETIQUETA_CASO: Record<EstadoCaso, string> = {
  abierto: 'Reclamo abierto',
  en_atencion: 'En atención',
  reposicion_prometida: 'Reposición prometida',
  reintegro_solicitado: 'Reintegro pendiente',
  resuelto: 'Resuelto',
};

export function InsigniaCaso({ estado }: { estado: EstadoCaso }) {
  const tono = estado === 'resuelto' ? 'ok' : estado === 'abierto' ? 'alerta' : 'marca';
  return <Insignia texto={ETIQUETA_CASO[estado]} tono={tono} />;
}

export function LineasPedido({ pedido }: { pedido: Pedido }) {
  return (
    <View style={{ gap: space.xs }}>
      {pedido.lineas.map((l) => (
        <View key={l.itemId} style={{ flexDirection: 'row', gap: space.sm }}>
          <Text style={[font.texto, { flex: 1 }]}>
            {l.cantidad} × {l.nombre}
          </Text>
          <Text style={[font.texto, { fontWeight: '700' }]}>{formatPesos(l.subtotal)}</Text>
        </View>
      ))}
    </View>
  );
}

export function nombreCaso(c: Caso): string {
  return `Reclamo ${c.id}`;
}

export const COLOR_NEUTRO = color.muted;
