// Carga de Figtree (400, 600, 800) en Android, iOS y web bajo una sola familia.
import { useFonts } from 'expo-font';
import { FAMILIA } from './tokens';

export function useFuentesTuki(): boolean {
  const [cargadas, error] = useFonts([
    {
      fontFamily: FAMILIA,
      fontDefinitions: [
        { path: require('@expo-google-fonts/figtree/400Regular/Figtree_400Regular.ttf'), weight: 400 },
        { path: require('@expo-google-fonts/figtree/600SemiBold/Figtree_600SemiBold.ttf'), weight: 600 },
        { path: require('@expo-google-fonts/figtree/800ExtraBold/Figtree_800ExtraBold.ttf'), weight: 800 },
      ],
    },
  ]);
  // Si la fuente falla, la app sigue con la tipografía del sistema: nunca se queda en la splash.
  return cargadas || !!error;
}
