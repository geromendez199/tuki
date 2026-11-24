import React from 'react';
import { Tabs } from 'expo-router';
import { Icon, type IconName } from '@tuki/core/src/ui/Icon';
import { useTema } from '@tuki/core/src/ui/tema';
import { FAMILIA } from '@tuki/core/src/ui/tokens';
import { useLocal } from '../../comercio/contexto';

function icono(name: IconName) {
  return ({ color }: { color: unknown }) => <Icon name={name} color={typeof color === 'string' ? color : undefined} size={24} />;
}

export default function TabsLayout() {
  const { c } = useTema();
  const { roles } = useLocal();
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
      <Tabs.Screen name="index" options={{ title: 'Pedidos', tabBarIcon: icono('cocina') }} />
      <Tabs.Screen name="reclamos" options={{ title: 'Reclamos', tabBarIcon: icono('reclamo') }} />
      <Tabs.Screen name="atencion" options={{ title: 'Atención', tabBarIcon: icono('persona'), href: roles?.operador ? undefined : null }} />
      <Tabs.Screen name="cuenta" options={{ title: 'Cuenta', tabBarIcon: icono('llave') }} />
    </Tabs>
  );
}
