// Pestañas del modo Comercio.
import { Tabs } from 'expo-router';
import { Icon, type IconName } from '@tuki/core/src/ui/Icon';
import { useOpcionesPestanas } from '@tuki/core/src/ui/navegacion';
import { useLocal } from '../../../comercio/contexto';

function icono(name: IconName) {
  return ({ color }: { color: unknown }) => <Icon name={name} color={typeof color === 'string' ? color : undefined} size={24} />;
}

export default function PestanasComercio() {
  const opciones = useOpcionesPestanas();
  const { roles } = useLocal();
  return (
    <Tabs screenOptions={opciones}>
      <Tabs.Screen name="index" options={{ title: 'Pedidos', tabBarIcon: icono('cocina') }} />
      <Tabs.Screen name="resumen" options={{ title: 'Resumen', tabBarIcon: icono('tarifa') }} />
      <Tabs.Screen name="reclamos" options={{ title: 'Reclamos', tabBarIcon: icono('reclamo') }} />
      <Tabs.Screen name="atencion" options={{ title: roles?.operador ? 'Atención' : 'Catálogo', tabBarIcon: icono('persona'), href: roles?.operador || (roles?.locales.length ?? 0) > 0 ? undefined : null }} />
      <Tabs.Screen name="cuenta" options={{ title: 'Cuenta', tabBarIcon: icono('llave') }} />
    </Tabs>
  );
}
