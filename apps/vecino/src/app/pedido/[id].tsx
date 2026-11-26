import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pantalla, BarraSuperior, Seccion, Grupo, Fila, Pie } from '@tuki/core/src/ui/Estructura';
import { Aviso, EstadoCarga, EstadoError, LineaTiempo, ProgresoPasos } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { PuertaSesion } from '@tuki/core/src/ui/ConSesion';
import { LineasPedido, ResumenImportes } from '@tuki/core/src/ui/pedidos';
import { Calificar } from '@tuki/core/src/ui/Calificar';
import { useTema } from '@tuki/core/src/ui/tema';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useCatalogo, useCodigoEntrega, useMisCasos, usePedido, useProductos } from '@tuki/core/src/backend/consultas';
import { useCarrito } from '@tuki/core/src/state/carrito';
import { lineasParaRepetir } from '@tuki/core/src/domain/repetir';
import type { CartLine } from '@tuki/core/src/domain/types';
import { ETIQUETA_ESTADO, pasosPedido, pedidoCancelado, pedidoCerrado, pedidoEntregado } from '@tuki/core/src/domain/estados';
import { formatRelativo } from '@tuki/core/src/domain/clock';

export default function PedidoPantalla() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/actividad'));
  return (
    <PuertaSesion que="tus pedidos" barra={<BarraSuperior titulo="Tu pedido" onVolver={volver} />}>
      <Detalle id={id} />
    </PuertaSesion>
  );
}

function Detalle({ id }: { id: string }) {
  const router = useRouter();
  const { c } = useTema();
  const { data: pedido, isLoading, error, refetch, isRefetching } = usePedido(id);
  const codigoEntrega = useCodigoEntrega(id, !!pedido && pedido.entrega === 'envio' && !pedido.envioPropio && ['preparacion', 'listo_reparto', 'en_camino'].includes(pedido.estado));
  const { data: casos } = useMisCasos();
  const { data: locales } = useCatalogo();
  const { elegir } = useCarrito();
  // Para repetir: solo los productos de este pedido (disponibilidad y precio vigentes).
  const productosPedido = useProductos((pedido?.lineas ?? []).map((l) => l.itemId));
  const [repetirPendiente, setRepetirPendiente] = useState<{ lineas: CartLine[]; faltantes: string[] } | null>(null);
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/actividad'));

  if (isLoading || (!pedido && !error)) {
    return (
      <Pantalla barra={<BarraSuperior titulo="Tu pedido" onVolver={volver} />}>
        <EstadoCarga />
      </Pantalla>
    );
  }
  if (!pedido) {
    return (
      <Pantalla barra={<BarraSuperior titulo="Tu pedido" onVolver={volver} />}>
        <EstadoError error={error} onReintentar={() => refetch()} />
      </Pantalla>
    );
  }

  const pasos = pasosPedido(pedido.entrega);
  const cerrado = pedidoCerrado(pedido);
  const cancelado = pedidoCancelado(pedido);
  const entregado = pedidoEntregado(pedido);
  const caso = casos?.find((x) => x.pedidoId === pedido.id && x.estado !== 'resuelto') ?? casos?.find((x) => x.pedidoId === pedido.id);

  return (
    <Pantalla
      barra={<BarraSuperior titulo={pedido.localNombre} subtitulo={`Pedido ${pedido.id}`} onVolver={volver} />}
      refrescando={isRefetching}
      onRefrescar={() => refetch()}
      pie={
        <Pie>
          {repetirPendiente ? (
            <Aviso
              tono="alerta"
              texto={
                repetirPendiente.lineas.length > 0
                  ? `Ya no están disponibles: ${repetirPendiente.faltantes.join(', ')}. Podés seguir con el resto.`
                  : `Ninguno de estos productos está disponible ahora: ${repetirPendiente.faltantes.join(', ')}.`
              }
            />
          ) : null}
          {cerrado && locales?.some((l) => l.id === pedido.localId) && !(repetirPendiente && repetirPendiente.lineas.length === 0) ? (
            <Boton
              texto={repetirPendiente ? 'Seguir con lo disponible' : 'Repetir este pedido'}
              icono="reiniciar"
              variante="secundario"
              ancho
              onPress={() => {
                const local = locales!.find((l) => l.id === pedido.localId)!;
                const r = repetirPendiente ?? lineasParaRepetir(pedido.lineas, productosPedido.data ?? []);
                if (!repetirPendiente && r.faltantes.length > 0) {
                  setRepetirPendiente(r);
                  return;
                }
                // Los precios se recalculan en el servidor al confirmar; acá solo vuelven productos y cantidades.
                elegir({ localId: local.id, lineas: r.lineas, entrega: pedido.entrega, barrio: pedido.barrio, direccion: pedido.direccion ?? '', referencia: pedido.referencia ?? '', propina: 0 });
                router.push('/carrito');
              }}
            />
          ) : null}
          {caso ? (
            <Boton texto="Ver mi reclamo" icono="reclamo" ancho onPress={() => router.push(`/caso/${caso.id}`)} />
          ) : entregado ? (
            <Boton texto="Falta algo o llegó mal" icono="reclamo" variante="secundario" ancho onPress={() => router.push(`/ayuda/${pedido.id}`)} />
          ) : null}
        </Pie>
      }
    >
      <View style={{ paddingTop: espacio[6], gap: espacio[3] }} accessibilityLiveRegion="polite">
        <Texto variante="display">{(pedido.envioPropio && pedido.estado === 'listo_reparto' ? 'Listo para el envío del comercio' : ETIQUETA_ESTADO[pedido.estado])}</Texto>
        {!cancelado ? <ProgresoPasos total={pasos.length} actual={Math.max(0, pasos.indexOf(pedido.estado))} etiqueta={`Paso ${pasos.indexOf(pedido.estado) + 1} de ${pasos.length}`} /> : null}
        {!cerrado ? (
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: espacio[2], flexWrap: 'wrap' }}>
            <Texto variante="cuerpo" tono="secundario">
              {pedido.entrega === 'retiro' ? 'Listo para retirar entre las' : 'Llega entre las'}
            </Texto>
            <View>
              <View style={{ position: 'absolute', left: -3, right: -3, bottom: 2, height: '45%', backgroundColor: c.resaltado, borderRadius: 3 }} />
              <Texto variante="enfasis" tabular>
                {pedido.ventana.desde} y {pedido.ventana.hasta}
              </Texto>
            </View>
          </View>
        ) : cancelado ? (
          <Texto variante="cuerpo" tono="secundario">
            No se cobró nada. Podés pedir de nuevo cuando quieras · {formatRelativo(new Date(pedido.actualizadoEn))}
          </Texto>
        ) : (
          <Texto variante="cuerpo" tono="secundario">
            {pedido.entrega === 'retiro' ? 'Lo retiraste' : 'Te lo entregaron'} · {formatRelativo(new Date(pedido.actualizadoEn))}
          </Texto>
        )}
      </View>

      {pedido.estado === 'listo_reparto' ? (
        <View style={{ marginTop: espacio[4] }}>
          <Aviso texto="El local ya lo tiene listo y está esperando que salga el reparto." />
        </View>
      ) : null}

      {pedidoEntregado(pedido) ? <Calificar pedido={pedido} /> : null}

      {!pedido.envioPropio && codigoEntrega.data ? (
        <Seccion titulo="Código de entrega">
          <Grupo>
            <View style={{ padding: espacio[4], gap: espacio[2] }} accessible accessibilityLabel={`Código de entrega: ${codigoEntrega.data.split('').join(' ')}`}>
              <Texto variante="display" tabular>{codigoEntrega.data}</Texto>
              <Texto variante="cuerpo" tono="secundario">Dáselo al repartidor solo cuando tengas tu pedido en la mano.</Texto>
            </View>
          </Grupo>
        </Seccion>
      ) : null}

      <Seccion titulo={pedido.entrega === 'retiro' ? 'Dónde retirar' : 'Dónde llega'}>
        <Grupo>
          {pedido.entrega === 'retiro' ? (
            <Fila icono="retiro" titulo={pedido.puntoRetiro} detalle="Pagás en efectivo al retirar" />
          ) : (
            <Fila icono="lugar" titulo={pedido.direccion ?? pedido.barrio} detalle={[pedido.referencia, pedido.barrio].filter(Boolean).join(' · ')} />
          )}
          <Fila
            icono="pago"
            titulo={cancelado ? 'No se cobró nada' : pedido.pago.estado === 'cobrado' ? 'Pagado en efectivo' : 'Pago en efectivo pendiente'}
            detalle={`Comprobante ${pedido.pago.id}`}
          />
        </Grupo>
      </Seccion>

      <Seccion titulo="Lo que pediste">
        <LineasPedido pedido={pedido} />
        <View style={{ marginTop: espacio[2] }}>
          <ResumenImportes pedido={pedido} />
        </View>
      </Seccion>

      <Seccion titulo="Historial">
        <LineaTiempo eventos={pedido.eventos} />
      </Seccion>

      {!cerrado && !caso ? (
        <Texto variante="nota" tono="terciario" style={{ marginTop: espacio[2] }}>
          Si cuando llega falta algo, desde acá vas a poder reclamarlo.
        </Texto>
      ) : null}
    </Pantalla>
  );
}
