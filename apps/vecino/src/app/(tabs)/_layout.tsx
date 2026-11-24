import React from 'react';
import { Tabs } from 'expo-router';
import { Icon, type IconName } from '@tuki/core/src/ui/Icon';
import { useOpcionesPestanas } from '@tuki/core/src/ui/navegacion';

function icono(name: IconName) {
  return ({ color }: { color: unknown }) => <Icon name={name} color={typeof color === 'string' ? color : undefined} size={24} />;
}

export default function TabsLayout() {
  const opciones = useOpcionesPestanas();
  return (
    <Tabs
      screenOptions={opciones}
    >
      <Tabs.Screen name="index" options={{ title: 'Inicio', tabBarIcon: icono('inicio') }} />
      <Tabs.Screen name="actividad" options={{ title: 'Actividad', tabBarIcon: icono('actividad') }} />
      <Tabs.Screen name="ayuda" options={{ title: 'Ayuda', tabBarIcon: icono('ayuda') }} />
    </Tabs>
  );
}
