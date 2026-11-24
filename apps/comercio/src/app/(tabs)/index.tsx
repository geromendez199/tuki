import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Pantalla, Tarjeta, Boton, Fila, Aviso, Vacio } from '@tuki/core/src/ui/componentes';
import { InsigniaPedido, LineasPedido } from '@tuki/core/src/ui/pedidos';
import { Icon } from '@tuki/core/src/ui/Icon';
import { font, space, color } from '@tuki/core/src/ui/theme';
import { useOps } from '@tuki/core/src/state/OpsProvider';
import { useRouter } from 'expo-router';
import { ETIQUETA_ESTADO, siguientePaso } from '@tuki/core/src/domain/operaciones';
import { formatPesos } from '@tuki/core/src/domain/money';
import { SelectorLocal, useLocal } from '../../comercio/contexto';

// Cola del local: pedidos en curso con la única acción que le corresponde al comercio.
export default function Cola() {
  const { state, dispatch } = useOps();
  const { localId } = useLocal();
  const router = useRouter();
  const pedidos = state.pedidos.filter((p) => p.localId === localId);
  const enCurso = pedidos.filter((p) => siguientePaso(p) !== null);
  const cerrados = pedidos.filter((p) => siguientePaso(p) === null);
  const nombre = pedidos[0]?.localNombre ?? 'Local';

  return (
    <Pantalla>
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: space.xxl, gap: space.lg }}>
        <View style={{ gap: space.xs }}>
          <Text style={font.micro}>Tuki Comercio</Text>
          <Text style={font.titulo} accessibilityRole="header">Cola de pedidos</Text>
          <Text style={font.chico}>{nombre}</Text>
        </View>

        <SelectorLocal />

        {enCurso.length === 0 && cerrados.length === 0 ? (
          <Vacio titulo="Sin pedidos" texto="Cuando un vecino confirme un pedido de este local, aparece acá." />
        ) : null}

        {enCurso.length > 0 ? <Text style={font.h3}>En curso · {enCurso.length}</Text> : null}
        {enCurso.map((p) => {
          const sig = siguientePaso(p)!;
          return (
            <Tarjeta key={p.id}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm }}>
                <Text style={font.h3}>{p.id}</Text>
                <Icon name={p.entrega === 'retiro' ? 'retiro' : 'reparto'} color={color.brand} size={22} />
              </View>
              <InsigniaPedido estado={p.estado} />
              <LineasPedido pedido={p} />
              <Fila izquierda="Total" derecha={formatPesos(p.total)} negrita />
              <Text style={font.chico}>
                {p.entrega === 'retiro' ? 'Retiro en mostrador' : `Envío · ${p.barrio}`} · ventana {p.ventana.desde}–{p.ventana.hasta}
              </Text>
              <Boton
                texto={`Pasar a: ${ETIQUETA_ESTADO[sig]}`}
                icono="check"
                ancho
                ayuda="Acción del local. Cambia el estado que ve el vecino"
                onPress={() => dispatch({ tipo: 'AVANZAR_PEDIDO', pedidoId: p.id })}
              />
            </Tarjeta>
          );
        })}

        {cerrados.length > 0 ? <Text style={font.h3}>Cerrados</Text> : null}
        {cerrados.map((p) => (
          <Tarjeta key={p.id} tono="atenuada">
            <Text style={font.h3}>{p.id} · {formatPesos(p.total)}</Text>
            <InsigniaPedido estado={p.estado} />
          </Tarjeta>
        ))}

        <Tarjeta>
          <Text style={font.h3}>¿Tu comercio todavía no está en Tuki?</Text>
          <Text style={font.chico}>Pedí el alta. Verificamos la titularidad antes de habilitar ventas.</Text>
          <Boton texto="Dar de alta mi comercio" icono="tienda" variante="secundario" ancho onPress={() => router.push('/alta')} />
        </Tarjeta>

        <Aviso texto="Pagos y envíos simulados. Los estados se guardan en este dispositivo." />
      </ScrollView>
    </Pantalla>
  );
}
