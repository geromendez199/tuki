import React from 'react';
import { Tabs } from 'expo-router';
import { Icon, type IconName } from '@tuki/core/src/ui/Icon';
import { color } from '@tuki/core/src/ui/theme';

function icono(name: IconName) {
  return ({ color: c, size }: { color: unknown; size: number }) => (
    <Icon name={name} color={typeof c === 'string' ? c : color.muted} size={size} />
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: color.brand,
        tabBarInactiveTintColor: color.muted,
        tabBarStyle: { backgroundColor: '#FFFFFF', borderTopColor: color.line, height: 68, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 13, fontWeight: '700', paddingBottom: 6 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Inicio', tabBarIcon: icono('inicio') }} />
      <Tabs.Screen name="actividad" options={{ title: 'Actividad', tabBarIcon: icono('actividad') }} />
      <Tabs.Screen name="ayuda" options={{ title: 'Ayuda', tabBarIcon: icono('ayuda') }} />
    </Tabs>
  );
}
