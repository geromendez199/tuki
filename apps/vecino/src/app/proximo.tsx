import React from 'react';
import { ScrollView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pantalla, Encabezado, Vacio, Boton } from '@tuki/core/src/ui/componentes';
import { space } from '@tuki/core/src/ui/theme';

export default function Proximo() {
  const { titulo } = useLocalSearchParams<{ titulo?: string }>();
  const router = useRouter();
  const nombre = typeof titulo === 'string' && titulo ? titulo : 'Próximamente';
  return (
    <Pantalla bordes={['top', 'bottom']}>
      <Encabezado titulo={nombre} onVolver={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: space.lg }}>
        <Vacio
          titulo="Llega en el próximo corte"
          texto="Esta iteración cubre la cena para tres y el reclamo de la tarta. Tiendas y Servicios usan el mismo modelo de pedidos, reservas y reclamos."
          accion={<Boton texto="Ir a ¿Qué pedimos?" variante="secundario" onPress={() => router.push('/cena')} />}
        />
      </ScrollView>
    </Pantalla>
  );
}
