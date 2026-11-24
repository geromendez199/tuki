import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pantalla, Encabezado, Tarjeta, Boton, Fila, Aviso, Vacio } from '@tuki/core/src/ui/componentes';
import { InsigniaPedido, LineasPedido } from '@tuki/core/src/ui/pedidos';
import { font, space, color } from '@tuki/core/src/ui/theme';
import { useOps } from '@tuki/core/src/state/OpsProvider';
import { ETIQUETA_ESTADO, siguientePaso } from '@tuki/core/src/domain/operaciones';
import { formatPesos } from '@tuki/core/src/domain/money';
import { formatHora } from '@tuki/core/src/domain/clock';

export default function Pedido() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { state, dispatch } = useOps();
  const pedido = state.pedidos.find((p) => p.id === id);

  if (!pedido) {
    return (
      <Pantalla>
        <Encabezado titulo="Pedido no encontrado" onVolver={() => router.back()} />
        <View style={{ padding: space.lg }}>
          <Vacio titulo="No encontramos ese pedido" texto="Revisá Actividad para ver tus operaciones." accion={<Boton texto="Ir a Actividad" variante="secundario" onPress={() => router.navigate('/actividad')} />} />
        </View>
      </Pantalla>
    );
  }

  const caso = state.casos.find((c) => c.pedidoId === pedido.id && c.estado !== 'resuelto')
    ?? state.casos.find((c) => c.pedidoId === pedido.id);
  const sig = siguientePaso(pedido);
  const cerrado = sig === null;

  return (
    <Pantalla bordes={['top', 'bottom']}>
      <Encabezado titulo={`Pedido ${pedido.id}`} subtitulo={pedido.localNombre} onVolver={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: space.xxl, gap: space.lg }}>
        <Tarjeta>
          <InsigniaPedido estado={pedido.estado} />
          <Text style={font.h2}>{ETIQUETA_ESTADO[pedido.estado]}</Text>
          {!cerrado ? (
            <Text style={font.chico}>
              {pedido.entrega === 'retiro' ? 'Listo para retirar entre' : 'Llega entre'} {pedido.ventana.desde} y {pedido.ventana.hasta}
            </Text>
          ) : (
            <Text style={font.chico}>
              {pedido.entrega === 'retiro' ? 'Retirado' : 'Entregado'} · registro con hora de cada paso
            </Text>
          )}
          <Text style={font.micro}>
            {pedido.entrega === 'retiro' ? `Retiro en ${pedido.puntoRetiro}` : `Envío a ${pedido.barrio}`}
          </Text>
        </Tarjeta>

        {!cerrado && state.actor === 'comercio' && sig ? (
          <Aviso tono="alerta" texto={`Vista del local (simulada): avanzar a «${ETIQUETA_ESTADO[sig]}»`} />
        ) : null}

        <Text style={font.h3} accessibilityRole="header">Historial</Text>
        <Tarjeta tono="atenuada" estilo={{ gap: space.md }}>
          {pedido.eventos.map((e, i) => (
            <View key={`${e.at}-${i}`} style={{ flexDirection: 'row', gap: space.md }}>
              <Text style={[font.micro, { width: 46, color: color.ink }]}>{formatHora(new Date(e.at))}</Text>
              <View style={{ flex: 1 }}>
                <Text style={font.texto}>{e.texto}</Text>
                <Text style={font.micro}>{e.autor}</Text>
              </View>
            </View>
          ))}
        </Tarjeta>

        <Tarjeta>
          <Text style={font.h3}>Lo que compraste</Text>
          <LineasPedido pedido={pedido} />
          <View style={{ height: 1, backgroundColor: color.line, marginVertical: space.xs }} />
          <Fila izquierda="Comida" derecha={formatPesos(pedido.comida)} />
          <Fila izquierda={pedido.entrega === 'retiro' ? 'Retiro (sin envío)' : 'Envío'} derecha={formatPesos(pedido.envio)} />
          {pedido.propina > 0 ? <Fila izquierda="Propina" derecha={formatPesos(pedido.propina)} /> : null}
          <Fila izquierda="Total" derecha={formatPesos(pedido.total)} negrita />
          <Text style={font.micro}>
            Pago de prueba {pedido.pago.id} · aprobado · {pedido.pago.medio}
          </Text>
        </Tarjeta>

        {caso ? (
          <Boton texto="Ver mi reclamo" icono="reclamo" ancho onPress={() => router.push(`/caso/${caso.id}`)} />
        ) : (
          <Boton
            texto="Necesito ayuda"
            icono="reclamo"
            variante="secundario"
            ancho
            ayuda="Abre un reclamo vinculado a este pedido"
            onPress={() => router.push(`/ayuda/${pedido.id}`)}
          />
        )}

        {!cerrado && state.actor === 'comercio' && sig ? (
          <Boton
            texto={`Simular: ${ETIQUETA_ESTADO[sig]}`}
            variante="secundario"
            icono="check"
            ancho
            onPress={() => dispatch({ tipo: 'AVANZAR_PEDIDO', pedidoId: pedido.id })}
          />
        ) : null}
      </ScrollView>
    </Pantalla>
  );
}
