import React from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pantalla, BarraSuperior, Seccion, Grupo, Fila, Pie } from '@tuki/core/src/ui/Estructura';
import { Aviso, EstadoCarga, EstadoError, LineaTiempo } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { PuertaSesion } from '@tuki/core/src/ui/ConSesion';
import { InsigniaCaso, montoCaso } from '@tuki/core/src/ui/pedidos';
import { tactil } from '@tuki/core/src/ui/tactil';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useAccionCaso, useCaso } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { formatPesos } from '@tuki/core/src/domain/money';
import { formatRelativo } from '@tuki/core/src/domain/clock';
import type { Caso } from '@tuki/core/src/domain/types';

// Datos privados de cada persona: no se pre-renderizan. Se resuelven en el navegador.
export function generateStaticParams() {
  return [];
}

export default function CasoPantalla() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/ayuda'));
  return (
    <PuertaSesion que="tus reclamos" barra={<BarraSuperior titulo="Tu reclamo" onVolver={volver} />}>
      <Detalle id={id} />
    </PuertaSesion>
  );
}

function titular(caso: Caso): string {
  switch (caso.estado) {
    case 'abierto':
      return 'Recibimos tu reclamo';
    case 'en_atencion':
      return `${caso.operador?.nombre ?? 'Atención Tuki'} lo está viendo`;
    case 'reposicion_prometida':
      return 'Te lo vuelven a mandar';
    case 'reintegro_solicitado':
      return `Te devuelven ${formatPesos(caso.solucion?.monto ?? montoCaso(caso))}`;
    case 'resuelto':
      return 'Reclamo resuelto';
  }
}

function Detalle({ id }: { id: string }) {
  const router = useRouter();
  const { data: caso, isLoading, error, refetch, isRefetching } = useCaso(id);
  const accion = useAccionCaso();
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/ayuda'));

  if (isLoading || (!caso && !error)) {
    return (
      <Pantalla barra={<BarraSuperior titulo="Tu reclamo" onVolver={volver} />}>
        <EstadoCarga />
      </Pantalla>
    );
  }
  if (!caso) {
    return (
      <Pantalla barra={<BarraSuperior titulo="Tu reclamo" onVolver={volver} />}>
        <EstadoError error={error} onReintentar={() => refetch()} />
      </Pantalla>
    );
  }

  const monto = caso.solucion?.monto ?? montoCaso(caso);

  return (
    <Pantalla
      barra={<BarraSuperior titulo="Tu reclamo" subtitulo={`${caso.id} · pedido ${caso.pedidoId}`} onVolver={volver} />}
      refrescando={isRefetching}
      onRefrescar={() => refetch()}
      pie={
        caso.estado === 'resuelto' ? (
          <Pie>
            {accion.isError ? <Aviso tono="error" texto={mensajeDeError(accion.error)} /> : null}
            <Boton
              texto="Sigo con el problema"
              variante="secundario"
              icono="deshacer"
              cargando={accion.isPending}
              ancho
              ayuda="Reabre este mismo reclamo con todo su historial"
              onPress={() => accion.mutate({ casoId: caso.id, accion: { tipo: 'reabrir' } }, { onSuccess: () => tactil.toque() })}
            />
          </Pie>
        ) : undefined
      }
    >
      <View style={{ paddingTop: espacio[6], gap: espacio[3] }} accessibilityLiveRegion="polite">
        <InsigniaCaso estado={caso.estado} />
        <Texto variante="display">{titular(caso)}</Texto>
        <Texto variante="cuerpo" tono="secundario">
          Falta: {caso.items.map((i) => `${i.cantidad} × ${i.nombre}`).join(', ')}
        </Texto>
      </View>

      <Seccion titulo="Qué se acordó">
        <Grupo>
          <Fila
            icono={caso.solicitud === 'reposicion' ? 'reparto' : 'pago'}
            titulo={caso.solicitud === 'reposicion' ? 'Reposición de lo que faltó' : `Reintegro de ${formatPesos(monto)} en efectivo`}
            detalle={
              caso.solicitud === 'reposicion'
                ? caso.estado === 'resuelto'
                  ? 'Ya te llegó.'
                  : caso.solucion
                    ? 'Confirmada con el local. Queda abierto hasta que te llegue.'
                    : 'Esperando que Atención lo confirme con el local.'
                : caso.solucion?.acreditadoEn
                  ? `Devuelto ${formatRelativo(new Date(caso.solucion.acreditadoEn))}${caso.solucion.devueltoPor ? ` por ${caso.solucion.devueltoPor}` : ''}.`
                  : caso.solucion
                    ? 'Aprobado. Queda pendiente hasta que te den el dinero.'
                    : 'Esperando que Atención lo apruebe.'
            }
          />
          {caso.solucion?.pagoId ? <Fila icono="actividad" titulo="Comprobante asociado" detalle={caso.solucion.pagoId} /> : null}
        </Grupo>
      </Seccion>

      <Seccion titulo="Quién lo atiende">
        <Grupo>
          <Fila
            icono="persona"
            titulo={caso.operador?.nombre ?? 'Todavía nadie lo tomó'}
            detalle={
              caso.operador
                ? caso.proximaActualizacion && caso.estado !== 'resuelto'
                  ? `${caso.operador.rol} · te actualiza a las ${caso.proximaActualizacion}`
                  : caso.operador.rol
                : 'Atención Tuki trabaja de lunes a sábado de 9 a 21.'
            }
          />
        </Grupo>
      </Seccion>

      {caso.explicacion ? (
        <Seccion titulo="Lo que contaste">
          <Texto variante="cuerpo">“{caso.explicacion}”</Texto>
        </Seccion>
      ) : null}

      <Seccion titulo="Historial">
        <LineaTiempo eventos={caso.eventos} />
      </Seccion>

      <Boton texto="Ver el pedido" variante="fantasma" ancho onPress={() => router.push(`/pedido/${caso.pedidoId}`)} />
    </Pantalla>
  );
}
