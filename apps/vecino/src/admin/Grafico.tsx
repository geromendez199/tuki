// Gráfico de barras simple (sin librerías): ventas por día. Cada barra lleva su valor como texto accesible.
import { View } from 'react-native';
import { Texto } from '@tuki/core/src/ui/Texto';
import { useTema } from '@tuki/core/src/ui/tema';
import { espacio, radio } from '@tuki/core/src/ui/tokens';
import { formatPesos } from '@tuki/core/src/domain/money';

const DIA = new Intl.DateTimeFormat('es-AR', { weekday: 'short', timeZone: 'UTC' });

export function GraficoVentas({ dias }: { dias: { dia: string; pedidos: number; ventas_centavos: number }[] }) {
  const { c } = useTema();
  const max = Math.max(1, ...dias.map((d) => d.ventas_centavos));
  const total = dias.reduce((a, d) => a + d.ventas_centavos, 0);
  const pedidos = dias.reduce((a, d) => a + d.pedidos, 0);
  return (
    <View accessible accessibilityLabel={`Ventas de los últimos 7 días: ${formatPesos(total)} en ${pedidos} pedidos`} style={{ gap: espacio[3] }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: espacio[2], height: 140 }}>
        {dias.map((d) => {
          const alto = d.ventas_centavos === 0 ? 3 : Math.max(6, Math.round((d.ventas_centavos / max) * 128));
          return (
            <View key={d.dia} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
              <Texto variante="nota" tono="secundario" tabular>{d.ventas_centavos ? formatPesos(d.ventas_centavos) : ''}</Texto>
              <View style={{ width: '100%', height: alto, borderTopLeftRadius: radio.sm, borderTopRightRadius: radio.sm, backgroundColor: d.ventas_centavos ? c.marca : c.linea }} />
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', gap: espacio[2] }}>
        {dias.map((d) => (
          <View key={d.dia} style={{ flex: 1, alignItems: 'center' }}>
            <Texto variante="nota" tono="secundario">{DIA.format(new Date(`${d.dia}T12:00:00Z`)).replace('.', '')}</Texto>
            <Texto variante="nota" tono="terciario" tabular>{d.pedidos}</Texto>
          </View>
        ))}
      </View>
    </View>
  );
}
