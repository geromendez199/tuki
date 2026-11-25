// Estructura de la consola: barra superior con marca y cuenta, menú lateral agrupado (escritorio) y pestañas (celular).
// Los contadores salen del resumen del servidor; si no hay pendientes no se muestra nada.
import { Pressable, ScrollView, View, useWindowDimensions, type ViewStyle } from 'react-native';
import { Icon, type IconName } from '@tuki/core/src/ui/Icon';
import { Texto } from '@tuki/core/src/ui/Texto';
import { TukiLogo } from '@tuki/core/src/ui/TukiMark';
import { useTema } from '@tuki/core/src/ui/tema';
import { espacio, radio, TOQUE_MIN } from '@tuki/core/src/ui/tokens';

export type Seccion = 'resumen' | 'pedidos' | 'reclamos' | 'comercios' | 'altas' | 'repartidores' | 'auditoria';
export type Contadores = Partial<Record<Seccion, number>>;

interface Item { id: Seccion; texto: string; icono: IconName }
export const GRUPOS: { titulo: string; items: Item[] }[] = [
  { titulo: 'Operación', items: [
    { id: 'resumen', texto: 'Resumen', icono: 'inicio' },
    { id: 'pedidos', texto: 'Pedidos', icono: 'cocina' },
    { id: 'reclamos', texto: 'Reclamos', icono: 'reclamo' },
  ] },
  { titulo: 'Red', items: [
    { id: 'comercios', texto: 'Comercios', icono: 'tienda' },
    { id: 'altas', texto: 'Altas de comercio', icono: 'nota' },
    { id: 'repartidores', texto: 'Repartidores', icono: 'reparto' },
  ] },
  { titulo: 'Sistema', items: [{ id: 'auditoria', texto: 'Auditoría', icono: 'llave' }] },
];
export const TITULOS: Record<Seccion, string> = Object.fromEntries(GRUPOS.flatMap((g) => g.items.map((i) => [i.id, i.texto]))) as Record<Seccion, string>;

function Contador({ n }: { n: number | undefined }) {
  const { c } = useTema();
  if (!n) return null;
  return (
    <View accessibilityLabel={`${n} pendientes`} style={{ minWidth: 22, height: 22, paddingHorizontal: 6, borderRadius: radio.pill, backgroundColor: c.alerta, alignItems: 'center', justifyContent: 'center' }}>
      <Texto variante="nota" style={{ fontWeight: '700', color: '#1B1B1B' }}>{n > 99 ? '99+' : n}</Texto>
    </View>
  );
}

/** Barra superior: marca a la izquierda, cuenta y salida a la derecha. */
export function BarraAdmin({ cuenta, onSalir }: { cuenta: string; onSalir: () => void }) {
  const { c } = useTema();
  const { width } = useWindowDimensions();
  const ancho = width >= 700;
  return (
    <View accessibilityRole="header" style={{ flexDirection: 'row', alignItems: 'center', gap: espacio[3], minHeight: 64, paddingHorizontal: espacio[4], borderBottomWidth: 1, borderColor: c.linea, backgroundColor: c.superficie }}>
      <TukiLogo size={28} />
      <View style={{ paddingHorizontal: espacio[3], paddingVertical: 4, borderRadius: radio.pill, backgroundColor: c.marcaSuave }}>
        <Texto variante="etiqueta" tono="marca">Administración</Texto>
      </View>
      <View style={{ flex: 1 }} />
      {ancho ? (
        <View style={{ alignItems: 'flex-end' }}>
          <Texto variante="etiqueta" numberOfLines={1}>{cuenta}</Texto>
          <Texto variante="nota" tono="secundario">Atención Tuki</Texto>
        </View>
      ) : null}
      <Pressable onPress={onSalir} accessibilityRole="button" accessibilityLabel="Salir del panel y volver a la app" style={{ minHeight: TOQUE_MIN, paddingHorizontal: espacio[3], borderRadius: radio.md, borderWidth: 1, borderColor: c.linea, justifyContent: 'center' }}>
        <Texto variante="etiqueta">Salir</Texto>
      </Pressable>
    </View>
  );
}

export function MenuLateral({ actual, onIr, contadores }: { actual: Seccion; onIr: (s: Seccion) => void; contadores: Contadores }) {
  const { c } = useTema();
  return (
    <View accessibilityRole="menu" style={{ width: 248, gap: espacio[5], paddingVertical: espacio[4], paddingRight: espacio[3], borderRightWidth: 1, borderColor: c.linea }}>
      {GRUPOS.map((g) => (
        <View key={g.titulo} style={{ gap: espacio[1] }}>
          <Texto variante="nota" tono="terciario" style={{ paddingHorizontal: espacio[3], letterSpacing: 0.6, textTransform: 'uppercase' }}>{g.titulo}</Texto>
          {g.items.map((s) => {
            const sel = actual === s.id;
            const estilo: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: espacio[3], minHeight: TOQUE_MIN, paddingHorizontal: espacio[3], borderRadius: radio.md, backgroundColor: sel ? c.marcaSuave : 'transparent' };
            return (
              <Pressable key={s.id} onPress={() => onIr(s.id)} accessibilityRole="menuitem" accessibilityState={{ selected: sel }} style={estilo}>
                <Icon name={s.icono} size={20} color={sel ? c.marca : c.texto2} />
                <Texto variante="etiqueta" tono={sel ? 'marca' : 'principal'} style={{ flex: 1 }}>{s.texto}</Texto>
                <Contador n={contadores[s.id]} />
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

export function NavAdmin({ actual, onIr, contadores }: { actual: Seccion; onIr: (s: Seccion) => void; contadores: Contadores }) {
  const { c } = useTema();
  const todos = GRUPOS.flatMap((g) => g.items);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" accessibilityLabel="Secciones del panel" contentContainerStyle={{ gap: espacio[2], paddingRight: espacio[4] }}>
      {todos.map((s) => {
        const sel = actual === s.id;
        return (
          <Pressable key={s.id} onPress={() => onIr(s.id)} accessibilityRole="tab" accessibilityState={{ selected: sel }} style={{ flexDirection: 'row', alignItems: 'center', gap: espacio[2], minHeight: TOQUE_MIN, paddingHorizontal: espacio[4], borderRadius: radio.pill, borderWidth: 1, borderColor: sel ? c.marca : c.linea, backgroundColor: sel ? c.marcaSuave : c.superficie }}>
            <Texto variante="etiqueta" tono={sel ? 'marca' : 'principal'}>{s.texto}</Texto>
            <Contador n={contadores[s.id]} />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
