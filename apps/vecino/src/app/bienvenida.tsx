import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, Encabezado } from '@tuki/core/src/ui/Estructura';
import { Texto } from '@tuki/core/src/ui/Texto';
import { Icon, type IconName } from '@tuki/core/src/ui/Icon';
import { Aviso } from '@tuki/core/src/ui/Estados';
import { useTema } from '@tuki/core/src/ui/tema';
import { espacio, radio, TOQUE_MIN } from '@tuki/core/src/ui/tokens';
import { guardarModo } from '@tuki/core/src/state/modo';

export default function Bienvenida() {
  const router = useRouter();
  const { c } = useTema();

  const elegir = (modo: 'cliente' | 'comercio') => {
    guardarModo(modo);
    if (modo === 'cliente') router.replace('/');
    else router.replace('/admin/negocio');
  };

  return (
    <Pantalla sinScroll>
      <View style={{ paddingTop: espacio[8], gap: espacio[6] }}>
        <Encabezado titulo="¿Cómo querés usar Tuki?" />
        <View style={{ gap: espacio[3] }}>
          <Opcion icono="comida" titulo="Quiero hacer un pedido" detalle="Descubrí comercios y pedí lo que necesites." onPress={() => elegir('cliente')} />
          <Opcion icono="tienda" titulo="Tengo un comercio" detalle="Vendé tus productos y administrá tu negocio." onPress={() => elegir('comercio')} />
          <View style={{ borderRadius: radio.lg, borderWidth: 1, borderColor: c.linea, padding: espacio[4], gap: espacio[2] }}>
            <Texto variante="enfasis">Quiero repartir</Texto>
            <Aviso tono="info" texto="Todavía no está disponible. Lo vamos a habilitar cuando el servicio de entregas esté listo." />
          </View>
        </View>
      </View>
    </Pantalla>
  );
}

function Opcion({ icono, titulo, detalle, onPress }: { icono: IconName; titulo: string; detalle: string; onPress: () => void }) {
  const { c } = useTema();
  const [foco, setFoco] = useState(false);
  return (
    <Pressable
      onPress={onPress}
      onFocus={() => setFoco(true)}
      onBlur={() => setFoco(false)}
      accessibilityRole="button"
      accessibilityLabel={`${titulo}. ${detalle}`}
      style={({ pressed }) => [
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: espacio[3],
          minHeight: TOQUE_MIN + espacio[2],
          padding: espacio[4],
          borderRadius: radio.lg,
          borderWidth: 1,
          borderColor: c.linea,
          backgroundColor: c.superficie,
        },
        pressed && { opacity: 0.9 },
        foco && { outlineColor: c.foco, outlineWidth: 2, outlineOffset: 2, outlineStyle: 'solid' as const },
      ]}
    >
      <Icon name={icono} size={24} color={c.marca} />
      <View style={{ flex: 1, gap: 2 }}>
        <Texto variante="enfasis">{titulo}</Texto>
        <Texto variante="nota" tono="secundario">{detalle}</Texto>
      </View>
      <Icon name="flecha" size={20} color={c.texto2} />
    </Pressable>
  );
}
