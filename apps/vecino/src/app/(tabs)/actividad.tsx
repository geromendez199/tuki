import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, Encabezado, Seccion, Grupo, Fila } from '@tuki/core/src/ui/Estructura';
import { EstadoCarga, EstadoError, EstadoVacio } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { BloqueoSesion } from '@tuki/core/src/ui/ConSesion';
import { InsigniaPedido } from '@tuki/core/src/ui/pedidos';
import { useCancelarTurno, useMisPedidos, useMisTurnos } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { Aviso } from '@tuki/core/src/ui/Estados';
import { useSesion } from '@tuki/core/src/backend/sesion';
import { useCarrito } from '@tuki/core/src/state/carrito';
import { pedidoCerrado } from '@tuki/core/src/domain/estados';
import { formatRelativo } from '@tuki/core/src/domain/clock';
import { formatPesos } from '@tuki/core/src/domain/money';

const ZONA = 'America/Argentina/Buenos_Aires';
const fTurno = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: ZONA });

export default function Actividad() {
  const router = useRouter();
  const { estado } = useSesion();
  const { carrito } = useCarrito();
  const { data: pedidos, isLoading, error, refetch, isRefetching } = useMisPedidos();
  const enCurso = pedidos?.filter((p) => !pedidoCerrado(p)) ?? [];
  const anteriores = pedidos?.filter((p) => pedidoCerrado(p)) ?? [];
  const borrador = carrito && carrito.lineas.some((l) => l.cantidad > 0);
  const turnos = useMisTurnos();
  const cancelar = useCancelarTurno();
  // Cancelar pide confirmación en la misma tarjeta (un toque por error no cancela el turno).
  const [aCancelar, setACancelar] = useState<string | null>(null);
  const ahora = Date.now();
  const turnosProximos = (turnos.data ?? []).filter((t) => t.estado === 'reservado' && new Date(t.inicio).getTime() > ahora);
  const turnosPasados = (turnos.data ?? []).filter((t) => !(t.estado === 'reservado' && new Date(t.inicio).getTime() > ahora));

  return (
    <Pantalla conTabs refrescando={isRefetching} onRefrescar={() => refetch()}>
      <Encabezado titulo="Actividad" bajada="Tus pedidos y turnos, y en qué están." />

      {borrador ? (
        <Seccion titulo="Sin enviar">
          <Grupo>
            <Fila icono="comida" titulo="Tenés un pedido armado" detalle="Todavía no lo confirmaste" onPress={() => router.push('/carrito')} />
          </Grupo>
        </Seccion>
      ) : null}

      {estado.tipo !== 'lista' ? <BloqueoSesion que="tus pedidos" /> : null}
      {estado.tipo === 'lista' && isLoading ? <EstadoCarga etiqueta="Cargando tus pedidos" /> : null}
      {error && !pedidos ? <EstadoError error={error} onReintentar={() => refetch()} /> : null}

      {turnosProximos.length > 0 ? (
        <Seccion titulo="Turnos">
          <Grupo>
            {turnosProximos.map((t) => (
              <View key={t.id}>
                <Fila
                  icono="persona"
                  titulo={`${t.servicioNombre} · ${t.localNombre}`}
                  detalle={fTurno.format(new Date(t.inicio))}
                  destacado
                  etiquetaAccesible={`${t.servicioNombre} en ${t.localNombre}, ${fTurno.format(new Date(t.inicio))}`}
                  derecha={aCancelar === t.id ? null : <Boton texto="Cancelar" variante="secundario" ayuda={`Cancelar el turno de ${t.servicioNombre}`} onPress={() => setACancelar(t.id)} />}
                />
                {aCancelar === t.id ? (
                  <View style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
                    <Aviso
                      tono="alerta"
                      texto={`¿Cancelar ${t.servicioNombre} el ${fTurno.format(new Date(t.inicio))}?`}
                      accion={
                        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                          <Boton
                            texto="Sí, cancelar"
                            cargando={cancelar.isPending && cancelar.variables === t.id}
                            onPress={() => cancelar.mutate(t.id, { onSuccess: () => setACancelar(null) })}
                          />
                          <Boton texto="No" variante="secundario" onPress={() => setACancelar(null)} />
                        </View>
                      }
                    />
                  </View>
                ) : null}
              </View>
            ))}
          </Grupo>
          {cancelar.isError ? <Aviso tono="error" texto={mensajeDeError(cancelar.error)} /> : null}
        </Seccion>
      ) : null}

      {pedidos && pedidos.length === 0 && !borrador && (turnos.data ?? []).length === 0 ? (
        <EstadoVacio
          icono="actividad"
          titulo="Todavía no pediste nada"
          texto="Cuando confirmes un pedido, acá vas a ver en qué está y cuándo llega."
          accion={<Boton texto="Ver comercios" ancho onPress={() => router.push('/')} />}
        />
      ) : null}

      {enCurso.length > 0 ? (
        <Seccion titulo="En curso">
          <Grupo>
            {enCurso.map((p) => (
              <Fila
                key={p.id}
                icono={p.entrega === 'retiro' ? 'retiro' : 'reparto'}
                titulo={p.localNombre}
                detalle={`${p.entrega === 'retiro' ? 'Retiro' : 'Llega'} entre ${p.ventana.desde} y ${p.ventana.hasta} · ${formatPesos(p.total)}`}
                derecha={<InsigniaPedido estado={p.estado} />}
                destacado
                onPress={() => router.push(`/pedido/${p.id}`)}
              />
            ))}
          </Grupo>
        </Seccion>
      ) : null}

      {turnosPasados.length > 0 ? (
        <Seccion titulo="Turnos anteriores">
          <Grupo>
            {turnosPasados.map((t) => (
              <Fila
                key={t.id}
                icono="persona"
                titulo={`${t.servicioNombre} · ${t.localNombre}`}
                detalle={`${fTurno.format(new Date(t.inicio))}${t.estado === 'cancelado' ? ' · Cancelado' : ''}`}
              />
            ))}
          </Grupo>
        </Seccion>
      ) : null}

      {anteriores.length > 0 ? (
        <Seccion titulo="Anteriores">
          <Grupo>
            {anteriores.map((p) => (
              <Fila
                key={p.id}
                titulo={p.localNombre}
                detalle={`${formatRelativo(new Date(p.creadoEn))} · ${formatPesos(p.total)}`}
                onPress={() => router.push(`/pedido/${p.id}`)}
              />
            ))}
          </Grupo>
        </Seccion>
      ) : null}
    </Pantalla>
  );
}
