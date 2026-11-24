import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, Tarjeta, Boton, Vacio, Fila } from '@tuki/core/src/ui/componentes';
import { InsigniaPedido, InsigniaCaso } from '@tuki/core/src/ui/pedidos';
import { font, space } from '@tuki/core/src/ui/theme';
import { useOps } from '@tuki/core/src/state/OpsProvider';
import { siguientePaso } from '@tuki/core/src/domain/operaciones';
import { formatPesos } from '@tuki/core/src/domain/money';
import { ETIQUETA_ESTADO } from '@tuki/core/src/domain/operaciones';

export default function Actividad() {
  const { state } = useOps();
  const router = useRouter();
  const enCurso = state.pedidos.filter((p) => siguientePaso(p) !== null);
  const cerrados = state.pedidos.filter((p) => siguientePaso(p) === null);
  const casosAbiertos = state.casos.filter((c) => c.estado !== 'resuelto');
  const vacio = state.pedidos.length === 0 && state.casos.length === 0;

  return (
    <Pantalla>
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: space.xxl, gap: space.lg }}>
        <Text style={font.titulo} accessibilityRole="header">Actividad</Text>
        <Text style={font.chico}>Pedidos, reservas y reclamos con su estado y la próxima acción.</Text>

        {vacio ? (
          <Vacio
            titulo="Todavía no hay operaciones"
            texto="Cuando confirmes un pedido aparece acá con su seguimiento."
            accion={<Boton texto="Pedir cena para tres" icono="comida" onPress={() => router.push('/cena')} />}
          />
        ) : null}

        {enCurso.length > 0 ? <Text style={font.h3}>En curso</Text> : null}
        {enCurso.map((p) => (
          <Tarjeta key={p.id} onPress={() => router.push(`/pedido/${p.id}`)} etiqueta={`Pedido ${p.id}`}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.sm }}>
              <Text style={[font.h3, { flex: 1 }]}>{p.localNombre}</Text>
              <Text style={font.micro}>{p.id}</Text>
            </View>
            <InsigniaPedido estado={p.estado} />
            <Fila izquierda="Total" derecha={formatPesos(p.total)} />
            <Text style={font.chico}>
              {p.entrega === 'retiro' ? 'Retiro' : 'Envío'} · próxima acción: {ETIQUETA_ESTADO[siguientePaso(p)!].toLowerCase()}
            </Text>
          </Tarjeta>
        ))}

        {casosAbiertos.length > 0 ? <Text style={font.h3}>Reclamos abiertos</Text> : null}
        {casosAbiertos.map((c) => (
          <Tarjeta key={c.id} tono="alerta" onPress={() => router.push(`/caso/${c.id}`)} etiqueta={`Reclamo ${c.id}`}>
            <InsigniaCaso estado={c.estado} />
            <Text style={font.h3}>
              Falta: {c.items.map((i) => `${i.nombre} ×${i.cantidad}`).join(', ')}
            </Text>
            <Text style={font.chico}>
              {c.operador ? `${c.operador.nombre} · próxima actualización ${c.proximaActualizacion ?? 'hoy'}` : 'Esperando atención'}
            </Text>
          </Tarjeta>
        ))}

        {cerrados.length > 0 ? <Text style={font.h3}>Anteriores</Text> : null}
        {cerrados.map((p) => (
          <Tarjeta key={p.id} onPress={() => router.push(`/pedido/${p.id}`)} etiqueta={`Pedido ${p.id}`} tono="atenuada">
            <Text style={font.h3}>{p.localNombre}</Text>
            <InsigniaPedido estado={p.estado} />
            <Fila izquierda="Total pagado" derecha={formatPesos(p.total)} />
            <Text style={font.chico}>¿Algo no llegó bien? Abrí el pedido y tocá Necesito ayuda.</Text>
          </Tarjeta>
        ))}
      </ScrollView>
    </Pantalla>
  );
}
