import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { ENTRADA_MODO, leerModoGuardado } from '@tuki/core/src/state/modo';
import { RaizTuki } from '@tuki/core/src/ui/Raiz';
import { useTema } from '@tuki/core/src/ui/tema';
import { CarritoProvider } from '@tuki/core/src/state/carrito';
import { RevisionProvider } from '../revision/RevisionProvider';
import { MarcoRevision } from '../revision/MarcoRevision';

// En web, la primera visita abre el catálogo. En nativo se conserva la bienvenida.
function GuardiaBienvenida() {
  const router = useRouter();
  const segmentos = useSegments();
  const inicial = useRef(true);
  useEffect(() => {
    const primero = segmentos[0] as string | undefined;
    const guardado = leerModoGuardado();
    const modo = guardado === 'repartidor' ? 'cliente' : guardado;
    const enInicio = primero === undefined || (primero === '(tabs)' && segmentos.length <= 1);
    // Los enlaces directos se respetan en todas las plataformas.
    if (inicial.current && enInicio && modo === null && Platform.OS !== 'web') router.replace('/bienvenida');
    // Solo en la apertura: quien vuelve entra directo a la pantalla de su último modo.
    else if (inicial.current && modo && (primero === undefined || primero === '(tabs)') && segmentos.length <= 1 && ENTRADA_MODO[modo] !== '/') router.replace(ENTRADA_MODO[modo] as never);
    inicial.current = false;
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
