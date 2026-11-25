import React, { useState } from 'react';
import { Image, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pantalla, BarraSuperior, Pie } from '@tuki/core/src/ui/Estructura';
import { Aviso, EstadoCarga, EstadoVacio, Insignia } from '@tuki/core/src/ui/Estados';
import { Boton, BotonIcono } from '@tuki/core/src/ui/Boton';
import { Contador } from '@tuki/core/src/ui/Controles';
import { Texto } from '@tuki/core/src/ui/Texto';
import { PortadaLocal } from '@tuki/core/src/ui/PortadaLocal';
import { etiquetasPlato } from '@tuki/core/src/ui/TarjetaPlato';
import { useTema } from '@tuki/core/src/ui/tema';
import { espacio, radio } from '@tuki/core/src/ui/tokens';
import { useCatalogo } from '@tuki/core/src/backend/consultas';
import { usePedidoLocal } from '@tuki/core/src/state/pedidoLocal';
import { formatPesos } from '@tuki/core/src/domain/money';

export default function DetallePlato() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { c } = useTema();
  const { data: locales, isLoading } = useCatalogo();
  const [aviso, setAviso] = useState(false);

  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const local = locales?.find((l) => l.menu.some((m) => m.id === id));
  const item = local?.menu.find((m) => m.id === id);
  const { deEsteLocal, otroLocalId, cantidadDe, fijar, empezarAca } = usePedidoLocal(local);

  if (isLoading) {
    return (
      <Pantalla barra={<BarraSuperior titulo="Cargando" onVolver={volver} />}>
        <EstadoCarga />
      </Pantalla>
    );
  }
  if (!local || !item) {
    return (
      <Pantalla barra={<BarraSuperior titulo="Plato" onVolver={volver} />}>
        <EstadoVacio icono="tienda" titulo="Este plato ya no está" texto="Puede que se haya sacado de la carta. Volvé al local para ver lo que hay." />
      </Pantalla>
    );
  }

  const cantidad = cantidadDe(item.id);
  const unidades = deEsteLocal?.lineas.reduce((a, l) => a + l.cantidad, 0) ?? 0;
  const subtotal = deEsteLocal?.lineas.reduce((a, l) => a + (local.menu.find((m) => m.id === l.itemId)?.precio ?? 0) * l.cantidad, 0) ?? 0;
  const otroLocal = otroLocalId ? locales?.find((l) => l.id === otroLocalId) : undefined;
  const etiquetas = etiquetasPlato(item);

  const cambiar = (n: number) => {
    if (fijar(item.id, n) === 'otro_local') setAviso(true);
  };

  return (
    <Pantalla
      barra={<BarraSuperior titulo={item.nombre} subtitulo={local.nombre} onVolver={volver} />}
      pie={
        unidades > 0 && !aviso ? (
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
      <View style={{ paddingTop: espacio[4], gap: espacio[4] }}>
        {item.imagen ? (
          <Image
            source={{ uri: item.imagen }}
            accessibilityLabel={item.nombre}
            accessible
            resizeMode="cover"
            style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: radio.lg, backgroundColor: c.superficieHundida }}
          />
        ) : (
          <PortadaLocal id={item.id} alto={200} />
        )}

        <View style={{ gap: espacio[2] }}>
          <Texto variante="display">{item.nombre}</Texto>
          <Texto variante="nota" tono="secundario">
            {local.nombre} · {local.rubro}
          </Texto>
        </View>

        <Texto variante="titulo" tabular>
          {formatPesos(item.precio)}
        </Texto>

        {item.descripcion ? <Texto variante="cuerpo">{item.descripcion}</Texto> : null}

        {etiquetas.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio[2] }}>
            {etiquetas.map((e) => (
              <Insignia key={e} texto={e} tono={e.startsWith('Agotado') ? 'alerta' : 'neutro'} />
            ))}
          </View>
        ) : null}

        {aviso && otroLocal ? (
          <Aviso
            tono="alerta"
            titulo={`Tu pedido es de ${otroLocal.nombre}`}
            texto="Cada pedido es de un solo local. Si seguís, reemplazamos ese pedido por uno nuevo de este local."
            accion={
              <View style={{ flexDirection: 'row', gap: espacio[2], flexWrap: 'wrap' }}>
                <Boton
                  texto="Empezar uno nuevo acá"
                  onPress={() => {
                    empezarAca(item.id);
                    setAviso(false);
                  }}
                />
                <Boton texto="Ver el anterior" variante="secundario" onPress={() => router.push('/carrito')} />
              </View>
            }
          />
        ) : null}
        {item.disponible && !aviso ? (
          cantidad > 0 ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Texto variante="enfasis">En tu pedido</Texto>
              <Contador etiqueta={item.nombre} valor={cantidad} min={0} max={20} onCambio={cambiar} />
            </View>
          ) : (
            <Boton texto={`Agregar · ${formatPesos(item.precio)}`} ancho onPress={() => cambiar(1)} />
          )
        ) : null}
      </View>
    </Pantalla>
  );
}
