import React, { useState } from 'react';
import { Image, Linking, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pantalla, BarraSuperior, Seccion, Grupo, Fila, Pie } from '@tuki/core/src/ui/Estructura';
import { Contador } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoCarga, EstadoError, EstadoVacio, Insignia } from '@tuki/core/src/ui/Estados';
import { Boton, BotonIcono } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { useTema } from '@tuki/core/src/ui/tema';
import { useAhora } from '@tuki/core/src/ui/useAhora';
import { PortadaLocal } from '@tuki/core/src/ui/PortadaLocal';
import { MapaLocal } from '@tuki/core/src/ui/MapaLocal';
import { espacio, radio } from '@tuki/core/src/ui/tokens';
import { useCatalogo } from '@tuki/core/src/backend/consultas';
import { useCarrito } from '@tuki/core/src/state/carrito';
import { estaAbierto, textoHorario } from '@tuki/core/src/domain/clock';
import { formatPesos } from '@tuki/core/src/domain/money';
import { esGastronomia } from '@tuki/core/src/domain/rubros';
import type { CartLine } from '@tuki/core/src/domain/types';

export default function FichaLocal() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useTema();
  const router = useRouter();
  const ahora = useAhora();
  const { data: locales, isLoading, error, refetch } = useCatalogo();
  const { carrito, criterios, elegir, actualizar } = useCarrito();
  const [pendiente, setPendiente] = useState<string | null>(null);

  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const local = locales?.find((l) => l.id === id);

  if (isLoading) {
    return (
      <Pantalla barra={<BarraSuperior titulo="Cargando" onVolver={volver} />}>
        <EstadoCarga />
      </Pantalla>
    );
  }
  if (!local) {
    return (
      <Pantalla barra={<BarraSuperior titulo="Local" onVolver={volver} />}>
        {error ? (
          <EstadoError error={error} onReintentar={() => refetch()} />
        ) : (
          <EstadoVacio icono="tienda" titulo="Este local ya no está" texto="Puede que se haya dado de baja. Volvé al inicio para ver los que hay." />
        )}
      </Pantalla>
    );
  }

  const deEsteLocal = carrito?.localId === local.id ? carrito : null;
  const otroLocal = carrito && carrito.localId !== local.id && carrito.lineas.some((l) => l.cantidad > 0)
    ? locales?.find((l) => l.id === carrito.localId)
    : undefined;
  const cantidadDe = (itemId: string) => deEsteLocal?.lineas.find((l) => l.itemId === itemId)?.cantidad ?? 0;
  const abierto = estaAbierto(local.horario, ahora);

  const fijar = (itemId: string, cantidad: number) => {
    if (otroLocal && !deEsteLocal) {
      setPendiente(itemId);
      return;
    }
    if (!deEsteLocal) {
      elegir({ localId: local.id, lineas: [{ itemId, cantidad }], entrega: criterios.entrega, barrio: criterios.barrio, direccion: '', referencia: '', propina: 0 });
      return;
    }
    const resto = deEsteLocal.lineas.filter((l) => l.itemId !== itemId);
    const lineas: CartLine[] = cantidad > 0 ? [...resto, { itemId, cantidad }] : resto;
    actualizar({ lineas });
  };

  const unidades = deEsteLocal?.lineas.reduce((a, l) => a + l.cantidad, 0) ?? 0;
  const subtotal = deEsteLocal?.lineas.reduce((a, l) => a + (local.menu.find((m) => m.id === l.itemId)?.precio ?? 0) * l.cantidad, 0) ?? 0;

  return (
    <Pantalla
      barra={<BarraSuperior titulo={local.nombre} subtitulo={local.rubro} onVolver={volver} />}
      pie={
        unidades > 0 ? (
          <Pie>
            <Boton
              texto={`Ver pedido · ${unidades} ${unidades === 1 ? 'producto' : 'productos'} · ${formatPesos(subtotal)}`}
              iconoFinal="flecha"
              ancho
              onPress={() => router.push('/carrito')}
            />
          </Pie>
        ) : undefined
      }
    >
      <View style={{ paddingTop: espacio[4], gap: espacio[3] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio[3] }}>
          {local.logo ? (
            <Image
              source={{ uri: local.logo }}
              accessibilityLabel={`Logo de ${local.nombre}`}
              accessible
              resizeMode="contain"
              style={{ width: 72, height: 72, borderRadius: radio.lg, backgroundColor: c.superficieHundida }}
            />
          ) : null}
          <View style={{ flex: 1, gap: espacio[2] }}>
            <Texto variante="enfasis">{local.nombre}</Texto>
            <Texto variante="nota" tono="secundario">
              {local.rubro}
            </Texto>
          </View>
        </View>
        {local.ubicacion ? (
          <MapaLocal lat={local.ubicacion.lat} lng={local.ubicacion.lng} nombre={local.nombre} />
        ) : (
          <PortadaLocal id={local.id} alto={140} />
        )}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio[2] }}>
          <Insignia texto={abierto ? textoHorario(local.horario, ahora) : 'Cerrado ahora'} tono={abierto ? 'ok' : 'neutro'} />
          {local.ficticio ? <Insignia texto="Comercio de prueba" tono="alerta" /> : null}
        </View>
        {!abierto ? (
          <Texto variante="cuerpo" tono="secundario">
            {textoHorario(local.horario, ahora)}
          </Texto>
        ) : null}
      </View>

      <Seccion titulo="Entrega">
        <Grupo>
          <Fila
            icono="reparto"
            titulo={local.barriosEnvio.length ? `Envío a ${local.barriosEnvio.join(', ')}` : 'Sin envío'}
            detalle={local.barriosEnvio.length ? `${formatPesos(local.envio)} · llega en ${local.demora.min} a ${local.demora.max} min` : undefined}
          />
          <Fila icono="retiro" titulo="Retiro en el local" detalle={local.puntoRetiro} />
          {local.ubicacion ? (
            <Fila
              icono="reparto"
              titulo="Cómo llegar"
              detalle="Abrir el mapa del local"
              etiquetaAccesible={`Cómo llegar a ${local.nombre}, abre OpenStreetMap`}
              onPress={() => Linking.openURL(`https://www.openstreetmap.org/?mlat=${local.ubicacion!.lat}&mlon=${local.ubicacion!.lng}#map=17/${local.ubicacion!.lat}/${local.ubicacion!.lng}`)}
            />
          ) : null}
          <Fila icono="pago" titulo="Pago en efectivo" detalle="Pagás al recibir o al retirar. Todavía no hay pago con tarjeta." />
        </Grupo>
        <Texto variante="nota" tono="terciario">
          Datos de {local.fuente.toLowerCase()} · actualizados el {local.verificadoEl.split('-').reverse().join('/')}
        </Texto>
      </Seccion>

      {pendiente && otroLocal ? (
        <View style={{ marginTop: espacio[4] }}>
          <Aviso
            tono="alerta"
            titulo={`Ya tenés un pedido armado en ${otroLocal.nombre}`}
            texto="Cada pedido es de un solo local. Si seguís, reemplazamos ese pedido por uno nuevo acá."
            accion={
              <View style={{ flexDirection: 'row', gap: espacio[2], flexWrap: 'wrap' }}>
                <Boton
                  texto="Empezar uno nuevo acá"
                  onPress={() => {
                    elegir({ localId: local.id, lineas: [{ itemId: pendiente, cantidad: 1 }], entrega: criterios.entrega, barrio: criterios.barrio, direccion: '', referencia: '', propina: 0 });
                    setPendiente(null);
                  }}
                />
                <Boton texto="Ver el anterior" variante="secundario" onPress={() => router.push('/carrito')} />
              </View>
            }
          />
        </View>
      ) : null}

      <Seccion titulo={esGastronomia(local.rubro) ? 'Menú' : 'Productos'}>
        <Grupo>
          {local.menu.map((m) => {
            const cant = cantidadDe(m.id);
            return (
              <Fila
                key={m.id}
                imagen={m.imagen}
                titulo={m.nombre}
                detalle={[m.descripcion, m.vegetariano ? 'Vegetariano' : null, !m.disponible ? 'Agotado por ahora' : null].filter(Boolean).join(' · ')}
                derecha={
                  <View style={{ alignItems: 'flex-end', gap: espacio[2] }}>
                    <Texto variante="enfasis" tabular>
                      {formatPesos(m.precio)}
                    </Texto>
                    {m.disponible ? (
                      cant > 0 ? (
                        <Contador etiqueta={m.nombre} valor={cant} min={0} max={20} onCambio={(n) => fijar(m.id, n)} />
                      ) : (
                        <BotonIcono icono="mas" etiqueta={`Agregar ${m.nombre}`} onPress={() => fijar(m.id, 1)} />
                      )
                    ) : null}
                  </View>
                }
              />
            );
          })}
        </Grupo>
      </Seccion>

    </Pantalla>
  );
}
