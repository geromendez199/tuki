// Respuesta háptica moderada. En web no hace nada.
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

const nativo = Platform.OS === 'ios' || Platform.OS === 'android';

export const tactil = {
  seleccion() {
    if (nativo) Haptics.selectionAsync().catch(() => undefined);
  },
  toque() {
    if (nativo) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
  },
  exito() {
    if (nativo) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
  },
  error() {
    if (nativo) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
  },
};
