import React from 'react';
import { Tabs } from 'expo-router';
import { Icon, type IconName } from '@tuki/core/src/ui/Icon';
import { useTema } from '@tuki/core/src/ui/tema';
import { FAMILIA } from '@tuki/core/src/ui/tokens';

function icono(name: IconName) {
  return ({ color }: { color: unknown }) => <Icon name={name} color={typeof color === 'string' ? color : undefined} size={24} />;
}

export default function TabsLayout() {
  const { c } = useTema();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.sobreMarcaSuave,
        tabBarInactiveTintColor: c.texto3,
        tabBarStyle: { backgroundColor: c.superficie, borderTopColor: c.linea },
        tabBarLabelStyle: { fontFamily: FAMILIA, fontSize: 12, fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Inicio', tabBarIcon: icono('inicio') }} />
      <Tabs.Screen name="actividad" options={{ title: 'Actividad', tabBarIcon: icono('actividad') }} />
      <Tabs.Screen name="ayuda" options={{ title: 'Ayuda', tabBarIcon: icono('ayuda') }} />
    </Tabs>
  );
}
