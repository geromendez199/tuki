import React, { useState } from 'react';
import { urlImagen } from '../domain/imagenes';
import {
  useWindowDimensions,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type ViewStyle,
  Image,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from './Icon';
import { Texto } from './Texto';
import { useTema } from './tema';
import { ANCHO_ESCRITORIO, ANCHO_LECTURA, espacio, PUNTO_ESCRITORIO, radio, TOQUE_MIN } from './tokens';

function useAnchoLectura(): number {
  const { width } = useWindowDimensions();
  return width >= PUNTO_ESCRITORIO ? ANCHO_ESCRITORIO : ANCHO_LECTURA;
}

// ---------------------------------------------------------------- Pantalla
// Contenedor con márgenes del sistema, scroll, ancho de lectura en tablets/escritorio
// y un pie fijo opcional que sube con el teclado.
export function Pantalla({
  children,
  barra,
  pie,
  anchoMaximo,
  sinScroll,
  conTabs,
  refrescando,
  onRefrescar,
}: {
  children: React.ReactNode;
  barra?: React.ReactNode;
  pie?: React.ReactNode;
  anchoMaximo?: number;
  sinScroll?: boolean;
  conTabs?: boolean;
  refrescando?: boolean;
  onRefrescar?: () => void;
}) {
  const { c } = useTema();
  const anchoPorDefecto = useAnchoLectura();
  const anchoMax = anchoMaximo ?? anchoPorDefecto;
  const contenido = (
    <View style={s.columna}>
      <View style={[s.lectura, { maxWidth: anchoMax }]}>{children}</View>
    </View>
  );
  return (
    <SafeAreaView edges={conTabs || pie ? ['top'] : ['top', 'bottom']} style={{ flex: 1, backgroundColor: c.fondo }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {barra}
        {sinScroll ? (
          <View style={{ flex: 1 }}>{contenido}</View>
        ) : (
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={s.scroll}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            refreshControl={
              onRefrescar ? (
                <RefreshControl refreshing={!!refrescando} onRefresh={onRefrescar} tintColor={c.texto2} colors={[c.marca]} />
              ) : undefined
            }
          >
            {contenido}
          </ScrollView>
        )}
        {pie}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ---------------------------------------------------------------- Barra superior
export function BarraSuperior({
  titulo,
  subtitulo,
  onVolver,
  derecha,
}: {
  titulo: string;
  subtitulo?: string;
  onVolver?: () => void;
  derecha?: React.ReactNode;
}) {
  const { c } = useTema();
  const anchoMax = useAnchoLectura();
  const [foco, setFoco] = useState(false);
  return (
    <View style={[s.barra, { borderBottomColor: c.linea }]}>
      <View style={[s.barraInterior, { maxWidth: anchoMax + espacio[8] }]}>
        {onVolver ? (
          <Pressable
            onPress={onVolver}
            onFocus={() => setFoco(true)}
            onBlur={() => setFoco(false)}
            accessibilityRole="button"
            accessibilityLabel="Volver"
            hitSlop={8}
            style={({ pressed }) => [
              s.volver,
              pressed && { backgroundColor: c.superficieHundida },
              foco && ({ outlineColor: c.foco, outlineWidth: 2, outlineStyle: 'solid' } as ViewStyle),
            ]}
          >
            <Icon name="volver" size={26} />
          </Pressable>
        ) : null}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Texto variante="enfasis" numberOfLines={1} accessibilityRole="header">
            {titulo}
          </Texto>
          {subtitulo ? (
            <Texto variante="nota" tono="secundario" numberOfLines={1}>
              {subtitulo}
            </Texto>
          ) : null}
        </View>
        {derecha}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------- Encabezado grande (pantallas raíz)
export function Encabezado({ titulo, bajada, derecha }: { titulo: string; bajada?: string; derecha?: React.ReactNode }) {
  return (
    <View style={s.encabezado}>
      <View style={{ flex: 1, gap: espacio[1] }}>
        <Texto variante="display" accessibilityRole="header">
          {titulo}
        </Texto>
        {bajada ? (
          <Texto variante="cuerpo" tono="secundario">
            {bajada}
          </Texto>
        ) : null}
      </View>
      {derecha}
    </View>
  );
}

// ---------------------------------------------------------------- Sección
export function Seccion({
  titulo,
  children,
  accion,
  sinMargen,
  destacado,
}: {
  titulo?: string;
  children: React.ReactNode;
  accion?: React.ReactNode;
  sinMargen?: boolean;
  destacado?: boolean;
}) {
  return (
    <View style={[s.seccion, sinMargen && { marginTop: 0 }]}>
      {titulo ? (
        <View style={s.seccionTitulo}>
          <Texto variante={destacado ? "titulo" : "etiqueta"} tono={destacado ? "principal" : "secundario"} accessibilityRole="header" style={{ flex: 1 }}>
            {titulo}
          </Texto>
          {accion}
        </View>
      ) : null}
      {children}
    </View>
  );
}

// ---------------------------------------------------------------- Grupo de filas (lista con divisores)
export function Grupo({ children }: { children: React.ReactNode }) {
  const { c } = useTema();
  const hijos = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={[s.grupo, { backgroundColor: c.superficie, borderColor: c.linea }]}>
      {hijos.map((h, i) => (
        <View key={i}>
          {i > 0 ? <View style={[s.divisorInterno, { backgroundColor: c.linea }]} /> : null}
          {h}
        </View>
      ))}
    </View>
  );
}

export function Fila({
  titulo,
  detalle,
  valor,
  icono,
  imagen,
  onPress,
  etiquetaAccesible,
  destacado,
  derecha,
}: {
  titulo: string;
  detalle?: string;
  valor?: string;
  icono?: IconName;
  imagen?: string | null;
  onPress?: () => void;
  etiquetaAccesible?: string;
  destacado?: boolean;
  derecha?: React.ReactNode;
}) {
  const { c } = useTema();
  const [foco, setFoco] = useState(false);
  const cuerpo = (
    <>
      {imagen ? (
        // Decorativa: el nombre del producto ya se lee en el texto de la fila.
        <Image source={{ uri: urlImagen(imagen, 80)! }} style={s.imagenFila} resizeMode="cover" accessible={false} accessibilityElementsHidden />
      ) : icono ? (
        <View style={[s.iconoFila, { backgroundColor: c.superficieHundida }]}>
          <Icon name={icono} size={20} color={c.texto2} />
        </View>
      ) : null}
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Texto variante={destacado ? 'enfasis' : 'cuerpo'} numberOfLines={2}>
          {titulo}
        </Texto>
        {detalle ? (
          <Texto variante="nota" tono="secundario" numberOfLines={3}>
            {detalle}
          </Texto>
        ) : null}
      </View>
      {valor ? (
        <Texto variante="enfasis" tabular>
          {valor}
        </Texto>
      ) : null}
      {derecha}
      {onPress ? <Icon name="flecha" size={20} color={c.texto3} /> : null}
    </>
  );
  if (!onPress) return <View style={s.fila}>{cuerpo}</View>;
  return (
    <Pressable
      onPress={onPress}
      onFocus={() => setFoco(true)}
      onBlur={() => setFoco(false)}
      accessibilityRole="button"
      accessibilityLabel={etiquetaAccesible}
      style={({ pressed }) => [
        s.fila,
        pressed && { backgroundColor: c.superficieHundida },
        foco && ({ outlineColor: c.foco, outlineWidth: 2, outlineOffset: -2, outlineStyle: 'solid' } as ViewStyle),
      ]}
    >
      {cuerpo}
    </Pressable>
  );
}

// ---------------------------------------------------------------- Pie fijo con la acción principal (zona del pulgar)
export function Pie({ children }: { children: React.ReactNode }) {
  const { c } = useTema();
  const anchoMax = useAnchoLectura();
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.pie, { backgroundColor: c.fondo, borderTopColor: c.linea, paddingBottom: Math.max(insets.bottom, espacio[3]) }]}>
      <View style={[s.lectura, { gap: espacio[2], maxWidth: anchoMax }]}>{children}</View>
    </View>
  );
}

const s = StyleSheet.create({
  scroll: { flexGrow: 1, paddingBottom: espacio[10] },
  columna: { width: '100%', alignItems: 'center' },
  lectura: { width: '100%', maxWidth: ANCHO_LECTURA, paddingHorizontal: espacio[4], alignSelf: 'center' },
  barra: { borderBottomWidth: StyleSheet.hairlineWidth, alignItems: 'center' },
  barraInterior: {
    width: '100%',
    maxWidth: ANCHO_LECTURA + espacio[8],
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio[1],
    minHeight: 56,
    paddingHorizontal: espacio[2],
  },
  volver: { width: TOQUE_MIN, height: TOQUE_MIN, borderRadius: radio.md, alignItems: 'center', justifyContent: 'center' },
  encabezado: { flexDirection: 'row', alignItems: 'flex-start', gap: espacio[3], paddingTop: espacio[6], paddingBottom: espacio[2] },
  seccion: { marginTop: espacio[8], gap: espacio[3] },
  seccionTitulo: { flexDirection: 'row', alignItems: 'center', gap: espacio[2] },
  grupo: { borderRadius: radio.lg, borderWidth: 1, overflow: 'hidden' },
  divisorInterno: { height: 1, marginLeft: espacio[4] },
  fila: {
    minHeight: 60,
    paddingHorizontal: espacio[4],
    paddingVertical: espacio[3],
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio[3],
  },
  iconoFila: { width: 40, height: 40, borderRadius: radio.md, alignItems: 'center', justifyContent: 'center' },
  imagenFila: { width: 80, height: 80, borderRadius: radio.lg, backgroundColor: '#E9E2D2' },
  pie: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: espacio[3], alignItems: 'center' },
});
