import { useState } from 'react';
import { urlImagen } from '@tuki/core/src/domain/imagenes';
import { Image, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pantalla, BarraSuperior, Pie } from '@tuki/core/src/ui/Estructura';
import { Aviso, EstadoCarga, EstadoVacio, Insignia } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Chip, Contador } from '@tuki/core/src/ui/Controles';
import { Texto } from '@tuki/core/src/ui/Texto';
import { PortadaLocal } from '@tuki/core/src/ui/PortadaLocal';
import { etiquetasPlato } from '@tuki/core/src/ui/TarjetaPlato';
import { useTema } from '@tuki/core/src/ui/tema';
import { espacio, radio, TOQUE_MIN } from '@tuki/core/src/ui/tokens';
import { useCatalogo, useProductos } from '@tuki/core/src/backend/consultas';
import { usePedidoLocal } from '@tuki/core/src/state/pedidoLocal';
import { ordenarTalles, precioDeLinea } from '@tuki/core/src/domain/menuLocal';
import { esGastronomia } from '@tuki/core/src/domain/rubros';
import { formatPesos } from '@tuki/core/src/domain/money';

export default function DetallePlato() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { c } = useTema();
  const { data: locales, isLoading } = useCatalogo();
  const producto = useProductos([id]);
  const [aviso, setAviso] = useState(false);
  const [talleElegido, setTalleElegido] = useState<string | null>(null);

  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const item = producto.data?.find((m) => m.id === id);
  const local = item ? locales?.find((l) => l.id === item.localId) : undefined;
  const { deEsteLocal, otroLocalId, fijar, empezarAca } = usePedidoLocal(local);
  // Los precios del pedido (para el subtotal) se piden por producto, no con la carta entera.
  const delPedido = useProductos((deEsteLocal?.lineas ?? []).map((l) => l.itemId));

  if (isLoading || producto.isPending) {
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

  const talles = ordenarTalles(item.talles ?? []);
  const requiereTalle = talles.length > 0;
  const talle = requiereTalle ? talleElegido : null;
  // Cantidad de este producto en el talle elegido (o total si no tiene talles).
  const cantidad = deEsteLocal?.lineas.filter((l) => l.itemId === item.id && (!requiereTalle || l.talle === talle)).reduce((a, l) => a + l.cantidad, 0) ?? 0;
  const unidades = deEsteLocal?.lineas.reduce((a, l) => a + l.cantidad, 0) ?? 0;
  // Cada línea vale según su talle: el mismo producto puede costar distinto en otro talle.
  const subtotal = deEsteLocal?.lineas.reduce((a, l) => {
    const p = delPedido.data?.find((m) => m.id === l.itemId);
    return a + (p ? precioDeLinea(p, l.talle) : 0) * l.cantidad;
  }, 0) ?? 0;
  const precioMostrado = requiereTalle && talle ? precioDeLinea(item, talle) : item.precio;
  const agotados = new Set(item.tallesAgotados ?? []);
  const guia = local.guiaTalles ?? null;
  const otroLocal = otroLocalId ? locales?.find((l) => l.id === otroLocalId) : undefined;
  // "Rinde N porciones" solo tiene sentido en comida.
  const etiquetas = etiquetasPlato(item).filter((e) => esGastronomia(local.rubro) || !e.startsWith('Rinde'));

  const cambiar = (n: number) => {
    if (requiereTalle && !talle) return;
    if (fijar(item.id, n, talle ?? undefined) === 'otro_local') setAviso(true);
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
            source={{ uri: urlImagen(item.imagen, 420)! }}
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
          {requiereTalle && !talle ? `Desde ${formatPesos(item.precio)}` : formatPesos(precioMostrado)}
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
                    empezarAca(item.id, talle ?? undefined);
                    setAviso(false);
                  }}
                />
                <Boton texto="Ver el anterior" variante="secundario" onPress={() => router.push('/carrito')} />
              </View>
            }
          />
        ) : null}
        {requiereTalle && item.disponible ? (
          <View style={{ gap: espacio[2] }}>
            <Texto variante="etiqueta" accessibilityRole="header">Elegí el talle</Texto>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio[2] }} accessibilityLabel="Talles">
              {talles.map((t) => {
                const sinStock = agotados.has(t);
                // Un talle sin stock se ve, pero no se puede elegir (no es un botón).
                if (sinStock) {
                  return (
                    <View key={t} accessibilityLabel={`${t}, sin stock`} style={{ minHeight: TOQUE_MIN, justifyContent: 'center', paddingHorizontal: espacio[3], borderRadius: radio.pill, borderWidth: 1, borderStyle: 'dashed', borderColor: c.linea }}>
                      <Texto variante="nota" tono="terciario">{t} · sin stock</Texto>
                    </View>
                  );
                }
                return <Chip key={t} texto={t} seleccionado={talle === t} onPress={() => setTalleElegido(t)} />;
              })}
            </View>
            {guia ? (
              <View accessibilityLabel="Tabla de talles" style={{ borderWidth: 1, borderColor: c.linea, borderRadius: radio.md, overflow: 'hidden' }}>
                {guia.titulo ? <Texto variante="etiqueta" style={{ padding: espacio[3] }}>{guia.titulo}</Texto> : null}
                <View style={{ flexDirection: 'row', backgroundColor: c.superficieHundida }}>
                  {guia.columnas.map((col) => (
                    <Texto key={col} variante="etiqueta" style={{ flex: 1, padding: espacio[2] }}>{col}</Texto>
                  ))}
                </View>
                {guia.filas.map((fila, i) => (
                  <View key={i} style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: c.linea }}>
                    {fila.map((celda, j) => (
                      <Texto key={j} variante="nota" tabular style={{ flex: 1, padding: espacio[2] }}>{celda}</Texto>
                    ))}
                  </View>
                ))}
              </View>
            ) : null}
            {/* Talles de calzado (numéricos): cómo medir el pie antes de elegir. */}
            {talles.some((t) => /^\d{2}(\.\d)?$/.test(t)) ? <GuiaMedir /> : null}
          </View>
        ) : null}
        {item.disponible && !aviso ? (
          requiereTalle && !talle ? (
            <Texto variante="nota" tono="secundario">Elegí un talle para sumarlo al pedido.</Texto>
          ) : cantidad > 0 ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Texto variante="enfasis">En tu pedido{requiereTalle ? ` · talle ${talle}` : ''}</Texto>
              <Contador etiqueta={item.nombre} valor={cantidad} min={0} max={20} onCambio={cambiar} />
            </View>
          ) : (
            <Boton texto={`Agregar${requiereTalle ? ` talle ${talle}` : ''} · ${formatPesos(precioMostrado)}`} ancho onPress={() => cambiar(1)} />
          )
        ) : null}
      </View>
    </Pantalla>
  );
}

// Pasos para medir el pie en casa. El talle final sale de la tabla de equivalencias del local, si la tiene.
function GuiaMedir() {
  const { c } = useTema();
  const pasos = [
    'Medí del talón a la punta del dedo gordo, en centímetros.',
    'Poné una hoja contra una pared, pegá el talón a la pared y marcá con lápiz hasta dónde llega el dedo gordo.',
    'Medí en la hoja la distancia desde la pared hasta la marca. Ese número, en centímetros, buscalo en la tabla de talles.',
  ];
  return (
    <View accessibilityLabel="Cómo medir tu pie" style={{ borderWidth: 1, borderColor: c.linea, borderRadius: radio.md, padding: espacio[3], gap: espacio[2] }}>
      <Texto variante="etiqueta" accessibilityRole="header">Cómo medir tu pie</Texto>
      {pasos.map((paso, i) => (
        <Texto key={i} variante="nota">{`${i + 1}. ${paso}`}</Texto>
      ))}
      <Texto variante="nota" tono="secundario">Si dudás entre dos talles, elegí el más grande.</Texto>
    </View>
  );
}
