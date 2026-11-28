// Pie de página con marca, copyright y enlaces legales. Va al final de las pantallas principales.
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { TukiLogo } from './TukiMark';
import { Texto } from './Texto';
import { useTema } from './tema';
import { espacio, TOQUE_MIN } from './tokens';

const ENLACES = [
  { texto: 'Términos', ruta: '/legal/terminos' },
  { texto: 'Privacidad', ruta: '/legal/privacidad' },
  { texto: 'Seguridad', ruta: '/legal/seguridad' },
  { texto: 'Arrepentimiento', ruta: '/legal/arrepentimiento' },
  { texto: 'Eliminar cuenta', ruta: '/legal/eliminar-cuenta' },
  { texto: 'Ayuda', ruta: '/ayuda' },
] as const;

export function PieLegal() {
  const router = useRouter();
  const { c } = useTema();
  return (
    <View accessibilityRole="contentinfo" style={{ marginTop: espacio[8], paddingTop: espacio[5], borderTopWidth: 1, borderColor: c.linea, gap: espacio[2], alignItems: 'flex-start' }}>
      <TukiLogo size={24} />
      <Texto variante="nota" tono="secundario">Pedidos, turnos y servicios de Rafaela.</Texto>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: espacio[4] }}>
        {ENLACES.map((e) => (
          <Pressable key={e.ruta} onPress={() => router.push(e.ruta as never)} accessibilityRole="link" style={{ minHeight: TOQUE_MIN, justifyContent: 'center' }}>
            <Texto variante="etiqueta" style={{ textDecorationLine: 'underline' }}>{e.texto}</Texto>
          </Pressable>
        ))}
      </View>
      <Texto variante="nota" tono="terciario">© {new Date().getFullYear()} Tuki · Rafaela, Santa Fe, Argentina · Versión de prueba</Texto>
    </View>
  );
}
