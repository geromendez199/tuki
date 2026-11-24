import React, { createContext, useContext, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { LOCALES } from '@tuki/core/src/domain/catalog';
import { color, font, space } from '@tuki/core/src/ui/theme';

interface LocalCtx {
  localId: string;
  setLocalId: (id: string) => void;
}

const Ctx = createContext<LocalCtx | null>(null);

// Local que opera esta sesión. Sin login en esta versión: el comercio se elige en la app.
export function LocalProvider({ children }: { children: React.ReactNode }) {
  const [localId, setLocalId] = useState(LOCALES[0].id);
  return <Ctx.Provider value={{ localId, setLocalId }}>{children}</Ctx.Provider>;
}

export function useLocal(): LocalCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('useLocal debe usarse dentro de LocalProvider');
  return v;
}

export function SelectorLocal() {
  const { localId, setLocalId } = useLocal();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingVertical: space.xs }}>
      {LOCALES.map((l) => {
        const sel = l.id === localId;
        return (
          <Pressable
            key={l.id}
            onPress={() => setLocalId(l.id)}
            accessibilityRole="radio"
            accessibilityState={{ selected: sel }}
            accessibilityLabel={l.nombre}
            style={{
              minHeight: 48,
              paddingHorizontal: space.lg,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: sel ? color.brand : color.line,
              backgroundColor: sel ? color.brand : color.card,
              justifyContent: 'center',
            }}
          >
            <Text style={{ color: sel ? '#FFFFFF' : color.ink, fontWeight: '700' }}>{l.nombre}</Text>
          </Pressable>
        );
      })}
      <View />
    </ScrollView>
  );
}

export function EtiquetaSeccion({ texto }: { texto: string }) {
  return <Text style={font.micro}>{texto}</Text>;
}
