import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pantalla, Encabezado, Tarjeta, Boton, Fila, Aviso, Vacio, Insignia } from '@tuki/core/src/ui/componentes';
import { InsigniaCaso } from '@tuki/core/src/ui/pedidos';
import { font, space, color } from '@tuki/core/src/ui/theme';
import { useOps } from '@tuki/core/src/state/OpsProvider';
import { formatPesos } from '@tuki/core/src/domain/money';
import { formatHora } from '@tuki/core/src/domain/clock';
import { ATENCION_HORARIO } from '@tuki/core/src/domain/catalog';
import { estaAbierto, proximaApertura } from '@tuki/core/src/domain/clock';

export default function Caso() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { state, dispatch, now } = useOps();
  const caso = state.casos.find((c) => c.id === id);
  const pedido = caso ? state.pedidos.find((p) => p.id === caso.pedidoId) : undefined;

  if (!caso || !pedido) {
    return (
      <Pantalla>
        <Encabezado titulo="Reclamo no encontrado" onVolver={() => router.back()} />
        <View style={{ padding: space.lg }}>
          <Vacio titulo="No encontramos ese reclamo" texto="Revisá Ayuda para ver tus casos." />
        </View>
      </Pantalla>
    );
  }

  const monto = caso.items.reduce((a, i) => a + i.subtotal, 0);
  const atencion = state.actor === 'atencion';
  const abierto = estaAbierto(ATENCION_HORARIO, now);
  const prox = proximaApertura(ATENCION_HORARIO, now);

  const accionAtencion = (() => {
    switch (caso.estado) {
      case 'abierto':
        return { texto: 'Tomar caso', accion: { tipo: 'TOMAR_CASO' as const, casoId: caso.id } };
      case 'en_atencion':
        return caso.solucion ? null : { texto: `Aplicar ${caso.solicitud === 'reposicion' ? 'la reposición' : `el reintegro de ${formatPesos(monto)}`} autorizado`, accion: { tipo: 'APLICAR_SOLUCION' as const, casoId: caso.id } };
      case 'reposicion_prometida':
        return { texto: 'Registrar reposición entregada', accion: { tipo: 'CONFIRMAR_REPOSICION' as const, casoId: caso.id } };
      case 'reintegro_solicitado':
        return { texto: 'Registrar reintegro acreditado', accion: { tipo: 'ACREDITAR_REINTEGRO' as const, casoId: caso.id } };
      default:
        return null;
    }
  })();

  return (
    <Pantalla bordes={['top', 'bottom']}>
      <Encabezado titulo={`Reclamo ${caso.id}`} subtitulo={`${pedido.localNombre} · pedido ${pedido.id}`} onVolver={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: space.xxl, gap: space.lg }}>
        <Tarjeta tono={caso.estado === 'resuelto' ? 'normal' : 'alerta'}>
          <InsigniaCaso estado={caso.estado} />
          <Text style={font.h2}>Falta: {caso.items.map((i) => `${i.cantidad} × ${i.nombre}`).join(', ')}</Text>
          {caso.explicacion ? <Text style={font.chico}>«{caso.explicacion}»</Text> : null}
          <Fila izquierda="Importe reclamado" derecha={formatPesos(monto)} negrita />
        </Tarjeta>

        <Tarjeta>
          <Text style={font.h3}>Qué se acordó</Text>
          {caso.solicitud === 'reposicion' && !caso.solucion ? (
            <Text style={font.texto}>Pediste la reposición. Esperando que Atención la confirme.</Text>
          ) : null}
          {caso.solicitud === 'reposicion' && caso.solucion ? (
            <Text style={font.texto}>
              {caso.estado === 'resuelto' ? 'Reposición entregada.' : 'Reposición prometida. Queda abierta hasta la entrega.'}
            </Text>
          ) : null}
          {caso.solicitud === 'reintegro' || caso.solucion?.tipo === 'reintegro' ? (
            <>
              <Text style={font.texto}>Reintegro de {formatPesos(monto)} al medio de pago de prueba.</Text>
              <Text style={font.micro}>Asociado al pago {pedido.pago.id}</Text>
              {caso.solucion?.acreditadoEn ? (
                <Insignia texto={`Devuelto · ${formatHora(new Date(caso.solucion.acreditadoEn))}`} tono="ok" />
              ) : (
                <Text style={font.chico}>Pendiente hasta que se registre el importe devuelto.</Text>
              )}
            </>
          ) : null}
        </Tarjeta>

        <Tarjeta>
          <Text style={font.h3}>Quién lo atiende</Text>
          {caso.operador ? (
            <>
              <Text style={font.texto}>{caso.operador.nombre}</Text>
              <Text style={font.micro}>{caso.operador.rol}</Text>
              <Text style={font.chico}>Próxima actualización: {caso.proximaActualizacion ?? 'en breve'}</Text>
            </>
          ) : (
            <Text style={font.chico}>Todavía nadie lo tomó. {abierto ? 'Lo vemos enseguida.' : prox ? `Se retoma ${prox}.` : ''}</Text>
          )}
          {!abierto ? <Aviso tono="alerta" texto={`Fuera de horario: el reclamo quedó guardado. Se retoma ${prox ?? 'en la próxima apertura'}.`} /> : null}
        </Tarjeta>

        <Text style={font.h3} accessibilityRole="header">Historial</Text>
        <Tarjeta tono="atenuada" estilo={{ gap: space.md }}>
          {caso.eventos.map((e, i) => (
            <View key={`${e.at}-${i}`} style={{ flexDirection: 'row', gap: space.md }}>
              <Text style={[font.micro, { width: 46, color: color.ink }]}>{formatHora(new Date(e.at))}</Text>
              <View style={{ flex: 1 }}>
                <Text style={font.texto}>{e.texto}</Text>
                <Text style={font.micro}>{e.autor}</Text>
              </View>
            </View>
          ))}
        </Tarjeta>

        {atencion && accionAtencion ? (
          <>
            <Aviso tono="alerta" texto="Vista de atención Tuki (simulada). Las devoluciones son de prueba." />
            <Boton
              texto={accionAtencion.texto}
              icono="check"
              ancho
              onPress={() => dispatch(accionAtencion.accion)}
            />
          </>
        ) : null}

        {!atencion && caso.estado === 'resuelto' ? (
          <Boton
            texto="Sigo con el problema"
            icono="reclamo"
            variante="secundario"
            ancho
            ayuda="Reabre este mismo caso con su historial"
            onPress={() => dispatch({ tipo: 'REABRIR_CASO', casoId: caso.id })}
          />
        ) : null}

        <Boton texto="Ver el pedido" variante="fantasma" ancho onPress={() => router.push(`/pedido/${pedido.id}`)} />
      </ScrollView>
    </Pantalla>
  );
}
