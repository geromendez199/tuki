// Cifra grande con su comparación contra el período anterior. La tendencia se dice con palabras, no solo con color.
import { View } from 'react-native';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { variacion } from '@tuki/core/src/domain/comercio';

export function Cifra({ titulo, valor, actual, anterior, nota, contra, menosEsMejor }: { titulo: string; valor: string; actual?: number; anterior?: number; nota?: string; contra?: string; menosEsMejor?: boolean }) {
  const v = actual !== undefined && anterior !== undefined ? variacion(actual, anterior, contra) : null;
  return (
    <View style={{ gap: espacio[1], minWidth: 140, flex: 1 }} accessible accessibilityLabel={`${titulo}: ${valor}${v ? `. ${v.texto}` : ''}${nota ? `. ${nota}` : ''}`}>
      <Texto variante="nota" tono="secundario">{titulo}</Texto>
      <Texto variante="titulo" tabular>{valor}</Texto>
      {v ? <Texto variante="nota" tono={v.sentido === 'igual' || v.sentido === 'sin_base' ? 'terciario' : (v.sentido === 'sube') !== !!menosEsMejor ? 'ok' : 'alerta'}>{v.texto}</Texto> : null}
      {nota ? <Texto variante="nota" tono="terciario">{nota}</Texto> : null}
    </View>
  );
}
