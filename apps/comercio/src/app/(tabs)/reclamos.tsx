import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Pantalla, Tarjeta, Fila, Aviso, Vacio } from '@tuki/core/src/ui/componentes';
import { InsigniaCaso } from '@tuki/core/src/ui/pedidos';
import { font, space } from '@tuki/core/src/ui/theme';
import { useOps } from '@tuki/core/src/state/OpsProvider';
import { formatPesos } from '@tuki/core/src/domain/money';
import { SelectorLocal, useLocal } from '../../comercio/contexto';

// Reclamos de pedidos de este local. Atención Tuki los resuelve: el comercio los sigue, no los cierra.
export default function Reclamos() {
  const { state } = useOps();
  const { localId } = useLocal();
  const pedidosIds = new Set(state.pedidos.filter((p) => p.localId === localId).map((p) => p.id));
  const casos = state.casos.filter((c) => pedidosIds.has(c.pedidoId));

  return (
    <Pantalla>
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: space.xxl, gap: space.lg }}>
        <View style={{ gap: space.xs }}>
          <Text style={font.micro}>Tuki Comercio</Text>
          <Text style={font.titulo} accessibilityRole="header">Reclamos</Text>
        </View>

        <SelectorLocal />

        {casos.length === 0 ? (
          <Vacio titulo="Sin reclamos" texto="Cuando un vecino reporte un faltante en uno de tus pedidos, lo ves acá." />
        ) : null}

        {casos.map((c) => (
          <Tarjeta key={c.id} tono={c.estado === 'resuelto' ? 'normal' : 'alerta'}>
            <Text style={font.h3}>Reclamo {c.id} · pedido {c.pedidoId}</Text>
            <InsigniaCaso estado={c.estado} />
            <Text style={font.texto}>
              {c.items.map((i) => `${i.cantidad} × ${i.nombre}`).join(', ')}
            </Text>
            <Fila izquierda="Importe reclamado" derecha={formatPesos(c.items.reduce((a, i) => a + i.subtotal, 0))} />
            <Text style={font.chico}>
              {c.solicitud === 'reposicion' ? 'Pedido: reposición' : 'Pedido: reintegro'}
              {c.operador ? ` · lo atiende ${c.operador.nombre}` : ' · sin atender todavía'}
            </Text>
          </Tarjeta>
        ))}

        <Aviso texto="Solo lectura en esta versión. La reposición y el reintegro los autoriza Atención Tuki." />
      </ScrollView>
    </Pantalla>
  );
}
