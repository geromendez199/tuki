// Tarjeta de cifra del resumen. El número viene del servidor; si no hay dato, se muestra "—", nunca un cero inventado.
import { View } from 'react-native';
import { Texto } from '@tuki/core/src/ui/Texto';
import { useTema } from '@tuki/core/src/ui/tema';
import { espacio, radio } from '@tuki/core/src/ui/tokens';

export function Metrica({ titulo, valor, detalle, alerta }: { titulo: string; valor: string | null; detalle?: string; alerta?: boolean }) {
  const { c } = useTema();
  return (
    <View accessibilityLabel={`${titulo}: ${valor ?? 'sin datos'}${detalle ? `. ${detalle}` : ''}`} style={{ flexBasis: 150, flexGrow: 1, padding: espacio[4], borderRadius: radio.md, borderWidth: 1, borderColor: alerta ? c.alerta : c.linea, backgroundColor: c.superficie, gap: espacio[1] }}>
      <Texto variante="nota" tono="secundario">{titulo}</Texto>
      <Texto variante="titulo" tabular>{valor ?? '—'}</Texto>
      {detalle ? <Texto variante="nota" tono="terciario">{detalle}</Texto> : null}
    </View>
  );
}
