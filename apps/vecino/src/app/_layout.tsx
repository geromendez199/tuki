import React from 'react';
import { Stack } from 'expo-router';
import { RaizTuki } from '@tuki/core/src/ui/Raiz';
import { useTema } from '@tuki/core/src/ui/tema';
import { CarritoProvider } from '@tuki/core/src/state/carrito';
import { RevisionProvider } from '../revision/RevisionProvider';
import { MarcoRevision } from '../revision/MarcoRevision';

function Pila() {
  const { c } = useTema();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.fondo } }} />;
}

export default function RootLayout() {
  return (
    <RaizTuki>
      <CarritoProvider>
        <RevisionProvider>
          <MarcoRevision>
            <Pila />
          </MarcoRevision>
        </RevisionProvider>
      </CarritoProvider>
    </RaizTuki>
  );
}
