import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, Encabezado, Seccion, Grupo, Fila } from '@tuki/core/src/ui/Estructura';
import { Segmentado } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoCarga, EstadoVacio, Insignia } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { BloqueoSesion } from '@tuki/core/src/ui/ConSesion';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useEntregasDisponibles, useFijarDisponible, useMiRepartidor, useMisEntregas, useTomarEntrega } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { useSesion } from '@tuki/core/src/backend/sesion';
import { formatPesos } from '@tuki/core/src/domain/money';
import { formatRelativo } from '@tuki/core/src/domain/clock';
import { entregaActiva, textoEstadoEntrega } from '@tuki/core/src/domain/reparto';
import { useCompartirUbicacion } from '@tuki/core/src/state/ubicacion';

export default function Entregas() {
  const router = useRouter();
  const { estado } = useSesion();
  const rep = useMiRepartidor();
  const aprobado = rep.data?.estado === 'aprobado';
  const disponible = aprobado && rep.data?.disponible === true;
  const fijar = useFijarDisponible();
  const mias = useMisEntregas(aprobado);
  const ofertas = useEntregasDisponibles(disponible);
  const tomar = useTomarEntrega();
  const activas = (mias.data ?? []).filter((e) => entregaActiva(e.estado));
  const hoy = new Date().toDateString();
  const ubicacion = useCompartirUbicacion(aprobado && (disponible || activas.length > 0));
  const entregadasHoy = (mias.data ?? []).filter((e) => e.estado === 'entregado' && new Date(e.actualizadoEn).toDateString() === hoy).length;

  return (
    <Pantalla conTabs refrescando={ofertas.isRefetching || mias.isRefetching} onRefrescar={() => { ofertas.refetch(); mias.refetch(); }}>
      <Encabezado titulo="Entregas" bajada="Tomá pedidos de los comercios y llevalos a los vecinos." />
      {estado.tipo !== 'lista' ? <BloqueoSesion que="tus entregas" /> : null}
      {rep.isLoading ? <EstadoCarga filas={2} etiqueta="Cargando tu cuenta de repartidor" /> : null}

      {rep.data === null ? (
        <EstadoVacio icono="reparto" titulo="Todavía no sos repartidor" texto="Mandá tu solicitud con tus datos y tu vehículo. La revisamos a mano antes de habilitarte." accion={<Boton texto="Quiero repartir" ancho onPress={() => router.push('/repartidor/cuenta')} />} />
      ) : null}
      {rep.data && rep.data.estado !== 'aprobado' ? (
        <Aviso
          tono={rep.data.estado === 'pendiente' ? 'info' : 'alerta'}
          titulo={rep.data.estado === 'pendiente' ? 'Solicitud en revisión' : rep.data.estado === 'rechazado' ? 'Solicitud rechazada' : 'Cuenta suspendida'}
          texto={rep.data.estado === 'pendiente' ? 'Te avisamos acá cuando Atención la apruebe.' : rep.data.motivo ?? 'Escribinos desde Ayuda para saber más.'}
        />
      ) : null}

      {aprobado ? (
        <View style={{ gap: espacio[3], paddingTop: espacio[4] }}>
          <Segmentado
            etiqueta="Disponibilidad"
            valor={disponible ? 'si' : 'no'}
            onCambio={(v) => fijar.mutate(v === 'si')}
            opciones={[
              { valor: 'si', texto: 'Disponible' },
              { valor: 'no', texto: 'No disponible' },
            ]}
          />
          {fijar.isError ? <Aviso tono="error" texto={mensajeDeError(fijar.error)} /> : null}
          <Texto variante="nota" tono="secundario">
            {disponible ? 'Ves los pedidos para retirar. Se actualizan solos cada 30 segundos.' : 'No recibís pedidos mientras no estés disponible.'}
            {entregadasHoy > 0 ? ` Hoy entregaste ${entregadasHoy}.` : ''}
          </Texto>
          {ubicacion.estado !== 'no_soportada' ? (
            <View style={{ gap: espacio[2], paddingTop: espacio[2] }}>
              <Segmentado
                etiqueta="Compartir mi ubicación con Atención"
                valor={ubicacion.quiere ? 'si' : 'no'}
                onCambio={(v) => ubicacion.cambiar(v === 'si')}
                opciones={[
                  { valor: 'si', texto: 'Compartir ubicación' },
                  { valor: 'no', texto: 'No compartir' },
                ]}
              />
              <Texto variante="nota" tono="secundario">
                {ubicacion.estado === 'compartiendo' ? 'Atención ve tu posición mientras estés disponible o con una entrega. Apagala cuando quieras.'
                  : ubicacion.estado === 'activando' ? 'Buscando tu ubicación…'
                  : ubicacion.estado === 'denegada' ? 'El navegador no nos dejó usar tu ubicación. Habilitala en los permisos del sitio y volvé a intentar.'
                  : ubicacion.estado === 'error' ? 'No pudimos enviar tu ubicación. Lo reintentamos solos.'
                  : 'Opcional. Ayuda a Atención a asignarte pedidos cercanos y a asistirte si hay un problema. Solo se comparte mientras estés disponible o con una entrega.'}
              </Texto>
            </View>
          ) : null}
        </View>
      ) : null}

      {activas.length > 0 ? (
        <Seccion titulo="En curso">
          <Grupo>
            {activas.map((e) => (
              <Fila key={e.id} icono="reparto" titulo={e.local.nombre} detalle={`${textoEstadoEntrega(e.estado)} · ${e.barrio}`} destacado onPress={() => router.push(`/repartidor/entrega/${e.id}`)} />
            ))}
          </Grupo>
        </Seccion>
      ) : null}

      {disponible ? (
        <Seccion titulo="Para retirar">
          {ofertas.isLoading ? <EstadoCarga filas={2} etiqueta="Buscando pedidos" /> : null}
          {tomar.isError ? <Aviso tono="error" texto={mensajeDeError(tomar.error)} /> : null}
          {ofertas.data && ofertas.data.length === 0 ? (
            <EstadoVacio icono="reloj" titulo="No hay pedidos para retirar" texto="Quedate disponible: cuando un comercio prepare un envío, aparece acá." />
          ) : null}
          {(ofertas.data ?? []).map((o) => (
            <View key={o.pedidoId} style={{ gap: espacio[2], paddingVertical: espacio[3] }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio[2] }}>
                <Texto variante="enfasis" style={{ flex: 1 }}>{o.localNombre}</Texto>
                <Insignia texto={o.estado === 'listo_reparto' ? 'Listo' : 'Preparando'} tono={o.estado === 'listo_reparto' ? 'ok' : 'neutro'} />
              </View>
              <Texto variante="nota" tono="secundario">
                Retiro: {o.retiro || 'en el local'} · Destino: {o.barrioDestino} · Envío {formatPesos(o.envio)} · {formatRelativo(new Date(o.creadoEn))}
              </Texto>
              <Boton
                texto="Tomar esta entrega"
                icono="reparto"
                cargando={tomar.isPending && tomar.variables === o.pedidoId}
                onPress={() => tomar.mutate(o.pedidoId, { onSuccess: () => router.push(`/repartidor/entrega/${o.pedidoId}`) })}
              />
            </View>
          ))}
        </Seccion>
      ) : null}
    </Pantalla>
  );
}
