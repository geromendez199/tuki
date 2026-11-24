import React from 'react';
import { ScrollView, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, Tarjeta, Aviso, Insignia, Boton, Vacio } from '@tuki/core/src/ui/componentes';
import { InsigniaCaso } from '@tuki/core/src/ui/pedidos';
import { font, space } from '@tuki/core/src/ui/theme';
import { useOps } from '@tuki/core/src/state/OpsProvider';
import { ATENCION_HORARIO } from '@tuki/core/src/domain/catalog';
import { estaAbierto, proximaApertura } from '@tuki/core/src/domain/clock';

export default function Ayuda() {
  const { state, now } = useOps();
  const router = useRouter();
  const abierta = estaAbierto(ATENCION_HORARIO, now);
  const abiertos = state.casos.filter((c) => c.estado !== 'resuelto');
  const anteriores = state.casos.filter((c) => c.estado === 'resuelto');

  return (
    <Pantalla>
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: space.xxl, gap: space.lg }}>
        <Text style={font.titulo} accessibilityRole="header">Ayuda</Text>
        <Text style={font.chico}>Casos abiertos y anteriores. Cada uno vuelve a su operación.</Text>

        <Tarjeta>
          <Insignia texto={abierta ? 'Atención local · abierta' : 'Atención local · fuera de horario'} tono={abierta ? 'ok' : 'alerta'} />
          <Text style={font.chico}>Lunes a sábado de 9:00 a 21:00 (horario de prueba). Fuera de horario guardamos tu reclamo y te decimos cuándo se retoma.</Text>
          {!abierta && proximaApertura(ATENCION_HORARIO, now) ? (
            <Aviso tono="alerta" texto={`Se retoma ${proximaApertura(ATENCION_HORARIO, now)}`} />
          ) : null}
          <Text style={font.micro}>Atención y movimientos de dinero simulados en esta versión.</Text>
        </Tarjeta>

        {abiertos.length === 0 && anteriores.length === 0 ? (
          <Vacio
            titulo="No tenés casos"
            texto="Si algo falta en un pedido, abrilo desde Actividad y tocá Necesito ayuda."
            accion={<Boton texto="Ir a Actividad" variante="secundario" onPress={() => router.navigate('/actividad')} />}
          />
        ) : null}

        {abiertos.length > 0 ? <Text style={font.h3}>Abiertos</Text> : null}
        {abiertos.map((c) => (
          <Tarjeta key={c.id} tono="alerta" onPress={() => router.push(`/caso/${c.id}`)} etiqueta={`Reclamo ${c.id}`}>
            <InsigniaCaso estado={c.estado} />
            <Text style={font.h3}>Reclamo {c.id}</Text>
            <Text style={font.chico}>{c.items.map((i) => `${i.nombre} ×${i.cantidad}`).join(', ')}</Text>
          </Tarjeta>
        ))}

        {anteriores.length > 0 ? <Text style={font.h3}>Anteriores</Text> : null}
        {anteriores.map((c) => (
          <Tarjeta key={c.id} onPress={() => router.push(`/caso/${c.id}`)} etiqueta={`Reclamo ${c.id}`} tono="atenuada">
            <InsigniaCaso estado={c.estado} />
            <Text style={font.h3}>Reclamo {c.id}</Text>
          </Tarjeta>
        ))}
      </ScrollView>
    </Pantalla>
  );
}
