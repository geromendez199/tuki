// Notificaciones dentro de la app. Al abrir se marcan como leídas; las que eran nuevas siguen señaladas con "Nuevo" mientras mirás la lista.
import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Pantalla, BarraSuperior, Grupo, Fila } from '@tuki/core/src/ui/Estructura';
import { EstadoCarga, EstadoError, EstadoVacio, Insignia } from '@tuki/core/src/ui/Estados';
import { PuertaSesion } from '@tuki/core/src/ui/ConSesion';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useMarcarLeidas, useNotificaciones } from '@tuki/core/src/backend/consultas';
import { destinoNotificacion, sinLeer, textoCuando } from '@tuki/core/src/domain/notificaciones';
import type { IconName } from '@tuki/core/src/ui/Icon';

const ICONO: Record<string, IconName> = { pedido_nuevo: 'cocina', pedido_cancelado: 'alerta', pedido_en_camino: 'reparto', pedido_entregado: 'ok', pedido_retirado: 'ok', pedido_listo_retiro: 'retiro', cupon: 'tarifa', caso_resuelto: 'soporte' };

export default function Notificaciones() {
  const router = useRouter();
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <PuertaSesion que="tus notificaciones" barra={<BarraSuperior titulo="Notificaciones" onVolver={volver} />}>
      <Lista onVolver={volver} />
    </PuertaSesion>
  );
}

function Lista({ onVolver }: { onVolver: () => void }) {
  const router = useRouter();
  const q = useNotificaciones();
  const marcar = useMarcarLeidas();
  // Las que estaban sin leer al abrir quedan señaladas aunque ya se hayan marcado en el servidor.
  const nuevas = useRef<Set<string> | null>(null);
  if (q.data && nuevas.current === null) nuevas.current = new Set(q.data.filter((n) => n.leida_en === null).map((n) => n.id));
  useEffect(() => {
    if (q.data && sinLeer(q.data) > 0 && !marcar.isPending) marcar.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.data?.length]);
  return (
    <Pantalla barra={<BarraSuperior titulo="Notificaciones" onVolver={onVolver} />} refrescando={q.isRefetching} onRefrescar={() => q.refetch()}>
      {q.isLoading ? <EstadoCarga etiqueta="Cargando notificaciones" /> : null}
      {q.error && !q.data ? <EstadoError error={q.error} onReintentar={() => q.refetch()} /> : null}
      {q.data && q.data.length === 0 ? <EstadoVacio icono="info" titulo="No tenés notificaciones" texto="Te avisamos acá cuando avance un pedido, resolvamos un reclamo o tengas un cupón nuevo." /> : null}
      {q.data && q.data.length > 0 ? (
        <View style={{ gap: espacio[3], paddingTop: espacio[4] }}>
          <Grupo>
            {q.data.map((n) => (
              <Fila
                key={n.id}
                icono={ICONO[n.tipo] ?? 'info'}
                titulo={n.titulo}
                detalle={[n.texto, textoCuando(n.creada_en)].filter(Boolean).join(' · ')}
                derecha={nuevas.current?.has(n.id) ? <Insignia texto="Nuevo" tono="marca" /> : undefined}
                onPress={() => router.push(destinoNotificacion(n) as Href)}
                etiquetaAccesible={`${nuevas.current?.has(n.id) ? 'Nueva. ' : ''}${n.titulo}. ${n.texto ?? ''} ${textoCuando(n.creada_en)}`}
              />
            ))}
          </Grupo>
          <Texto variante="nota" tono="terciario">Solo te avisamos acá, dentro de Tuki. Se guardan 60 días.</Texto>
        </View>
      ) : null}
    </Pantalla>
  );
}
