// Modo Repartidor dentro de la app única: pestañas en (tabs); el detalle de cada entrega se apila encima.
import React from 'react';
import { Stack } from 'expo-router';
import { useTema } from '@tuki/core/src/ui/tema';

export default function RepartidorLayout() {
  const { c } = useTema();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.fondo } }} />;
}
