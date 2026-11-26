// Tarjeta de un plato: toda la info en el texto (sin cortes) y un toque para abrir el detalle.
import { urlImagen } from '../domain/imagenes';
import { Image, Pressable, View } from 'react-native';
import { formatPesos } from '../domain/money';
import type { MenuItem } from '../domain/types';
import { BotonIcono } from './Boton';
import { Contador } from './Controles';
import { Texto } from './Texto';
import { useTema } from './tema';
import { espacio, radio } from './tokens';

export function etiquetasPlato(m: MenuItem): string[] {
  return [
    m.vegetariano ? 'Vegetariano' : null,
    m.porciones > 0 ? `Rinde ${m.porciones} ${m.porciones === 1 ? 'porción' : 'porciones'}` : null,
    !m.disponible ? 'Agotado por ahora' : null,
  ].filter((x): x is string => !!x);
}

export function TarjetaPlato({ item, cantidad, onAbrir, onCambiar, bloqueada }: { item: MenuItem; cantidad: number; onAbrir: () => void; onCambiar: (n: number) => void; bloqueada?: boolean }) {
  const { c } = useTema();
  const etiquetas = etiquetasPlato(item);
  return (
    <View style={{ backgroundColor: c.superficie, borderRadius: radio.lg, borderWidth: 1, borderColor: c.linea, padding: espacio[4], gap: espacio[3] }}>
      <Pressable onPress={onAbrir} accessibilityRole="button" accessibilityLabel={`Ver ${item.nombre}`} style={{ flexDirection: 'row', gap: espacio[3] }}>
        {item.imagen ? (
          <Image source={{ uri: urlImagen(item.imagen, 96)! }} accessible={false} accessibilityElementsHidden style={{ width: 96, height: 96, borderRadius: radio.md, backgroundColor: c.superficieHundida }} resizeMode="cover" />
        ) : null}
        <View style={{ flex: 1, gap: espacio[1] }}>
          <Texto variante="enfasis">{item.nombre}</Texto>
          {item.descripcion ? <Texto variante="nota" tono="secundario">{item.descripcion}</Texto> : null}
          {etiquetas.length ? (
            <Texto variante="nota" tono="terciario">
              {etiquetas.join(' · ')}
            </Texto>
          ) : null}
        </View>
      </Pressable>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Texto variante="titulo" tabular>
          {formatPesos(item.precio)}
        </Texto>
        {item.disponible && !bloqueada ? (
          cantidad > 0 ? (
            <Contador etiqueta={item.nombre} valor={cantidad} min={0} max={20} onCambio={onCambiar} />
          ) : (
            <BotonIcono icono="mas" etiqueta={`Agregar ${item.nombre}`} onPress={() => onCambiar(1)} />
          )
        ) : null}
      </View>
    </View>
  );
}
