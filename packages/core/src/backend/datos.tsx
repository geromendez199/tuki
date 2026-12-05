// Proveedor de datos común: caché de consultas (React Query) y sesión de Supabase.
// En nativo, la caché se refresca al volver la app a primer plano.
import React, { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { QueryClient, QueryClientProvider, focusManager } from '@tanstack/react-query';
import { SesionProvider } from './sesion';

export const clienteConsultas = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: true },
  },
});

export function ProveedorDatos({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = AppState.addEventListener('change', (s) => focusManager.setFocused(s === 'active'));
    return () => sub.remove();
  }, []);
  return (
    <QueryClientProvider client={clienteConsultas}>
      <SesionProvider>{children}</SesionProvider>
    </QueryClientProvider>
  );
}
