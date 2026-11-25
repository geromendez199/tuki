// Fila de pestañas deslizable (una pestaña por negocio o por sección del negocio).
import { Pressable, ScrollView } from 'react-native';
import { Texto } from '@tuki/core/src/ui/Texto';
import { useTema } from '@tuki/core/src/ui/tema';
import { espacio, radio, TOQUE_MIN } from '@tuki/core/src/ui/tokens';

export function Pestanas<T extends string>({ opciones, actual, onCambio, etiqueta }: { opciones: { id: T; texto: string }[]; actual: T; onCambio: (id: T) => void; etiqueta: string }) {
  const { c } = useTema();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" accessibilityLabel={etiqueta} contentContainerStyle={{ gap: espacio[2], paddingRight: espacio[4] }}>
      {opciones.map((o) => {
        const sel = o.id === actual;
        return (
          <Pressable
            key={o.id}
            onPress={() => onCambio(o.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: sel }}
            style={{ minHeight: TOQUE_MIN, paddingHorizontal: espacio[4], borderRadius: radio.pill, borderWidth: 1, borderColor: sel ? c.marca : c.linea, backgroundColor: sel ? c.marcaSuave : c.superficie, justifyContent: 'center' }}
          >
            <Texto variante="etiqueta" tono={sel ? 'marca' : 'principal'}>{o.texto}</Texto>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
