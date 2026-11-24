import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { OpsProvider } from '@tuki/core/src/state/OpsProvider';
import { estadoComercioInicial } from '../datos';
import { LocalProvider } from '../comercio/contexto';
import { AltasProvider } from '../comercio/altas';
import { color } from '@tuki/core/src/ui/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <OpsProvider clave="tuki.comercio.ops.v1" inicial={estadoComercioInicial}>
        <LocalProvider>
          <AltasProvider>
            <StatusBar style="dark" />
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg } }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="alta" />
            </Stack>
          </AltasProvider>
        </LocalProvider>
      </OpsProvider>
    </SafeAreaProvider>
  );
}
