import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, Seccion, Grupo, Fila } from '@tuki/core/src/ui/Estructura';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Icon } from '@tuki/core/src/ui/Icon';
import { Campo, Chip } from '@tuki/core/src/ui/Controles';
import { EstadoCarga, EstadoError, EstadoVacio } from '@tuki/core/src/ui/Estados';
import { Texto } from '@tuki/core/src/ui/Texto';
import { TukiLogo } from '@tuki/core/src/ui/TukiMark';
import { useTema } from '@tuki/core/src/ui/tema';
import { useAhora } from '@tuki/core/src/ui/useAhora';
import { espacio, radio } from '@tuki/core/src/ui/tokens';
import { Campana } from '@tuki/core/src/ui/Campana';
import { useAnuncios, useBuscarProductos, useCatalogo, useFavoritos, useMisDirecciones, useMisCalificaciones, useMisPedidos, useProductos } from '@tuki/core/src/backend/consultas';
import { localesConProductos } from '@tuki/core/src/domain/menuLocal';
import { anuncioEvento, miPerfil } from '@tuki/core/src/backend/api';
import { useQuery } from '@tanstack/react-query';
import { useSesion } from '@tuki/core/src/backend/sesion';
import { Avatar } from '@tuki/core/src/ui/Avatar';
import { pedidoParaCalificar } from '@tuki/core/src/domain/calificaciones';
import { pedidosParaRepetir, textoHace } from '@tuki/core/src/domain/repetir';
import { useCarrito } from '@tuki/core/src/state/carrito';
import { buscarOfertas } from '@tuki/core/src/domain/buscarOfertas';
import { estaAbierto, textoHorario } from '@tuki/core/src/domain/clock';
import { esGastronomia } from '@tuki/core/src/domain/rubros';
import { recibePedidos } from '@tuki/core/src/domain/horarios';
import { predeterminada } from '@tuki/core/src/domain/direcciones';
import { formatPesos } from '@tuki/core/src/domain/money';
import { PieLegal } from '@tuki/core/src/ui/PieLegal';
import { TarjetaComercio } from '@tuki/core/src/ui/TarjetaComercio';
import { coincideRubro, nombreRubro, RubrosInicio } from '../../catalogo/RubrosInicio';

const TAMANO_PAGINA = 20;

export default function Inicio() {
  const router = useRouter();
  const { userId } = useSesion();
  const perfil = useQuery({ queryKey: ['perfil', userId], queryFn: miPerfil, enabled: !!userId, staleTime: 5 * 60_000 });
  const compacto = useWindowDimensions().width < 600;
  const { c } = useTema();
  const ahora = useAhora();
  const { data: locales, isLoading, error, refetch, isRefetching } = useCatalogo();
  const favoritos = useFavoritos();
  const anuncios = useAnuncios().data;
  const misPedidos = useMisPedidos().data;
  const misCalificaciones = useMisCalificaciones().data;
  const { carrito, elegir } = useCarrito();
  const cantidad = carrito?.lineas.reduce((total, linea) => total + linea.cantidad, 0) ?? 0;
  const direccion = predeterminada(useMisDirecciones().data ?? []);
  // Para repetir hace falta saber si cada producto sigue en la carta: se piden solo los de los pedidos recientes.
  const idsDePedidos = useMemo(() => [...new Set((misPedidos ?? []).flatMap((p) => p.lineas.map((l) => l.itemId)))], [misPedidos]);
  const productosDePedidos = useProductos(idsDePedidos);
  const localesRepetir = useMemo(() => localesConProductos(locales ?? [], productosDePedidos.data ?? []), [locales, productosDePedidos.data]);
  const paraRepetir = misPedidos && locales && productosDePedidos.data ? pedidosParaRepetir(misPedidos, localesRepetir) : [];
  const porCalificar = misPedidos && misCalificaciones ? pedidoParaCalificar(misPedidos, misCalificaciones) : null;
  const vistos = useRef(new Set<string>());
  useEffect(() => {
    // Cada anuncio cuenta una sola vista por apertura de la app.
    for (const id of [...(anuncios?.banners ?? []).map((b) => b.id), ...(anuncios?.destacados ?? []).map((d) => d.id)]) {
      if (!vistos.current.has(id)) { vistos.current.add(id); void anuncioEvento(id, 'impresion'); }
    }
  }, [anuncios]);
  const destacados = (anuncios?.destacados ?? []).flatMap((d) => { const l = locales?.find((x) => x.id === d.comercio); return l ? [{ anuncio: d.id, local: l }] : []; });
  const localesFavoritos = (favoritos.data ?? []).flatMap((id) => {
    const l = locales?.find((x) => x.id === id);
    return l ? [l] : [];
  });
  const [consulta, setConsulta] = useState('');
  const [limite, setLimite] = useState(TAMANO_PAGINA);
  const [categoriaId, setCategoriaId] = useState<string | null>(null);
  const [soloAbiertos, setSoloAbiertos] = useState(false);
  const rubroElegido = nombreRubro(categoriaId);
  const localesFiltrados = (locales ?? []).filter((local) =>
    coincideRubro(local, categoriaId)
    && (!soloAbiertos || recibePedidos(local, estaAbierto, ahora)),
  );
  const buscando = consulta.trim().length > 0;
  // La búsqueda de productos va al servidor: solo llegan los que coinciden, en cualquier local.
  const buscarProductos = useBuscarProductos(consulta);
  const hallazgosProductos = buscarProductos.data;
  const localesConHallazgos = useMemo(() => localesConProductos(locales ?? [], hallazgosProductos ?? []), [locales, hallazgosProductos]);
  const resultados = useMemo(() => buscarOfertas(consulta, localesConHallazgos), [consulta, localesConHallazgos]);

  function cambiarConsulta(valor: string) {
    setConsulta(valor);
    setLimite(TAMANO_PAGINA);
  }

  return (
    <Pantalla conTabs anchoMaximo={Platform.OS === 'web' ? 1184 : undefined} refrescando={isRefetching} onRefrescar={() => refetch()}>
      <View style={[s.cabecera, { borderBottomColor: c.linea }]}>
        <View style={s.identidad}>
          <TukiLogo size={compacto ? 20 : 34} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={direccion ? `Dirección de entrega, ${direccion.direccion}` : 'Elegir dirección de entrega'}
            onPress={() => router.push('/direcciones')}
            style={({ pressed }) => [s.direccion, pressed && { opacity: 0.7 }]}
          >
            <Icon name="lugar" size={compacto ? 16 : 19} color={c.sobreMarcaSuave} />
            <View style={{ flexShrink: 1 }}>
              {!compacto ? <Texto variante="micro" tono="secundario">Entregar en</Texto> : null}
              <Texto variante="enfasis" numberOfLines={1}>{direccion?.direccion ?? 'Rafaela'}</Texto>
            </View>
            {!compacto ? <Icon name="flecha" size={16} color={c.texto3} /> : null}
          </Pressable>
        </View>
        <View style={s.acciones}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={perfil.data ? `Tu cuenta, ${perfil.data.nombre}` : 'Tu cuenta'}
            onPress={() => router.push('/cuenta')}
            style={({ pressed }) => [{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }, pressed && { opacity: 0.7 }]}
          >
            {perfil.data ? <Avatar foto={perfil.data.fotoUrl} nombre={perfil.data.nombre} apellido={perfil.data.apellido} tamano={32} /> : <Icon name="persona" size={22} color={c.texto} />}
          </Pressable>
          <Campana />
          {compacto ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={cantidad ? `Carrito, ${cantidad} productos` : 'Carrito'}
              onPress={() => router.push('/carrito')}
              style={({ pressed }) => [s.carritoCompacto, cantidad > 0 && { backgroundColor: c.marca }, pressed && { opacity: 0.8 }]}
            >
              <Icon name="carrito" color={cantidad > 0 ? c.sobreMarca : c.texto} size={22} />
              {cantidad > 0 ? <Texto variante="micro" tono="sobreMarca">{cantidad > 99 ? '99+' : cantidad}</Texto> : null}
            </Pressable>
          ) : <Boton texto={cantidad ? `Carrito · ${cantidad}` : 'Carrito'} icono="carrito" onPress={() => router.push('/carrito')} />}
        </View>
      </View>

      {!buscando ? (
        <View style={s.portada}>
          <View style={[s.textoPortada, compacto && s.textoPortadaCompacta]}>
            <Texto variante="display" accessibilityRole="header" style={[s.tituloPortada, compacto && s.tituloCompacto]}>
              Comprá en Rafaela
            </Texto>
            <Texto variante="cuerpo" style={{ color: '#E8EEF8', maxWidth: 350 }}>
              Encontrá productos, comidas y servicios de los comercios de tu ciudad.
            </Texto>
          </View>
          {Platform.OS === 'web' && !compacto ? (
            <Image source={{ uri: '/portada-marketplace.webp' }} accessible={false} resizeMode="cover" style={s.fotoPortada} />
          ) : null}
        </View>
      ) : null}

      <View style={s.busqueda}>
        <View style={s.entradaBusqueda}>
          <Campo
            etiqueta="Buscar productos, comercios o servicios"
            valor={consulta}
            onCambio={cambiarConsulta}
            placeholder="Alimento para perros, farmacia, pizza…"
            icono="buscar"
            autoCapitalize="none"
            testID="buscar"
          />
        </View>
        {buscando ? <Boton texto="Limpiar búsqueda" icono="cerrar" variante="secundario" onPress={() => cambiarConsulta('')} /> : null}
      </View>

      {!buscando ? <RubrosInicio locales={locales} valor={categoriaId} onCambio={setCategoriaId} /> : null}

      {isLoading ? <EstadoCarga etiqueta="Cargando locales" /> : null}
      {error && !locales ? <EstadoError error={error} onReintentar={() => refetch()} /> : null}

      {buscando && locales ? (
        <Seccion destacado titulo={resultados.length ? `${resultados.length} resultado${resultados.length === 1 ? '' : 's'}` : undefined}>
          {resultados.length === 0 && buscarProductos.isFetching ? (
            <EstadoCarga etiqueta="Buscando productos" filas={2} />
          ) : resultados.length === 0 && buscarProductos.isError ? (
            <EstadoError error={buscarProductos.error} onReintentar={() => buscarProductos.refetch()} />
          ) : resultados.length === 0 ? (
            <EstadoVacio
              icono="buscar"
              titulo={`Nada para "${consulta.trim()}" todavía`}
              texto="Probá con otra palabra. Por ahora hay pocos comercios cargados en Rafaela."
            />
          ) : (
            <Grupo>
              {resultados.slice(0, limite).map((h) => (
                <Fila
                  key={h.clave}
                  icono={esGastronomia(h.local.rubro) ? 'comida' : 'tienda'}
                  titulo={h.plato ? h.plato.nombre : h.local.nombre}
                  detalle={h.plato ? `${h.local.nombre} · ${textoHorario(h.local.horario, ahora)}` : textoHorario(h.local.horario, ahora)}
                  imagen={h.plato?.imagen ?? h.local.logo}
                  valor={h.plato ? h.plato.disponible ? formatPesos(h.plato.precio) : 'Agotado' : undefined}
                  onPress={() => router.push(h.plato ? `/plato/${h.plato.id}` : `/local/${h.local.id}`)}
                />
              ))}
            </Grupo>
          )}
          {resultados.length > limite ? <Boton texto="Ver más resultados" variante="secundario" onPress={() => setLimite(limite + TAMANO_PAGINA)} /> : null}
        </Seccion>
      ) : null}

      {!buscando ? (
        <>
          {!categoriaId && paraRepetir.length > 0 ? (
            <Seccion titulo="Repetí tu pedido">
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: espacio[3] }}>
                {paraRepetir.map((o) => (
                  <Pressable
                    key={o.pedidoId}
                    accessibilityRole="button"
                    accessibilityLabel={`Repetir tu pedido de ${o.localNombre}, ${textoHace(o.actualizadoEn).toLowerCase()}, ${o.lineas.length} ${o.lineas.length === 1 ? 'producto' : 'productos'}`}
                    onPress={() => {
                      // Solo vuelven productos y cantidades; los precios y totales los recalcula el servidor al confirmar.
                      elegir({ localId: o.localId, lineas: o.lineas, entrega: o.entrega, barrio: o.barrio, direccion: o.direccion ?? '', referencia: o.referencia ?? '', propina: 0 });
                      router.push('/carrito');
                    }}
                    style={({ pressed }) => [{ width: 220, minHeight: 48, borderRadius: radio.lg, padding: espacio[4], gap: espacio[1], borderWidth: 1, borderColor: c.lineaFuerte, backgroundColor: c.superficie }, pressed && { opacity: 0.92 }]}
                  >
                    <Texto variante="enfasis" numberOfLines={1}>{o.localNombre}</Texto>
                    <Texto variante="nota" tono="secundario">{textoHace(o.actualizadoEn)} · {o.lineas.length} {o.lineas.length === 1 ? 'producto' : 'productos'}</Texto>
                    {o.faltantes.length > 0 ? <Texto variante="nota" tono="alerta">{o.faltantes.length} {o.faltantes.length === 1 ? 'producto ya no está' : 'productos ya no están'}</Texto> : <Texto variante="nota" tono="marca">Repetir</Texto>}
                  </Pressable>
                ))}
              </ScrollView>
            </Seccion>
          ) : null}

          {!categoriaId && porCalificar ? (
            <Pressable
              onPress={() => router.push(`/pedido/${porCalificar.id}`)}
              accessibilityRole="button"
              accessibilityLabel={`Calificar tu pedido de ${porCalificar.localNombre}`}
              style={({ pressed }) => [{ marginTop: espacio[6], borderRadius: radio.lg, padding: espacio[5], flexDirection: 'row', alignItems: 'center', gap: espacio[4], borderWidth: 1, borderColor: c.lineaFuerte, backgroundColor: c.superficie }, pressed && { opacity: 0.92 }]}
            >
              <View style={{ flex: 1, gap: espacio[1] }}>
                <Texto variante="titulo">¿Cómo estuvo lo que pediste?</Texto>
                <Texto variante="nota" tono="secundario">{porCalificar.localNombre}. Tu opinión llega al comercio sin tu nombre.</Texto>
              </View>
              <Texto variante="enfasis" tono="marca">Calificar</Texto>
            </Pressable>
          ) : null}

          {(!categoriaId ? anuncios?.banners ?? [] : []).map((b) => (
            <Pressable
              key={b.id}
              accessibilityRole={b.comercio ? 'link' : 'image'}
              accessibilityLabel={b.titulo}
              onPress={() => { void anuncioEvento(b.id, 'clic'); if (b.comercio) router.push(`/local/${b.comercio}`); }}
              style={{ marginTop: espacio[4], borderRadius: radio.lg, overflow: 'hidden', borderWidth: 1, borderColor: c.linea, backgroundColor: c.superficie }}
            >
              <Image source={{ uri: b.imagen }} accessibilityIgnoresInvertColors style={{ width: '100%', aspectRatio: 16 / 7, backgroundColor: c.superficieHundida }} resizeMode="cover" />
              <View style={{ padding: espacio[3] }}><Texto variante="enfasis">{b.titulo}</Texto><Texto variante="micro" tono="terciario">Publicidad</Texto></View>
            </Pressable>
          ))}

          {locales ? (
            <>
            {!categoriaId && destacados.length > 0 ? (
              <Seccion titulo="Destacados">
                <View style={s.grilla}>
                  {destacados.map((d) => (
                    <TarjetaComercio key={d.anuncio} local={d.local} ahora={ahora} onPress={() => { void anuncioEvento(d.anuncio, 'clic'); router.push(`/local/${d.local.id}`); }} />
                  ))}
                </View>
              </Seccion>
            ) : null}
            {!categoriaId && localesFavoritos.length > 0 ? (
              <Seccion titulo="Tus favoritos">
                <View style={s.grilla}>
                  {localesFavoritos.map((l) => (
                    <TarjetaComercio key={l.id} local={l} ahora={ahora} onPress={() => router.push(`/local/${l.id}`)} />
                  ))}
                </View>
              </Seccion>
            ) : null}
            <Seccion destacado titulo={rubroElegido ?? 'Comercios y servicios'}>
              <View style={s.filtros}>
                <Chip texto="Abiertos ahora" conmutador seleccionado={soloAbiertos} onPress={() => setSoloAbiertos(!soloAbiertos)} />
                {categoriaId ? <Chip texto="Quitar filtro de rubro" accion seleccionado={false} icono="cerrar" onPress={() => setCategoriaId(null)} /> : null}
              </View>
              <View style={s.grilla}>
                {localesFiltrados.map((l) => (
                  <TarjetaComercio key={l.id} local={l} ahora={ahora} onPress={() => router.push(`/local/${l.id}`)} />
                ))}
              </View>
              {localesFiltrados.length === 0 ? (
              <EstadoVacio icono="buscar" titulo={soloAbiertos ? 'No hay comercios abiertos en esta selección' : rubroElegido ? `Todavía no hay locales de ${rubroElegido.toLowerCase()}` : 'Todavía no hay comercios'}
                texto={soloAbiertos ? 'Mirá todos los locales para consultar cuándo vuelven a abrir.' : 'Probá con otro rubro.'}
                accion={soloAbiertos ? <Boton texto="Ver todos los horarios" variante="secundario" onPress={() => setSoloAbiertos(false)} /> : undefined} />
            ) : null}
            {localesFiltrados.length > 0 && locales.every((l) => l.ficticio) ? (
                <Texto variante="nota" tono="terciario">
                  Estos comercios son de prueba mientras sumamos los primeros locales de la ciudad.
                </Texto>
              ) : null}
            </Seccion>
            </>
          ) : null}
        </>
      ) : null}
      <PieLegal />
    </Pantalla>
  );
}

const s = StyleSheet.create({
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', columnGap: 8, rowGap: 4, paddingVertical: 10, borderBottomWidth: 1 },
  identidad: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 },
  direccion: { flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: 4, paddingHorizontal: 2, maxWidth: 220, flexShrink: 1 },
  acciones: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  carritoCompacto: { minWidth: 48, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3, paddingHorizontal: 8, borderRadius: 12 },
  portada: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 18, backgroundColor: '#002D69', borderRadius: 20, overflow: 'hidden' },
  textoPortada: { flexGrow: 1, flexBasis: 320, maxWidth: '100%', justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 28, gap: 10 },
  textoPortadaCompacta: { flexBasis: '100%', paddingHorizontal: 18, paddingVertical: 18, gap: 6 },
  tituloPortada: { color: '#FFFFFF', fontSize: 44, lineHeight: 48, letterSpacing: -1.8, maxWidth: 390 },
  tituloCompacto: { fontSize: 32, lineHeight: 36, letterSpacing: -0.9 },
  fotoPortada: { flexGrow: 2, flexBasis: 340, maxWidth: '100%', minHeight: 182 },
  busqueda: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', marginTop: espacio[5], gap: espacio[3] },
  entradaBusqueda: { flexBasis: 400, flexGrow: 1, maxWidth: '100%' },
  filtros: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  grilla: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio[4] },
});
