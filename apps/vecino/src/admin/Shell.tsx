// Estructura del panel: en escritorio, navegación lateral fija; en celular, una fila de secciones deslizable.
import { Pressable, ScrollView, View, useWindowDimensions, type ViewStyle } from 'react-native';
import { Icon, type IconName } from '@tuki/core/src/ui/Icon';
import { Texto } from '@tuki/core/src/ui/Texto';
import { useTema } from '@tuki/core/src/ui/tema';
import { espacio, radio, TOQUE_MIN } from '@tuki/core/src/ui/tokens';

export type Seccion = 'resumen' | 'pedidos' | 'comercios' | 'repartidores' | 'reclamos' | 'precios' | 'auditoria';
export const SECCIONES: { id: Seccion; texto: string; icono: IconName }[] = [
  { id: 'resumen', texto: 'Resumen', icono: 'inicio' },
  { id: 'pedidos', texto: 'Pedidos', icono: 'cocina' },
  { id: 'comercios', texto: 'Comercios', icono: 'tienda' },
  { id: 'repartidores', texto: 'Repartidores', icono: 'reparto' },
  { id: 'reclamos', texto: 'Reclamos', icono: 'reclamo' },
  { id: 'precios', texto: 'Precios', icono: 'pago' },
  { id: 'auditoria', texto: 'Auditoría', icono: 'nota' },
];

export function NavAdmin({ actual, onIr }: { actual: Seccion; onIr: (s: Seccion) => void }) {
  const { c } = useTema();
  const { width } = useWindowDimensions();
  const lateral = width >= 1024;
  if (!lateral) {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel="Secciones del panel" contentContainerStyle={{ gap: espacio[2], paddingRight: espacio[4] }}>
        {SECCIONES.map((s) => (
          <Pressable
            key={s.id}
            onPress={() => onIr(s.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: actual === s.id }}
            style={{ height: TOQUE_MIN, paddingHorizontal: espacio[4], borderRadius: radio.pill, borderWidth: 1, borderColor: actual === s.id ? c.marca : c.linea, backgroundColor: actual === s.id ? c.marcaSuave : c.superficie, justifyContent: 'center' }}
          >
            <Texto variante="etiqueta">{s.texto}</Texto>
          </Pressable>
        ))}
      </ScrollView>
    );
  }
  return null;
}

// Columna lateral del escritorio. Se muestra junto al contenido en pantallas de 1024 px o más.
export function MenuLateral({ actual, onIr }: { actual: Seccion; onIr: (s: Seccion) => void }) {
  const { c } = useTema();
  return (
    <View accessibilityRole="menu" style={{ width: 220, gap: espacio[1], paddingTop: espacio[4], borderRightWidth: 1, borderColor: c.linea, paddingRight: espacio[3] }}>
      {SECCIONES.map((s) => {
        const sel = actual === s.id;
        const estilo: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: espacio[3], minHeight: TOQUE_MIN, paddingHorizontal: espacio[3], borderRadius: radio.md, backgroundColor: sel ? c.marcaSuave : 'transparent' };
        return (
          <Pressable key={s.id} onPress={() => onIr(s.id)} accessibilityRole="menuitem" accessibilityState={{ selected: sel }} style={estilo}>
            <Icon name={s.icono} size={20} color={sel ? c.marca : c.texto2} />
            <Texto variante="etiqueta" tono={sel ? 'marca' : 'principal'}>{s.texto}</Texto>
          </Pressable>
        );
      })}
    </View>
  );
}
