// Barras simples y accesibles: una tira de barras con ejes mínimos. El dato exacto está en `descripcion` y en las listas cercanas.
import { View } from 'react-native';
import { Texto } from './Texto';
import { useTema } from './tema';
import { espacio } from './tokens';

export function Barras({ valores, etiquetas, descripcion, alto = 120 }: { valores: number[]; etiquetas?: { indice: number; texto: string }[]; descripcion: string; alto?: number }) {
  const { c } = useTema();
  const max = Math.max(1, ...valores);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={descripcion} style={{ gap: espacio[1] }}>
      <View style={{ height: alto, flexDirection: 'row', alignItems: 'flex-end', gap: 2, borderBottomWidth: 1, borderBottomColor: c.lineaFuerte }}>
        {valores.map((v, i) => (
          <View key={i} style={{ flex: 1, height: v === 0 ? 2 : Math.max(4, Math.round((v / max) * alto)), backgroundColor: v === 0 ? c.linea : c.marca, borderTopLeftRadius: 2, borderTopRightRadius: 2 }} />
        ))}
      </View>
      {etiquetas ? (
        <View style={{ height: 16 }}>
          {etiquetas.map((e) => (
            <View key={e.indice} style={{ position: 'absolute', left: `${(e.indice / valores.length) * 100}%` }}>
              <Texto variante="nota" tono="terciario">{e.texto}</Texto>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
