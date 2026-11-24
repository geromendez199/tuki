// Opciones de pestañas compartidas: barra inferior en teléfonos y riel lateral en tablets grandes y escritorio.
import { useWindowDimensions } from 'react-native';
import { useTema } from './tema';
import { FAMILIA } from './tokens';

export const ANCHO_RIEL = 1024;

export function useOpcionesPestanas() {
  const { c } = useTema();
  const { width } = useWindowDimensions();
  const riel = width >= ANCHO_RIEL;
  return {
    headerShown: false,
    tabBarActiveTintColor: c.sobreMarcaSuave,
    tabBarInactiveTintColor: c.texto3,
    tabBarActiveBackgroundColor: riel ? c.marcaSuave : undefined,
    tabBarPosition: riel ? ('left' as const) : ('bottom' as const),
    tabBarVariant: riel ? ('material' as const) : ('uikit' as const),
    tabBarLabelPosition: riel ? ('below-icon' as const) : undefined,
    tabBarStyle: riel
      ? { backgroundColor: c.superficie, borderRightColor: c.linea, borderTopWidth: 0, paddingTop: 24, width: 124 }
      : { backgroundColor: c.superficie, borderTopColor: c.linea },
    tabBarItemStyle: riel ? { borderRadius: 12, marginHorizontal: 8, marginVertical: 4, paddingVertical: 8 } : undefined,
    tabBarLabelStyle: { fontFamily: FAMILIA, fontSize: 12, fontWeight: '600' as const },
  };
}
