import React, { useState } from 'react';
import { Pressable, View, type ViewStyle } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pantalla, BarraSuperior, Seccion, Grupo, Fila, Pie } from '@tuki/core/src/ui/Estructura';
import { Campo, Contador } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoCarga, EstadoError } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { Icon } from '@tuki/core/src/ui/Icon';
import { PuertaSesion } from '@tuki/core/src/ui/ConSesion';
import { tactil } from '@tuki/core/src/ui/tactil';
import { useTema } from '@tuki/core/src/ui/tema';
import { useAhora } from '@tuki/core/src/ui/useAhora';
import { espacio, radio } from '@tuki/core/src/ui/tokens';
import { useAbrirCaso, useMisCasos, usePedido } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { ATENCION_HORARIO } from '@tuki/core/src/domain/catalog';
import { estaAbierto } from '@tuki/core/src/domain/clock';
import { pedidoCerrado } from '@tuki/core/src/domain/estados';
import { formatPesos } from '@tuki/core/src/domain/money';
import type { TipoSolucion } from '@tuki/core/src/domain/types';

// Datos privados de cada persona: no se pre-renderizan. Se resuelven en el navegador.
export function generateStaticParams() {
  return [];
}

export default function Reclamar() {
  const { pedidoId } = useLocalSearchParams<{ pedidoId: string }>();
  const router = useRouter();
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/ayuda'));
  return (
    <PuertaSesion que="tus pedidos" barra={<BarraSuperior titulo="¿Qué pasó?" onVolver={volver} />}>
      <Formulario pedidoId={pedidoId} />
    </PuertaSesion>
  );
}

function Formulario({ pedidoId }: { pedidoId: string }) {
  const router = useRouter();
  const ahora = useAhora();
  const { data: pedido, isLoading, error, refetch } = usePedido(pedidoId);
  const { data: casos } = useMisCasos();
  const abrir = useAbrirCaso();
  const [faltantes, setFaltantes] = useState<Record<string, number>>({});
  const [solicitud, setSolicitud] = useState<TipoSolucion>('reposicion');
  const [explicacion, setExplicacion] = useState('');
  const [intentado, setIntentado] = useState(false);
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/ayuda'));

  if (isLoading || (!pedido && !error)) {
    return (
      <Pantalla barra={<BarraSuperior titulo="¿Qué pasó?" onVolver={volver} />}>
        <EstadoCarga />
      </Pantalla>
    );
  }
  if (!pedido) {
    return (
      <Pantalla barra={<BarraSuperior titulo="¿Qué pasó?" onVolver={volver} />}>
        <EstadoError error={error} onReintentar={() => refetch()} />
      </Pantalla>
    );
  }

  const abierto = casos?.find((c) => c.pedidoId === pedido.id && c.estado !== 'resuelto');
  const seleccion = pedido.lineas
    .map((l) => ({ l, cantidad: Math.min(l.cantidad, faltantes[l.itemId] ?? 0) }))
    .filter((x) => x.cantidad > 0);
  const monto = seleccion.reduce((a, x) => a + x.l.precio * x.cantidad, 0);
  const atencionAbierta = estaAbierto(ATENCION_HORARIO, ahora);

  const enviar = () => {
    setIntentado(true);
    if (seleccion.length === 0 || abrir.isPending) return;
    abrir.mutate(
      { pedidoId: pedido.id, faltantes: seleccion.map((x) => ({ itemId: x.l.itemId, cantidad: x.cantidad })), solicitud, explicacion },
      {
        onSuccess: (caso) => {
          tactil.exito();
          router.replace(`/caso/${caso.id}`);
        },
        onError: () => tactil.error(),
      },
    );
  };

  return (
    <Pantalla
      barra={<BarraSuperior titulo="¿Qué pasó?" subtitulo={`${pedido.localNombre} · ${pedido.id}`} onVolver={volver} />}
      pie={
        abierto ? undefined : (
          <Pie>
            {abrir.isError ? <Aviso tono="error" texto={mensajeDeError(abrir.error)} /> : null}
            <Boton
              texto={abrir.isPending ? 'Enviando…' : seleccion.length ? `Enviar reclamo${solicitud === 'reintegro' ? ` · ${formatPesos(monto)}` : ''}` : 'Enviar reclamo'}
              cargando={abrir.isPending}
              deshabilitado={!pedidoCerrado(pedido)}
              ancho
              onPress={enviar}
            />
          </Pie>
        )
      }
    >
      {abierto ? (
        <View style={{ marginTop: espacio[5] }}>
          <Aviso
            titulo="Ya tenés un reclamo abierto por este pedido"
            texto="Seguilo desde ahí. Si aparece otro problema, contalo en el mismo reclamo."
            accion={<Boton texto="Ver mi reclamo" onPress={() => router.replace(`/caso/${abierto.id}`)} />}
          />
        </View>
      ) : null}
      {!pedidoCerrado(pedido) ? (
        <View style={{ marginTop: espacio[5] }}>
          <Aviso tono="alerta" texto="Vas a poder reclamar un faltante cuando el pedido figure como entregado." />
        </View>
      ) : null}

      <Seccion titulo="¿Qué faltó?">
        <Grupo>
          {pedido.lineas.map((l) => (
            <Fila
              key={l.itemId}
              titulo={l.nombre}
              detalle={`Pediste ${l.cantidad} · ${formatPesos(l.precio)} c/u`}
              derecha={
                <Contador
                  etiqueta={`Cantidad que faltó de ${l.nombre}`}
                  valor={faltantes[l.itemId] ?? 0}
                  min={0}
                  max={l.cantidad}
                  onCambio={(n) => setFaltantes((f) => ({ ...f, [l.itemId]: n }))}
                />
              }
            />
          ))}
        </Grupo>
        {intentado && seleccion.length === 0 ? <Aviso tono="error" texto="Marcá qué producto faltó y cuántos." /> : null}
      </Seccion>

      <Seccion titulo="¿Cómo lo resolvemos?">
        <Opcion
          seleccionada={solicitud === 'reposicion'}
          onPress={() => setSolicitud('reposicion')}
          titulo="Que me lo traigan"
          texto="El local te manda lo que faltó. El reclamo queda abierto hasta que llegue."
        />
        <Opcion
          seleccionada={solicitud === 'reintegro'}
          onPress={() => setSolicitud('reintegro')}
          titulo={seleccion.length ? `Que me devuelvan ${formatPesos(monto)}` : 'Que me devuelvan la plata'}
          texto="El local te devuelve en efectivo lo que pagaste por eso. Queda asociado a tu comprobante."
        />
      </Seccion>

      <Seccion titulo="¿Querés agregar algo? (opcional)">
        <Campo
          etiqueta="Contanos en pocas palabras"
          valor={explicacion}
          onCambio={setExplicacion}
          placeholder="Ej.: llegó la pizza pero no la tarta"
          multilinea
          maxLength={500}
        />
      </Seccion>

      <Texto variante="nota" tono="terciario" style={{ marginTop: espacio[4] }}>
        {atencionAbierta
          ? 'Atención Tuki trabaja de lunes a sábado de 9 a 21 y ahora está atendiendo.'
          : 'Atención Tuki trabaja de lunes a sábado de 9 a 21. Si lo mandás ahora, queda guardado y lo toman en el próximo turno.'}
      </Texto>
    </Pantalla>
  );
}

function Opcion({ seleccionada, onPress, titulo, texto }: { seleccionada: boolean; onPress: () => void; titulo: string; texto: string }) {
  const { c } = useTema();
  const [foco, setFoco] = useState(false);
  return (
    <Pressable
      onPress={() => {
        tactil.seleccion();
        onPress();
      }}
      onFocus={() => setFoco(true)}
      onBlur={() => setFoco(false)}
      accessibilityRole="radio"
      accessibilityState={{ checked: seleccionada }}
      aria-checked={seleccionada}
      accessibilityLabel={`${titulo}. ${texto}`}
      style={({ pressed }) => [
        {
          flexDirection: 'row',
          gap: espacio[3],
          padding: espacio[4],
          borderRadius: radio.lg,
          borderWidth: seleccionada ? 2 : 1,
          borderColor: seleccionada ? c.sobreMarcaSuave : c.linea,
          backgroundColor: seleccionada ? c.marcaSuave : c.superficie,
        },
        pressed && { opacity: 0.9 },
        foco && ({ outlineColor: c.foco, outlineWidth: 2, outlineOffset: 2, outlineStyle: 'solid' } as ViewStyle),
      ]}
    >
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: 11,
          borderWidth: 2,
          borderColor: seleccionada ? c.sobreMarcaSuave : c.lineaFuerte,
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: 1,
        }}
      >
        {seleccionada ? <Icon name="check" size={14} color={c.sobreMarcaSuave} /> : null}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Texto variante="enfasis">{titulo}</Texto>
        <Texto variante="nota" tono="secundario">
          {texto}
        </Texto>
      </View>
    </Pressable>
  );
}
