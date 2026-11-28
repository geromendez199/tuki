// Rubros del inicio: solo los que tienen locales, en una fila que se desliza (en pantallas anchas, en grilla).
// Tocar un rubro filtra la lista de locales; tocarlo de nuevo quita el filtro.
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Icon, type IconName } from '@tuki/core/src/ui/Icon';
import { Texto } from '@tuki/core/src/ui/Texto';
import { useTema } from '@tuki/core/src/ui/tema';
import { CATEGORIAS, categoriaDeRubro } from '@tuki/core/src/domain/rubros';
import type { Local } from '@tuki/core/src/domain/types';

const CORTOS: Record<string, { nombre: string; icono: IconName }> = {
  gastronomia: { nombre: 'Comidas', icono: 'cubiertos' },
  alimentacion: { nombre: 'Almacén', icono: 'almacen' },
  salud: { nombre: 'Salud', icono: 'salud' },
  estetica: { nombre: 'Belleza', icono: 'estetica' },
  indumentaria: { nombre: 'Ropa y calzado', icono: 'ropa' },
  hogar: { nombre: 'Hogar', icono: 'hogar' },
  oficios: { nombre: 'Arreglos', icono: 'servicio' },
  automotor: { nombre: 'Autos y motos', icono: 'auto' },
  mascotas: { nombre: 'Mascotas', icono: 'mascota' },
  tecnologia: { nombre: 'Tecnología', icono: 'tecnologia' },
  deporte: { nombre: 'Deportes', icono: 'deporte' },
  educacion: { nombre: 'Cursos', icono: 'educacion' },
  profesionales: { nombre: 'Profesionales', icono: 'profesional' },
  eventos: { nombre: 'Eventos y fotos', icono: 'camara' },
};

export function coincideRubro(local: Local, id: string | null): boolean {
  return !id || categoriaDeRubro(local.rubro)?.id === id;
}

export function nombreRubro(id: string | null): string | undefined {
  return CATEGORIAS.find((rubro) => rubro.id === id)?.nombre;
}

export function RubrosInicio({ locales, valor, onCambio }: { locales?: Local[]; valor: string | null; onCambio: (id: string | null) => void }) {
  const { c } = useTema();
  const { width } = useWindowDimensions();
  const [foco, setFoco] = useState<string | null>(null);
  if (!locales) return null;

  const rubros = CATEGORIAS.map((categoria) => ({
    id: categoria.id,
    largo: categoria.nombre,
    ...(CORTOS[categoria.id] ?? { nombre: categoria.nombre, icono: 'tienda' as IconName }),
    cantidad: locales.filter((local) => coincideRubro(local, categoria.id)).length,
  })).filter((r) => r.cantidad > 0);
  if (rubros.length === 0) return null;

  const items = rubros.map((r) => {
    const elegido = valor === r.id;
    return (
      <Pressable
        key={r.id}
        accessibilityRole="button"
        aria-pressed={elegido}
        accessibilityLabel={`${r.largo}, ${r.cantidad} ${r.cantidad === 1 ? 'local' : 'locales'}`}
        onFocus={() => setFoco(r.id)}
        onBlur={() => setFoco(null)}
        onPress={() => onCambio(elegido ? null : r.id)}
        style={({ pressed }) => [s.item, pressed && { opacity: 0.7 }]}
      >
        <View
          style={[
            s.icono,
            { backgroundColor: elegido ? c.marca : c.superficie, borderColor: elegido ? c.marca : c.linea },
            foco === r.id && { outlineColor: c.foco, outlineWidth: 2, outlineOffset: 2, outlineStyle: 'solid' },
          ]}
        >
          <Icon name={r.icono} size={26} color={elegido ? c.sobreMarca : c.marca} />
        </View>
        <Texto variante="nota" tono={elegido ? 'marca' : 'principal'} numberOfLines={2} style={[s.nombre, elegido && { fontWeight: '700' }]}>
          {r.nombre}
        </Texto>
      </Pressable>
    );
  });

  return (
    <View style={s.contenedor}>
      <Texto variante="titulo" accessibilityRole="header">Rubros</Texto>
      {width >= 640 ? (
        <View style={s.grilla}>{items}</View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.fila} style={s.desliza}>
          {items}
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  contenedor: { marginTop: 24, gap: 12 },
  desliza: { marginHorizontal: -16 },
  fila: { paddingHorizontal: 16, gap: 8 },
  grilla: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  item: { width: 80, alignItems: 'center', gap: 6, paddingVertical: 4 },
  icono: { width: 60, height: 60, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  nombre: { textAlign: 'center' },
});
