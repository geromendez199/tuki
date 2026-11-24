import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { OpsProvider } from '@tuki/core/src/state/OpsProvider';
import { RevisionProvider } from '../revision/RevisionProvider';
import { MarcoRevision } from '../revision/MarcoRevision';
import { color } from '@tuki/core/src/ui/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <OpsProvider>
        <RevisionProvider>
          <MarcoRevision>
            <StatusBar style="dark" />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: color.bg },
                animation: 'slide_from_right',
              }}
            >
              <Stack.Screen name="(tabs)" options={{ animation: 'none' }} />
            </Stack>
          </MarcoRevision>
        </RevisionProvider>
      </OpsProvider>
    </SafeAreaProvider>
  );
}
