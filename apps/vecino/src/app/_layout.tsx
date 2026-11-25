import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { leerModoGuardado } from '@tuki/core/src/state/modo';
import { RaizTuki } from '@tuki/core/src/ui/Raiz';
import { useTema } from '@tuki/core/src/ui/tema';
import { CarritoProvider } from '@tuki/core/src/state/carrito';
import { RevisionProvider } from '../revision/RevisionProvider';
import { MarcoRevision } from '../revision/MarcoRevision';

// Primera vez (sin modo guardado): mostramos la bienvenida. Es solo una preferencia de vista.
function GuardiaBienvenida() {
  const router = useRouter();
  const segmentos = useSegments();
  useEffect(() => {
    const primero = segmentos[0] as string | undefined;
    if (primero !== 'bienvenida' && leerModoGuardado() === null) router.replace('/bienvenida');
  }, [segmentos, router]);
  return null;
}

function Pila() {
  const { c } = useTema();
  return (
    <>
      <GuardiaBienvenida />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.fondo } }} />
    </>
  );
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
