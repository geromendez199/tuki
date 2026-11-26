import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, Encabezado, Seccion, Grupo, Fila } from '@tuki/core/src/ui/Estructura';
import { Aviso, EstadoCarga, EstadoError, EstadoVacio } from '@tuki/core/src/ui/Estados';
import { Campana } from '@tuki/core/src/ui/Campana';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { BloqueoSesion } from '@tuki/core/src/ui/ConSesion';
import { InsigniaPedido, LineasPedido } from '@tuki/core/src/ui/pedidos';
import { tactil } from '@tuki/core/src/ui/tactil';
import { useTema } from '@tuki/core/src/ui/tema';
import { espacio, radio } from '@tuki/core/src/ui/tokens';
import { useAvanzarPedido, useCatalogo, usePausarPedidos, usePedidosLocal } from '@tuki/core/src/backend/consultas';
import { useSesion } from '@tuki/core/src/backend/sesion';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { ACCION_LOCAL, pedidoCerrado, siguientePaso } from '@tuki/core/src/domain/estados';
import { formatHora, formatRelativo } from '@tuki/core/src/domain/clock';
import { pausaActiva, textoPausa } from '@tuki/core/src/domain/horarios';
import { formatPesos } from '@tuki/core/src/domain/money';
import type { Pedido } from '@tuki/core/src/domain/types';
import { SelectorLocal, useLocal } from '../../../comercio/contexto';

export default function Cola() {
  const router = useRouter();
  const { estado } = useSesion();
  const { roles, cargandoRoles, localId, localNombre } = useLocal();
  const { data: pedidos, isLoading, error, refetch, isRefetching } = usePedidosLocal(localId);
  const pausar = usePausarPedidos();
  const miLocal = useCatalogo().data?.find((l) => l.id === localId);
  const pausado = !!miLocal && pausaActiva(miLocal.pausadoHasta);
  const enCurso = (pedidos ?? []).filter((p) => !pedidoCerrado(p)).sort((a, b) => a.creadoEn.localeCompare(b.creadoEn));
  const cerrados = (pedidos ?? []).filter((p) => pedidoCerrado(p)).slice(0, 20);

  return (
    <Pantalla conTabs refrescando={isRefetching} onRefrescar={() => refetch()}>
      <Encabezado titulo="Pedidos" bajada={localNombre ?? 'Tuki Comercio'} derecha={<Campana />} />
      <SelectorLocal />

      {pausado ? (
        <View style={{ gap: espacio[2], paddingTop: espacio[3] }}>
          <Aviso tono="alerta" titulo="Los pedidos están pausados" texto={`${textoPausa(miLocal!.pausadoHasta!)}. Los clientes no pueden pedir.`} />
          <Boton texto="Reanudar pedidos" variante="secundario" cargando={pausar.isPending} onPress={() => pausar.mutate({ local: miLocal!.id, modo: 'reanudar' })} />
        </View>
      ) : null}

      {estado.tipo !== 'lista' ? <BloqueoSesion que="los pedidos del local" /> : null}
      {estado.tipo === 'lista' && (cargandoRoles || (localId && isLoading)) ? <EstadoCarga etiqueta="Cargando pedidos" /> : null}

      {estado.tipo === 'lista' && !cargandoRoles && !localId ? (
        <EstadoVacio
          icono="llave"
          titulo="Vinculá tu local"
          texto="Pedile a Tuki el código de tu local para ver y atender sus pedidos desde acá."
          accion={
            <View style={{ gap: espacio[2] }}>
              <Boton texto="Tengo un código" ancho onPress={() => router.push('/comercio/vincular')} />
              <Boton texto="Todavía no estoy en Tuki" variante="secundario" ancho onPress={() => router.push('/comercio/alta')} />
            </View>
          }
        />
      ) : null}

      {error && !pedidos ? <EstadoError error={error} onReintentar={() => refetch()} /> : null}

      {localId && pedidos ? (
        <>
          <Seccion titulo={enCurso.length ? `Para atender · ${enCurso.length}` : 'Para atender'}>
            {enCurso.length === 0 ? (
              <EstadoVacio icono="cocina" titulo="No hay pedidos pendientes" texto="Cuando entre uno nuevo aparece acá al instante." />
            ) : (
              enCurso.map((p) => <TarjetaPedido key={p.id} pedido={p} />)
            )}
          </Seccion>

          {cerrados.length > 0 ? (
            <Seccion titulo="Entregados">
              <Grupo>
                {cerrados.map((p) => (
                  <Fila key={p.id} titulo={`${p.id} · ${formatPesos(p.total)}`} detalle={`${p.entrega === 'retiro' ? 'Retirado' : 'Entregado'} · ${formatRelativo(new Date(p.actualizadoEn))}`} />
                ))}
              </Grupo>
            </Seccion>
          ) : null}
        </>
      ) : null}

      {roles && !roles.locales.length && roles.operador ? (
        <View style={{ marginTop: espacio[4] }}>
          <Aviso texto="Tu cuenta es de Atención Tuki. Los reclamos están en la pestaña Atención." />
        </View>
      ) : null}
    </Pantalla>
  );
}

function TarjetaPedido({ pedido }: { pedido: Pedido }) {
  const { c } = useTema();
  const avanzar = useAvanzarPedido();
  const sig = siguientePaso(pedido);
  return (
    <View style={[s.tarjeta, { backgroundColor: c.superficie, borderColor: pedido.estado === 'confirmado' ? c.sobreMarcaSuave : c.linea }]}>
      <View style={s.fila}>
        <View style={{ flex: 1, gap: 2 }}>
          <Texto variante="enfasis" tabular>
            {pedido.id}
          </Texto>
          <Texto variante="nota" tono="secundario">
            Entró {formatHora(new Date(pedido.creadoEn))} · {pedido.entrega === 'retiro' ? `retira ${pedido.ventana.desde}–${pedido.ventana.hasta}` : `entregar ${pedido.ventana.desde}–${pedido.ventana.hasta}`}
          </Texto>
        </View>
        <InsigniaPedido estado={pedido.estado} />
      </View>
      <LineasPedido pedido={pedido} />
      <View style={[s.separador, { backgroundColor: c.linea }]} />
      <View style={{ gap: espacio[1] }}>
        <Texto variante="etiqueta">{pedido.entrega === 'retiro' ? 'Retira en el local' : `Envío a ${pedido.direccion ?? ''}`}</Texto>
        {pedido.entrega === 'envio' ? (
          <Texto variante="nota" tono="secundario">
            {[pedido.referencia, pedido.barrio].filter(Boolean).join(' · ')}
          </Texto>
        ) : null}
        <Texto variante="nota" tono="secundario">
          Cobrar {formatPesos(pedido.total)} en efectivo{pedido.propina > 0 ? ` (incluye ${formatPesos(pedido.propina)} de propina)` : ''}
        </Texto>
      </View>
      {avanzar.isError ? <Aviso tono="error" texto={mensajeDeError(avanzar.error)} /> : null}
      {sig ? (
        <Boton
          texto={pedido.envioPropio && sig === 'en_camino' ? 'Marcar envío en camino' : ACCION_LOCAL[sig]}
          icono="check"
          ancho
          cargando={avanzar.isPending}
          onPress={() => avanzar.mutate({ id: pedido.id, desde: pedido.estado }, { onSuccess: () => tactil.exito() })}
        />
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  tarjeta: { borderWidth: 1, borderRadius: radio.lg, padding: espacio[4], gap: espacio[3] },
  fila: { flexDirection: 'row', alignItems: 'flex-start', gap: espacio[3] },
  separador: { height: 1 },
});
