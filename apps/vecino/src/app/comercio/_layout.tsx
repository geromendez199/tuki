// Modo Comercio dentro de la app única: pedidos del local, reclamos, catálogo o Atención y cuenta.
// El local activo sale de los vínculos reales (mis_roles); el servidor verifica cada acción.
import React from 'react';
import { Tabs } from 'expo-router';
import { Icon, type IconName } from '@tuki/core/src/ui/Icon';
import { useOpcionesPestanas } from '@tuki/core/src/ui/navegacion';
import { LocalProvider, useLocal } from '../../comercio/contexto';

function icono(name: IconName) {
  return ({ color }: { color: unknown }) => <Icon name={name} color={typeof color === 'string' ? color : undefined} size={24} />;
}

function Pestanas() {
  const opciones = useOpcionesPestanas();
  const { roles } = useLocal();
  return (
    <Tabs screenOptions={opciones}>
      <Tabs.Screen name="index" options={{ title: 'Pedidos', tabBarIcon: icono('cocina') }} />
      <Tabs.Screen name="reclamos" options={{ title: 'Reclamos', tabBarIcon: icono('reclamo') }} />
      <Tabs.Screen name="atencion" options={{ title: roles?.operador ? 'Atención' : 'Catálogo', tabBarIcon: icono('persona'), href: roles?.operador || (roles?.locales.length ?? 0) > 0 ? undefined : null }} />
      <Tabs.Screen name="cuenta" options={{ title: 'Cuenta', tabBarIcon: icono('llave') }} />
      <Tabs.Screen name="vincular" options={{ href: null }} />
      <Tabs.Screen name="alta" options={{ href: null }} />
    </Tabs>
  );
}

export default function ComercioLayout() {
  return (
    <LocalProvider>
      <Pestanas />
    </LocalProvider>
  );
}
