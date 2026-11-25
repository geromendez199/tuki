import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, Seccion, Grupo, Fila } from '@tuki/core/src/ui/Estructura';
import { Campo, Chip, GrupoChips } from '@tuki/core/src/ui/Controles';
import { EstadoCarga, EstadoError, EstadoVacio } from '@tuki/core/src/ui/Estados';
import { Texto } from '@tuki/core/src/ui/Texto';
import { Icon } from '@tuki/core/src/ui/Icon';
import { TukiLogo } from '@tuki/core/src/ui/TukiMark';
import { useTema } from '@tuki/core/src/ui/tema';
import { useAhora } from '@tuki/core/src/ui/useAhora';
import { espacio, radio } from '@tuki/core/src/ui/tokens';
import { useCatalogo, useFavoritos } from '@tuki/core/src/backend/consultas';
import { buscarOfertas } from '@tuki/core/src/domain/buscarOfertas';
import { textoHorario } from '@tuki/core/src/domain/clock';
import { CATEGORIAS, categoriaDeRubro, esGastronomia } from '@tuki/core/src/domain/rubros';
import { formatPesos } from '@tuki/core/src/domain/money';

const SUGERENCIAS = ['Pizza', 'Tarta', 'Ñoquis', 'Cuaderno'];

export default function Inicio() {
  const router = useRouter();
  const { c } = useTema();
  const ahora = useAhora();
  const { data: locales, isLoading, error, refetch, isRefetching } = useCatalogo();
  const favoritos = useFavoritos();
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
        <Texto variante="etiqueta" tono="secundario">
          Rafaela
        </Texto>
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
          <Pressable
            onPress={() => router.push('/cena')}
            accessibilityRole="button"
            accessibilityHint="Abre el armado de una cena para varios"
            style={({ pressed }) => [s.cena, { backgroundColor: c.acento }, pressed && { opacity: 0.92 }]}
          >
            <View style={{ flex: 1, gap: espacio[1] }}>
              <Texto variante="titulo" tono="sobreAcento">
                ¿Qué pedimos?
              </Texto>
              <Texto variante="nota" tono="sobreAcento">
                Decinos cuántos son y cuánto quieren gastar. Te armamos opciones de un solo local.
              </Texto>
            </View>
            <View style={[s.flechaCena, { borderColor: c.sobreAcento }]}>
              <Icon name="flecha" color={c.sobreAcento} size={22} />
            </View>
          </Pressable>

          {locales ? (
            <>
            {localesFavoritos.length > 0 ? (
              <Seccion titulo="Tus favoritos">
                <Grupo>
                  {localesFavoritos.map((l) => (
                    <Fila key={l.id} icono="favorito" titulo={l.nombre} detalle={`${l.rubro} · ${textoHorario(l.horario, ahora)}`} onPress={() => router.push(`/local/${l.id}`)} />
                  ))}
                </Grupo>
              </Seccion>
            ) : null}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel="Rubros" style={{ marginTop: espacio[2] }} contentContainerStyle={{ gap: espacio[2], paddingRight: espacio[4] }}>
              <Chip texto="Todos" seleccionado={!categoriaElegida} onPress={() => setCategoriaId(null)} />
              {CATEGORIAS.map((c) => (
                <Chip key={c.id} texto={c.nombre} seleccionado={categoriaElegida?.id === c.id} onPress={() => setCategoriaId(c.id)} />
              ))}
            </ScrollView>
            <Seccion titulo={categoriaElegida ? categoriaElegida.nombre : 'Comercios y servicios'}>
              <Grupo>
                {localesFiltrados.map((l) => (
                  <Fila
                    key={l.id}
                    icono={esGastronomia(l.rubro) ? 'comida' : 'tienda'}
                    titulo={l.nombre}
                    detalle={`${l.rubro} · ${textoHorario(l.horario, ahora)}`}
                    onPress={() => router.push(`/local/${l.id}`)}
                  />
                ))}
              </Grupo>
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
    </Pantalla>
  );
}

const s = StyleSheet.create({
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: espacio[4] },
  cena: {
    marginTop: espacio[6],
    borderRadius: radio.lg,
    padding: espacio[5],
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio[4],
  },
  flechaCena: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
