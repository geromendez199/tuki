// Campana de notificaciones con cantidad sin leer. Lleva a /notificaciones. El número se dice con palabras para lectores de pantalla.
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Icon } from './Icon';
import { Texto } from './Texto';
import { useTema } from './tema';
import { useNotificaciones } from '../backend/consultas';
import { etiquetaCampana, sinLeer } from '../domain/notificaciones';

export function Campana() {
  const router = useRouter();
  const { c } = useTema();
  const cant = sinLeer(useNotificaciones().data ?? []);
  return (
    <Pressable
      onPress={() => router.push('/notificaciones')}
      accessibilityRole="button"
      accessibilityLabel={etiquetaCampana(cant)}
      hitSlop={4}
      style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}
    >
      <Icon name="campana" size={24} />
      {cant > 0 ? (
        <View style={{ position: 'absolute', top: 6, right: 4, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: c.marca, alignItems: 'center', justifyContent: 'center' }}>
          <Texto variante="micro" tono="sobreMarca" tabular>{cant > 9 ? '9+' : String(cant)}</Texto>
        </View>
      ) : null}
    </Pressable>
  );
}
