// Selector de estrellas accesible (grupo de opciones, objetivos de 48 px, el valor se dice con palabras).
import { Pressable, View } from 'react-native';
import { Icon } from './Icon';
import { Texto } from './Texto';
import { useTema } from './tema';
import { espacio } from './tokens';
// Palabras que acompañan cada estrella: el valor no se comunica solo con el color.
const ETIQUETA_ESTRELLAS: Record<number, string> = { 1: 'Muy mal', 2: 'Mal', 3: 'Regular', 4: 'Bien', 5: 'Muy bien' };

export function Estrellas({ etiqueta, valor, onCambio }: { etiqueta: string; valor: number | null; onCambio: (v: number) => void }) {
  const { c } = useTema();
  return (
    <View style={{ gap: espacio[2] }} accessibilityRole="radiogroup" accessibilityLabel={etiqueta}>
      <Texto variante="etiqueta">{etiqueta}</Texto>
      <View style={{ flexDirection: 'row', gap: espacio[1] }}>
        {[1, 2, 3, 4, 5].map((n) => {
          const activa = valor !== null && n <= valor;
          return (
            <Pressable
              key={n}
              onPress={() => onCambio(n)}
              accessibilityRole="radio"
              accessibilityState={{ checked: valor === n }}
              accessibilityLabel={`${n} ${n === 1 ? 'estrella' : 'estrellas'}, ${ETIQUETA_ESTRELLAS[n]}`}
              hitSlop={4}
              style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}
            >
              <Icon name={activa ? 'estrellaLlena' : 'estrella'} size={30} color={activa ? c.marca : c.texto3} />
            </Pressable>
          );
        })}
      </View>
      <Texto variante="nota" tono="secundario">{valor ? ETIQUETA_ESTRELLAS[valor] : 'Tocá una estrella'}</Texto>
    </View>
  );
}
