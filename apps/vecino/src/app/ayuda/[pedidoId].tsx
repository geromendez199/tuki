import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pantalla, Encabezado, Tarjeta, Contador, Boton, Campo, Aviso, Vacio, Fila } from '@tuki/core/src/ui/componentes';
import { font, space, color } from '@tuki/core/src/ui/theme';
import { useOps } from '@tuki/core/src/state/OpsProvider';
import { ATENCION_HORARIO } from '@tuki/core/src/domain/catalog';
import { estaAbierto, proximaApertura } from '@tuki/core/src/domain/clock';
import { formatPesos } from '@tuki/core/src/domain/money';
import type { TipoSolucion } from '@tuki/core/src/domain/types';

export default function AyudaPedido() {
  const { pedidoId } = useLocalSearchParams<{ pedidoId: string }>();
  const router = useRouter();
  const { state, dispatch, now } = useOps();
  const pedido = state.pedidos.find((p) => p.id === pedidoId);
  const abierto = estaAbierto(ATENCION_HORARIO, now);
  const prox = proximaApertura(ATENCION_HORARIO, now);

  const [faltantes, setFaltantes] = useState<Record<string, number>>({});
  const [solicitud, setSolicitud] = useState<TipoSolucion>('reposicion');
  const [explicacion, setExplicacion] = useState('');
  const [enviado, setEnviado] = useState(false);

  const casoAbierto = state.casos.find((c) => c.pedidoId === pedidoId && c.estado !== 'resuelto');

  // Tras enviar, se abre el mismo caso que queda guardado (o el existente).
  useEffect(() => {
    if (!enviado) return;
    const c = state.casos.find((x) => x.pedidoId === pedidoId && x.estado !== 'resuelto');
    if (c) router.replace(`/caso/${c.id}`);
  }, [enviado, state.casos, pedidoId, router]);

  if (!pedido) {
    return (
      <Pantalla>
        <Encabezado titulo="Pedido no encontrado" onVolver={() => router.back()} />
        <View style={{ padding: space.lg }}>
          <Vacio titulo="No encontramos ese pedido" texto="Revisá Actividad." />
        </View>
      </Pantalla>
    );
  }

  const seleccion = pedido.lineas
    .map((l) => ({ l, cantidad: Math.min(l.cantidad, faltantes[l.itemId] ?? 0) }))
    .filter((x) => x.cantidad > 0);
  const montoReintegro = seleccion.reduce((a, x) => a + x.l.precio * x.cantidad, 0);
  const puedeEnviar = seleccion.length > 0 && !enviado && !casoAbierto;

  const enviar = () => {
    if (!puedeEnviar) return;
    setEnviado(true);
    dispatch({
      tipo: 'ABRIR_CASO',
      pedidoId: pedido.id,
      faltantes: seleccion.map((x) => ({ itemId: x.l.itemId, cantidad: x.cantidad })),
      solicitud,
      explicacion,
    });
  };

  return (
    <Pantalla bordes={['top', 'bottom']}>
      <Encabezado titulo="Necesito ayuda" subtitulo={`Pedido ${pedido.id} · ${pedido.localNombre}`} onVolver={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: space.xxl, gap: space.lg }} keyboardShouldPersistTaps="handled">
        {casoAbierto ? (
          <Aviso
            tono="alerta"
            texto={`Ya hay un reclamo abierto para este pedido (${casoAbierto.id}). Lo seguís desde ahí.`}
          />
        ) : null}

        <Text style={font.h2} accessibilityRole="header">¿Qué faltó?</Text>
        <Text style={font.chico}>Marcá el producto y la cantidad que no llegó.</Text>
        {pedido.lineas.map((l) => {
          const cant = faltantes[l.itemId] ?? 0;
          return (
            <Tarjeta key={l.itemId}>
              <Text style={font.h3}>{l.nombre}</Text>
              <Text style={font.chico}>Pagaste {l.cantidad} × {formatPesos(l.precio)}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: space.sm }}>
                <Contador
                  etiqueta={`faltante ${l.nombre}`}
                  valor={cant}
                  min={0}
                  max={l.cantidad}
                  onChange={(n) => setFaltantes((prev) => ({ ...prev, [l.itemId]: n }))}
                />
                <Text style={font.h3}>{formatPesos(l.precio * cant)}</Text>
              </View>
            </Tarjeta>
          );
        })}

        <Campo
          etiqueta="Explicación corta (opcional)"
          valor={explicacion}
          onChangeText={setExplicacion}
          placeholder="Ej.: llegó la pizza y no la tarta"
          multilinea
        />

        <Text style={font.h2} accessibilityRole="header">¿Qué querés que hagamos?</Text>
        <Tarjeta
          onPress={() => setSolicitud('reposicion')}
          etiqueta="Pedir la reposición"
          estilo={solicitud === 'reposicion' ? { borderColor: color.brand, borderWidth: 2 } : undefined}
        >
          <Text style={font.h3}>Pedir la reposición</Text>
          <Text style={font.chico}>Te llevamos lo que falta. Queda abierta hasta la entrega.</Text>
        </Tarjeta>
        <Tarjeta
          onPress={() => setSolicitud('reintegro')}
          etiqueta={`Reintegro de ${formatPesos(montoReintegro)}`}
          estilo={solicitud === 'reintegro' ? { borderColor: color.brand, borderWidth: 2 } : undefined}
        >
          <Text style={font.h3}>Reintegro {seleccion.length ? formatPesos(montoReintegro) : ''}</Text>
          <Text style={font.chico}>Se devuelve al medio de pago de prueba y queda asociado al pago original.</Text>
        </Tarjeta>

        <Tarjeta tono="atenuada">
          <Fila izquierda="Faltante" derecha={seleccion.length ? formatPesos(montoReintegro) : '—'} />
          <Text style={font.chico}>
            Atención local: lunes a sábado de 9:00 a 21:00.{' '}
            {abierto ? 'Está abierta ahora.' : prox ? `Ahora está fuera de horario: guardamos el reclamo y se retoma ${prox}.` : 'Fuera de horario guardamos el reclamo.'}
          </Text>
        </Tarjeta>

        <Boton
          texto={enviado ? 'Guardando reclamo…' : 'Enviar reclamo'}
          icono="check"
          ancho
          deshabilitado={!puedeEnviar}
          onPress={enviar}
          ayuda="Abre el reclamo vinculado a este pedido"
        />
        <Aviso texto="Atención y devoluciones simuladas en esta versión." />
      </ScrollView>
    </Pantalla>
  );
}
