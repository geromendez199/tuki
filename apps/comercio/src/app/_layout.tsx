import React from 'react';
import { Stack } from 'expo-router';
import { RaizTuki } from '@tuki/core/src/ui/Raiz';
import { useTema } from '@tuki/core/src/ui/tema';
import { LocalProvider } from '../comercio/contexto';

function Pila() {
  const { c } = useTema();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.fondo } }} />;
}

export default function RootLayout() {
  return (
    <RaizTuki>
      <LocalProvider>
        <Pila />
      </LocalProvider>
    </RaizTuki>
  );
}
