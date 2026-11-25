// Dos columnas en pantallas anchas (escritorio), una en celular. Para formularios de edición.
import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import { espacio } from '@tuki/core/src/ui/tokens';

export function Grilla({ children }: { children: React.ReactNode }) {
  const { width } = useWindowDimensions();
  const dos = width >= 900;
  const hijos = React.Children.toArray(children);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio[4] }}>
      {hijos.map((h, i) => (
        <View key={i} style={{ width: dos ? '48%' : '100%', minWidth: 0 }}>
          {h}
        </View>
      ))}
    </View>
  );
}
