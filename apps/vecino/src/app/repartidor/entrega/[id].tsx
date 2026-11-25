import { Linking, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Campo } from '@tuki/core/src/ui/Controles';
import { Pantalla, BarraSuperior, Seccion, Grupo, Fila, Pie } from '@tuki/core/src/ui/Estructura';
import { Aviso, EstadoCarga, EstadoVacio } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useAvanzarEntrega, useEntregarConCodigo, useLiberarEntrega, useMisEntregas } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { formatPesos } from '@tuki/core/src/domain/money';
import { accionEntrega, codigoValido, enlaceNavegacion, mensajeCodigoIncorrecto, puedeLiberar, soloDigitos, textoEstadoEntrega } from '@tuki/core/src/domain/reparto';

export default function DetalleEntrega() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const mias = useMisEntregas(true);
  const avanzar = useAvanzarEntrega();
  const liberar = useLiberarEntrega();
  const confirmar = useEntregarConCodigo();
  const [codigo, setCodigo] = useState('');
  const [rechazo, setRechazo] = useState<string | null>(null);
  const [bloqueado, setBloqueado] = useState(false);
  const e = mias.data?.find((x) => x.id === id);
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/repartidor'));
  const barra = <BarraSuperior titulo={e ? e.local.nombre : 'Entrega'} subtitulo={e ? `Pedido ${e.id}` : undefined} onVolver={volver} />;

  if (mias.isLoading) return <Pantalla barra={barra}><EstadoCarga /></Pantalla>;
  if (!e) {
    return (
      <Pantalla barra={barra}>
        <EstadoVacio icono="reparto" titulo="Esta entrega no está a tu nombre" texto="Puede que la hayas liberado o que la haya tomado otra persona." accion={<Boton texto="Ver entregas" ancho onPress={() => router.replace('/repartidor')} />} />
      </Pantalla>
    );
  }
  const accion = accionEntrega(e.estado);
  const pideCodigo = e.estado === 'en_camino';
  const enviarCodigo = () =>
    confirmar.mutate(
      { id: e.id, codigo: codigo.trim() },
      {
        onSuccess: (r) => {
          if (r.ok) return;
          setCodigo('');
          setBloqueado(r.bloqueado);
          setRechazo(mensajeCodigoIncorrecto(r.restantes, r.bloqueado));
        },
      },
    );

  return (
    <Pantalla
      barra={barra}
      refrescando={mias.isRefetching}
      onRefrescar={() => mias.refetch()}
      pie={
        accion || puedeLiberar(e.estado) ? (
          <Pie>
            {confirmar.isError ? <Aviso tono="error" texto={mensajeDeError(confirmar.error)} /> : null}
            {rechazo && pideCodigo ? <Aviso tono="error" texto={rechazo} /> : null}
            {avanzar.isError ? <Aviso tono="error" texto={mensajeDeError(avanzar.error)} /> : null}
            {liberar.isError ? <Aviso tono="error" texto={mensajeDeError(liberar.error)} /> : null}
            {pideCodigo ? (
              <Boton texto="Confirmar entrega" ancho cargando={confirmar.isPending} deshabilitado={!codigoValido(codigo) || bloqueado} onPress={enviarCodigo} />
            ) : accion ? <Boton texto={accion.texto} ancho cargando={avanzar.isPending} onPress={() => avanzar.mutate({ id: e.id, desde: accion.desde })} /> : null}
            {puedeLiberar(e.estado) ? (
              <Boton texto="Liberar entrega" variante="fantasma" ancho cargando={liberar.isPending} onPress={() => liberar.mutate(e.id, { onSuccess: () => router.replace('/repartidor') })} />
            ) : null}
          </Pie>
        ) : undefined
      }
    >
      <View style={{ paddingTop: espacio[5], gap: espacio[2] }} accessibilityLiveRegion="polite">
        <Texto variante="display">{textoEstadoEntrega(e.estado)}</Texto>
        {e.estado === 'preparacion' ? <Texto variante="cuerpo" tono="secundario">Esperá a que el comercio lo marque listo antes de retirarlo.</Texto> : null}
      </View>

      <Seccion titulo="Retiro">
        <Grupo>
          <Fila icono="tienda" titulo={e.local.nombre} detalle={e.local.retiro || 'En el local'} />
        </Grupo>
        {e.local.lat !== null && e.local.lng !== null ? (
          <Boton texto="Cómo llegar al comercio" icono="lugar" variante="secundario" onPress={() => Linking.openURL(enlaceNavegacion({ lat: e.local.lat, lng: e.local.lng }))} />
        ) : null}
      </Seccion>

      {pideCodigo ? (
        <Seccion titulo="Código de entrega">
          <Campo
            etiqueta="Código del cliente (4 dígitos)"
            ayuda="Pedíselo al cliente cuando le entregues el pedido. Lo ve en su pantalla."
            valor={codigo}
            onCambio={(t) => setCodigo(soloDigitos(t))}
            teclado="numeric"
            maxLength={4}
            autoComplete="off"
            onEnviar={() => codigoValido(codigo) && !bloqueado && enviarCodigo()}
            testID="codigo-entrega"
          />
        </Seccion>
      ) : null}

      <Seccion titulo="Entrega">
        <Grupo>
          <Fila icono="lugar" titulo={e.direccion ?? 'Sin dirección'} detalle={[e.barrio, e.referencia].filter(Boolean).join(' · ')} />
          <Fila icono="pago" titulo={`Cobrar ${formatPesos(e.total)} en efectivo`} detalle={e.pagoEstado === 'cobrado' ? 'Cobrado' : `Incluye envío de ${formatPesos(e.envio)}`} />
        </Grupo>
        {e.direccion ? (
          <Boton texto="Cómo llegar al cliente" icono="lugar" variante="secundario" onPress={() => Linking.openURL(enlaceNavegacion(e.direccion!))} />
        ) : null}
      </Seccion>
      <Texto variante="nota" tono="terciario">
        La navegación abre Google Maps. Tuki no sigue tu ubicación.
      </Texto>
    </Pantalla>
  );
}
