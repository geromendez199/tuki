import { useState } from 'react';
import { useEffect, useRef } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, Seccion, Grupo, Fila } from '@tuki/core/src/ui/Estructura';
import { Campo, Chip, GrupoChips } from '@tuki/core/src/ui/Controles';
import { EstadoCarga, EstadoError, EstadoVacio } from '@tuki/core/src/ui/Estados';
import { Texto } from '@tuki/core/src/ui/Texto';
import { TukiLogo } from '@tuki/core/src/ui/TukiMark';
import { useTema } from '@tuki/core/src/ui/tema';
import { useAhora } from '@tuki/core/src/ui/useAhora';
import { espacio, radio } from '@tuki/core/src/ui/tokens';
import { Campana } from '@tuki/core/src/ui/Campana';
import { useAnuncios, useCatalogo, useFavoritos, useMisCalificaciones, useMisPedidos } from '@tuki/core/src/backend/consultas';
import { anuncioEvento } from '@tuki/core/src/backend/api';
import { pedidoParaCalificar } from '@tuki/core/src/domain/calificaciones';
import { pedidosParaRepetir, textoHace } from '@tuki/core/src/domain/repetir';
import { useCarrito } from '@tuki/core/src/state/carrito';
import { buscarOfertas } from '@tuki/core/src/domain/buscarOfertas';
import { textoHorario } from '@tuki/core/src/domain/clock';
import { CATEGORIAS, categoriaDeRubro, esGastronomia } from '@tuki/core/src/domain/rubros';
import { formatPesos } from '@tuki/core/src/domain/money';
import { PieLegal } from '@tuki/core/src/ui/PieLegal';
import { TarjetaComercio } from '@tuki/core/src/ui/TarjetaComercio';

const SUGERENCIAS = ['Pizza', 'Tarta', 'Ñoquis', 'Cuaderno'];

export default function Inicio() {
  const router = useRouter();
  const { c } = useTema();
  const ahora = useAhora();
  const { data: locales, isLoading, error, refetch, isRefetching } = useCatalogo();
  const favoritos = useFavoritos();
  const anuncios = useAnuncios().data;
  const misPedidos = useMisPedidos().data;
  const misCalificaciones = useMisCalificaciones().data;
  const { elegir } = useCarrito();
  const paraRepetir = misPedidos && locales ? pedidosParaRepetir(misPedidos, locales) : [];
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
  const [categoriaId, setCategoriaId] = useState<string | null>(null);
  const categoriaElegida = CATEGORIAS.find((c) => c.id === categoriaId) ?? null;
  const localesFiltrados = categoriaElegida
    ? (locales ?? []).filter((l) => categoriaDeRubro(l.rubro)?.id === categoriaElegida.id)
    : (locales ?? []);
  const buscando = consulta.trim().length > 0;
  const resultados = buscando ? buscarOfertas(consulta, locales ?? []) : [];

  return (
    <Pantalla conTabs refrescando={isRefetching} onRefrescar={() => refetch()}>
      <View style={s.cabecera}>
        <TukiLogo size={30} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio[2] }}>
          <Texto variante="etiqueta" tono="secundario">
            Rafaela
          </Texto>
          <Campana />
        </View>
      </View>

      <Texto variante="display" accessibilityRole="header" style={{ marginTop: espacio[6] }}>
        ¿Qué necesitás?
      </Texto>
      <View style={{ marginTop: espacio[4], gap: espacio[3] }}>
        <Campo
          etiqueta="Buscar un producto, un plato o un local"
          valor={consulta}
          onCambio={setConsulta}
          placeholder="Pizza, tarta, cuaderno…"
          icono="buscar"
          autoCapitalize="none"
          testID="buscar"
        />
        {!buscando ? (
          <GrupoChips etiqueta="Búsquedas sugeridas" acciones>
            {SUGERENCIAS.map((s) => (
              <Chip key={s} texto={s} seleccionado={false} accion onPress={() => setConsulta(s)} />
            ))}
          </GrupoChips>
        ) : null}
      </View>

      {isLoading ? <EstadoCarga etiqueta="Cargando locales" /> : null}
      {error && !locales ? <EstadoError error={error} onReintentar={() => refetch()} /> : null}

      {buscando && locales ? (
        <Seccion titulo={resultados.length ? `${resultados.length} resultado${resultados.length === 1 ? '' : 's'}` : undefined}>
          {resultados.length === 0 ? (
            <EstadoVacio
              icono="buscar"
              titulo={`Nada para "${consulta.trim()}" todavía`}
              texto="Probá con otra palabra. Por ahora hay pocos comercios cargados en Rafaela."
            />
          ) : (
            <Grupo>
              {resultados.map((h) => (
                <Fila
                  key={h.clave}
                  icono={esGastronomia(h.local.rubro) ? 'comida' : 'tienda'}
                  titulo={h.plato ? h.plato.nombre : h.local.nombre}
                  detalle={h.plato ? `${h.local.nombre} · ${textoHorario(h.local.horario, ahora)}` : textoHorario(h.local.horario, ahora)}
                  valor={h.plato ? formatPesos(h.plato.precio) : undefined}
                  onPress={() => router.push(`/local/${h.local.id}`)}
                />
              ))}
            </Grupo>
          )}
        </Seccion>
      ) : null}

      {!buscando ? (
        <>
          {paraRepetir.length > 0 ? (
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

          {porCalificar ? (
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

          {(anuncios?.banners ?? []).map((b) => (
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
            {destacados.length > 0 ? (
              <Seccion titulo="Destacados">
                <View>
                  {destacados.map((d) => (
                    <TarjetaComercio key={d.anuncio} local={d.local} ahora={ahora} onPress={() => { void anuncioEvento(d.anuncio, 'clic'); router.push(`/local/${d.local.id}`); }} />
                  ))}
                </View>
              </Seccion>
            ) : null}
            {localesFavoritos.length > 0 ? (
              <Seccion titulo="Tus favoritos">
                <View>
                  {localesFavoritos.map((l) => (
                    <TarjetaComercio key={l.id} local={l} ahora={ahora} onPress={() => router.push(`/local/${l.id}`)} />
                  ))}
                </View>
              </Seccion>
            ) : null}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel="Rubros" style={{ marginTop: espacio[2] }} contentContainerStyle={{ gap: espacio[2], paddingRight: espacio[4] }}>
              <Chip texto="Todos" seleccionado={!categoriaElegida} onPress={() => setCategoriaId(null)} />
              {CATEGORIAS.map((c) => (
                <Chip key={c.id} texto={c.nombre} seleccionado={categoriaElegida?.id === c.id} onPress={() => setCategoriaId(c.id)} />
              ))}
            </ScrollView>
            <Seccion titulo={categoriaElegida ? categoriaElegida.nombre : 'Comercios y servicios'}>
              <View>
                {localesFiltrados.map((l) => (
                  <TarjetaComercio key={l.id} local={l} ahora={ahora} onPress={() => router.push(`/local/${l.id}`)} />
                ))}
              </View>
              {localesFiltrados.length === 0 ? (
              <EstadoVacio icono="buscar" titulo={`Todavía no hay comercios de ${categoriaElegida?.nombre ?? 'este rubro'}`} texto="Estamos sumando los primeros locales de la ciudad. Mientras tanto, mirá los otros rubros." />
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
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: espacio[4] },
});
