// Piezas compartidas para mostrar pedidos y reclamos en ambas apps.
import { View } from 'react-native';
import { Insignia } from './Estados';
import { Texto } from './Texto';
import { useTema } from './tema';
import { espacio } from './tokens';
import { ETIQUETA_CASO, ETIQUETA_ESTADO } from '../domain/estados';
import { formatPesos } from '../domain/money';
import type { Caso, EstadoCaso, EstadoPedido, Pedido } from '../domain/types';

export function InsigniaPedido({ estado }: { estado: EstadoPedido }) {
  const tono = estado === 'cancelado' ? 'error' : estado === 'entregado' || estado === 'retirado' ? 'ok' : estado === 'listo_reparto' || estado === 'listo_retiro' ? 'alerta' : 'marca';
  return <Insignia texto={ETIQUETA_ESTADO[estado]} tono={tono} />;
}

export function InsigniaCaso({ estado }: { estado: EstadoCaso }) {
  const tono = estado === 'resuelto' ? 'ok' : estado === 'abierto' ? 'alerta' : 'marca';
  return <Insignia texto={ETIQUETA_CASO[estado]} tono={tono} />;
}

export function LineasPedido({ pedido }: { pedido: Pick<Pedido, 'lineas'> }) {
  return (
    <View style={{ gap: espacio[2] }}>
      {pedido.lineas.map((l) => (
        <View key={l.itemId} style={{ flexDirection: 'row', gap: espacio[3], alignItems: 'baseline' }}>
          <Texto variante="enfasis" tabular style={{ minWidth: 28 }}>
            {l.cantidad}×
          </Texto>
          <Texto variante="cuerpo" style={{ flex: 1 }}>
            {l.nombre}
          </Texto>
          <Texto variante="cuerpo" tabular>
            {formatPesos(l.subtotal)}
          </Texto>
        </View>
      ))}
    </View>
  );
}

export function FilaImporte({ etiqueta, valor, fuerte, descuento }: { etiqueta: string; valor: number; fuerte?: boolean; descuento?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: espacio[3] }}>
      <Texto variante={fuerte ? 'enfasis' : 'nota'} tono={fuerte ? 'principal' : 'secundario'} style={{ flex: 1 }}>
        {etiqueta}
      </Texto>
      <Texto variante={fuerte ? 'enfasis' : 'nota'} tabular>
        {descuento ? '−' : ''}{formatPesos(valor)}
      </Texto>
    </View>
  );
}

export function ResumenImportes({ pedido }: { pedido: Pick<Pedido, 'comida' | 'envio' | 'propina' | 'total' | 'entrega'> & { descuento?: number; servicio?: number; recargoLluvia?: number } }) {
  const { c } = useTema();
  return (
    <View style={{ gap: espacio[2] }}>
      <FilaImporte etiqueta="Comida" valor={pedido.comida} />
      <FilaImporte etiqueta={pedido.entrega === 'retiro' ? 'Retiro en el local' : (pedido.recargoLluvia ?? 1) > 1 ? 'Envío (con recargo por lluvia)' : 'Envío'} valor={pedido.envio} />
      {pedido.servicio ? <FilaImporte etiqueta="Tarifa de servicio" valor={pedido.servicio} /> : null}
      {pedido.propina > 0 ? <FilaImporte etiqueta="Propina" valor={pedido.propina} /> : null}
      {pedido.descuento ? <FilaImporte etiqueta="Descuento por cupón" valor={pedido.descuento} descuento /> : null}
      <View style={{ height: 1, backgroundColor: c.linea, marginVertical: espacio[1] }} />
      <FilaImporte etiqueta="Total en efectivo" valor={pedido.total} fuerte />
    </View>
  );
}

export function montoCaso(c: Pick<Caso, 'items'>): number {
  return c.items.reduce((a, i) => a + i.subtotal, 0);
}
