// Modo Comercio dentro de la app única: pestañas en (tabs); alta y vínculo como pantallas apiladas.
// El local activo sale de los vínculos reales (mis_roles); el servidor verifica cada acción.
import React from 'react';
import { Stack } from 'expo-router';
import { useTema } from '@tuki/core/src/ui/tema';
import { LocalProvider } from '../../comercio/contexto';

export default function ComercioLayout() {
  const { c } = useTema();
  return (
    <LocalProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.fondo } }} />
    </LocalProvider>
  );
}
