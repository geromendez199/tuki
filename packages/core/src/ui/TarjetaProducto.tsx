// Tarjeta compacta para la grilla de productos (estilo catálogo): foto cuadrada, nombre completo, precio y agregar.
// El detalle completo (descripción, etiquetas) está en /plato/[id].
import { urlImagen } from '../domain/imagenes';
import { useState } from 'react';
import { Image, Pressable, View, type ViewStyle } from 'react-native';
import { formatPesos } from '../domain/money';
import type { MenuItem } from '../domain/types';
import { BotonIcono } from './Boton';
import { Contador } from './Controles';
import { Icon } from './Icon';
import { Texto } from './Texto';
import { useTema } from './tema';
import { espacio, radio } from './tokens';

export function TarjetaProducto({ item, cantidad, onAbrir, onCambiar, recortarFoto }: { item: MenuItem; cantidad: number; onAbrir: () => void; onCambiar: (n: number) => void; recortarFoto?: boolean }) {
  const { c } = useTema();
  const [foco, setFoco] = useState(false);
  return (
    <View style={{ flex: 1, gap: espacio[2] }}>
      <Pressable
        onPress={onAbrir}
        onFocus={() => setFoco(true)}
        onBlur={() => setFoco(false)}
        accessibilityRole="button"
        accessibilityLabel={`${item.nombre}, ${formatPesos(item.precio)}${item.disponible ? '' : ', agotado por ahora'}. Ver detalle`}
        style={({ pressed }) => [{ gap: espacio[2] }, pressed && { opacity: 0.9 }, foco && ({ outlineColor: c.foco, outlineWidth: 2, outlineOffset: 2, outlineStyle: 'solid', borderRadius: radio.md } as ViewStyle)]}
      >
        <View style={{ aspectRatio: 1, borderRadius: radio.md, overflow: 'hidden', backgroundColor: c.superficieHundida, alignItems: 'center', justifyContent: 'center' }}>
          {item.imagen ? (
            <Image source={{ uri: urlImagen(item.imagen, 200)! }} accessible={false} resizeMode={recortarFoto ? 'cover' : 'contain'} style={{ width: '100%', height: '100%', opacity: item.disponible ? 1 : 0.45 }} />
          ) : (
            <Icon name="comida" size={28} color={c.texto3} />
          )}
          {!item.disponible ? (
            <View style={{ position: 'absolute', left: espacio[2], top: espacio[2], backgroundColor: c.superficie, borderRadius: radio.sm, paddingHorizontal: espacio[2], paddingVertical: 2 }}>
              <Texto variante="nota" tono="secundario">Agotado</Texto>
            </View>
          ) : null}
        </View>
        <Texto variante="etiqueta" numberOfLines={2} style={{ minHeight: 40 }}>{item.nombre}</Texto>
      </Pressable>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: espacio[2], minHeight: 48 }}>
        <Texto variante="enfasis" tabular style={{ flexShrink: 1 }}>{formatPesos(item.precio)}</Texto>
        {item.disponible && cantidad === 0 ? <BotonIcono icono="mas" etiqueta={`Agregar ${item.nombre}`} variante="primario" onPress={() => onCambiar(1)} /> : null}
      </View>
      {item.disponible && cantidad > 0 ? <Contador etiqueta={item.nombre} valor={cantidad} min={0} max={20} onCambio={onCambiar} /> : null}
    </View>
  );
}
