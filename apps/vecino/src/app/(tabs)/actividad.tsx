import React from 'react';
import { useRouter } from 'expo-router';
import { Pantalla, Encabezado, Seccion, Grupo, Fila } from '@tuki/core/src/ui/Estructura';
import { EstadoCarga, EstadoError, EstadoVacio } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { BloqueoSesion } from '@tuki/core/src/ui/ConSesion';
import { InsigniaPedido } from '@tuki/core/src/ui/pedidos';
import { useMisPedidos } from '@tuki/core/src/backend/consultas';
import { useSesion } from '@tuki/core/src/backend/sesion';
import { useCarrito } from '@tuki/core/src/state/carrito';
import { pedidoCerrado } from '@tuki/core/src/domain/estados';
import { formatRelativo } from '@tuki/core/src/domain/clock';
import { formatPesos } from '@tuki/core/src/domain/money';

export default function Actividad() {
  const router = useRouter();
  const { estado } = useSesion();
  const { carrito } = useCarrito();
  const { data: pedidos, isLoading, error, refetch, isRefetching } = useMisPedidos();
  const enCurso = pedidos?.filter((p) => !pedidoCerrado(p)) ?? [];
  const anteriores = pedidos?.filter((p) => pedidoCerrado(p)) ?? [];
  const borrador = carrito && carrito.lineas.some((l) => l.cantidad > 0);

  return (
    <Pantalla conTabs refrescando={isRefetching} onRefrescar={() => refetch()}>
      <Encabezado titulo="Actividad" bajada="Tus pedidos y en qué están." />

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

      {pedidos && pedidos.length === 0 && !borrador ? (
        <EstadoVacio
          icono="actividad"
          titulo="Todavía no pediste nada"
          texto="Cuando confirmes un pedido, acá vas a ver en qué está y cuándo llega."
          accion={<Boton texto="Armar una cena" ancho onPress={() => router.push('/cena')} />}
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
