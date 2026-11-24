// Raíz común de las apps: tema, datos (caché + sesión), fuentes con splash y frontera de errores.
import React, { useEffect } from 'react';
import { Platform } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { TemaProvider, useTema } from './tema';
import { useFuentesTuki } from './fuentes';
import { ErrorFrontera } from './ErrorFrontera';
import { ProveedorDatos } from '../backend/consultas';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

function BarraEstado() {
  const { oscuro } = useTema();
  return <StatusBar style={oscuro ? 'light' : 'dark'} />;
}

export function RaizTuki({ children }: { children: React.ReactNode }) {
  const listas = useFuentesTuki();
  useEffect(() => {
    if (listas) SplashScreen.hideAsync().catch(() => undefined);
  }, [listas]);
  if (!listas && Platform.OS !== 'web') return null;
  return (
    <SafeAreaProvider>
      <TemaProvider>
        <BarraEstado />
        <ErrorFrontera>
          <ProveedorDatos>{children}</ProveedorDatos>
        </ErrorFrontera>
      </TemaProvider>
    </SafeAreaProvider>
  );
}
