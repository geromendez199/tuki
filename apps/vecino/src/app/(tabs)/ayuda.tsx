import React from 'react';
import { useRouter } from 'expo-router';
import { Pantalla, Encabezado, Seccion, Grupo, Fila } from '@tuki/core/src/ui/Estructura';
import { EstadoCarga, EstadoError, EstadoVacio, Insignia } from '@tuki/core/src/ui/Estados';
import { BloqueoSesion } from '@tuki/core/src/ui/ConSesion';
import { InsigniaCaso } from '@tuki/core/src/ui/pedidos';
import { useAhora } from '@tuki/core/src/ui/useAhora';
import { useMisCasos } from '@tuki/core/src/backend/consultas';
import { useSesion } from '@tuki/core/src/backend/sesion';
import { ATENCION_HORARIO } from '@tuki/core/src/domain/catalog';
import { estaAbierto, formatRelativo, proximaApertura } from '@tuki/core/src/domain/clock';

export default function Ayuda() {
  const router = useRouter();
  const ahora = useAhora();
  const { estado } = useSesion();
  const { data: casos, isLoading, error, refetch, isRefetching } = useMisCasos();
  const abierta = estaAbierto(ATENCION_HORARIO, ahora);
  const abiertos = casos?.filter((c) => c.estado !== 'resuelto') ?? [];
  const anteriores = casos?.filter((c) => c.estado === 'resuelto') ?? [];

  return (
    <Pantalla conTabs refrescando={isRefetching} onRefrescar={() => refetch()}>
      <Encabezado titulo="Ayuda" bajada="Si algo de un pedido salió mal, lo resolvemos acá." />

      <Seccion titulo="Atención Tuki">
        <Grupo>
          <Fila
            icono="persona"
            titulo={abierta ? 'Atendiendo ahora' : 'Fuera de horario'}
            detalle={
              abierta
                ? 'De lunes a sábado de 9 a 21.'
                : `De lunes a sábado de 9 a 21. Vuelve ${proximaApertura(ATENCION_HORARIO, ahora) ?? 'pronto'}; lo que mandes queda guardado.`
            }
            derecha={<Insignia texto={abierta ? 'En línea' : 'Cerrado'} tono={abierta ? 'ok' : 'neutro'} />}
          />
          <Fila icono="actividad" titulo="Reclamar un pedido" detalle="Abrí el pedido en Actividad y tocá «Falta algo o llegó mal»." onPress={() => router.push('/actividad')} />
        </Grupo>
      </Seccion>

      {estado.tipo !== 'lista' ? <BloqueoSesion que="tus reclamos" /> : null}
      {estado.tipo === 'lista' && isLoading ? <EstadoCarga etiqueta="Cargando tus reclamos" /> : null}
      {error && !casos ? <EstadoError error={error} onReintentar={() => refetch()} /> : null}

      {casos && casos.length === 0 ? (
        <EstadoVacio icono="ok" titulo="No tenés reclamos" texto="Ojalá siga así. Si algo falla, lo vas a poder seguir desde acá." />
      ) : null}

      {abiertos.length > 0 ? (
        <Seccion titulo="Abiertos">
          <Grupo>
            {abiertos.map((c) => (
              <Fila
                key={c.id}
                icono="reclamo"
                titulo={`Falta ${c.items.map((i) => i.nombre).join(', ')}`}
                detalle={`Pedido ${c.pedidoId} · ${formatRelativo(new Date(c.creadoEn))}`}
                derecha={<InsigniaCaso estado={c.estado} />}
                destacado
                onPress={() => router.push(`/caso/${c.id}`)}
              />
            ))}
          </Grupo>
        </Seccion>
      ) : null}

      {anteriores.length > 0 ? (
        <Seccion titulo="Resueltos">
          <Grupo>
            {anteriores.map((c) => (
              <Fila
                key={c.id}
                titulo={`Falta ${c.items.map((i) => i.nombre).join(', ')}`}
                detalle={`Pedido ${c.pedidoId} · ${formatRelativo(new Date(c.creadoEn))}`}
                onPress={() => router.push(`/caso/${c.id}`)}
              />
            ))}
          </Grupo>
        </Seccion>
      ) : null}
    </Pantalla>
  );
}
