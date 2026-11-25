// Modo Repartidor dentro de la app única: entregas y cuenta. Cada acción la valida el servidor.
import React from 'react';
import { Tabs } from 'expo-router';
import { Icon, type IconName } from '@tuki/core/src/ui/Icon';
import { useOpcionesPestanas } from '@tuki/core/src/ui/navegacion';

function icono(name: IconName) {
  return ({ color }: { color: unknown }) => <Icon name={name} color={typeof color === 'string' ? color : undefined} size={24} />;
}

export default function RepartidorLayout() {
  const opciones = useOpcionesPestanas();
  return (
    <Tabs screenOptions={opciones}>
      <Tabs.Screen name="index" options={{ title: 'Entregas', tabBarIcon: icono('reparto') }} />
      <Tabs.Screen name="cuenta" options={{ title: 'Cuenta', tabBarIcon: icono('persona') }} />
      <Tabs.Screen name="entrega/[id]" options={{ href: null }} />
    </Tabs>
  );
}
