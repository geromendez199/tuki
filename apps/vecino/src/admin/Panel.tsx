// Contenedor de tarjeta del panel: título, bajada opcional y contenido. Un solo nivel (sin tarjetas dentro de tarjetas).
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Texto } from '@tuki/core/src/ui/Texto';
import { useTema } from '@tuki/core/src/ui/tema';
import { espacio, radio } from '@tuki/core/src/ui/tokens';

/** Fila que deja a los paneles tomar su ancho natural en lugar de estirarse a lo alto dentro de una columna. */
export function Bloque({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{children}</View>;
}

export function Panel({ titulo, bajada, children, ancho = 320 }: { titulo: string; bajada?: string; children: ReactNode; ancho?: number }) {
  const { c } = useTema();
  return (
    <View accessibilityLabel={titulo} style={{ flexBasis: ancho, flexGrow: 1, flexShrink: 1, gap: espacio[3], padding: espacio[4], borderRadius: radio.lg, borderWidth: 1, borderColor: c.linea, backgroundColor: c.superficie }}>
      <View style={{ gap: 2 }}>
        <Texto variante="enfasis" accessibilityRole="header">{titulo}</Texto>
        {bajada ? <Texto variante="nota" tono="secundario">{bajada}</Texto> : null}
      </View>
      {children}
    </View>
  );
}
