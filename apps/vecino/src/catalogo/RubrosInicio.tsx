import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Chip } from '@tuki/core/src/ui/Controles';
import { Icon, type IconName } from '@tuki/core/src/ui/Icon';
import { Texto } from '@tuki/core/src/ui/Texto';
import { useTema } from '@tuki/core/src/ui/tema';
import { CATEGORIAS, categoriaDeRubro } from '@tuki/core/src/domain/rubros';
import type { Local } from '@tuki/core/src/domain/types';

interface RubroInicio {
  id: string;
  nombre: string;
  icono: IconName;
  fondo: string;
  tinta: string;
  subrubros?: string[];
}

const PORTADA: RubroInicio[] = [
  { id: 'gastronomia', nombre: 'Comidas', icono: 'comida', fondo: '#F9E3CE', tinta: '#83451D' },
  { id: 'mascotas', nombre: 'Mascotas', icono: 'mascota', fondo: '#E3EFDA', tinta: '#345626' },
  { id: 'farmacias', nombre: 'Farmacias', icono: 'farmacia', fondo: '#DDEEF4', tinta: '#245968', subrubros: ['Farmacias y Perfumerías'] },
  { id: 'joyerias', nombre: 'Joyerías', icono: 'joya', fondo: '#F7E7EF', tinta: '#784162', subrubros: ['Joyerías, Relojerías y Bijouterie'] },
  { id: 'deportes', nombre: 'Deportes', icono: 'deporte', fondo: '#F3EDC8', tinta: '#624E14', subrubros: ['Indumentaria Deportiva', 'Bicicleterías', 'Gimnasios y Entrenamiento', 'Canchas y Clubes'] },
  { id: 'alimentacion', nombre: 'Almacén y súper', icono: 'tienda', fondo: '#E7E8FB', tinta: '#494488' },
];

export function coincideRubro(local: Local, id: string | null): boolean {
  if (!id) return true;
  const rubro = PORTADA.find((r) => r.id === id);
  return rubro?.subrubros ? rubro.subrubros.includes(local.rubro) : categoriaDeRubro(local.rubro)?.id === id;
}

export function nombreRubro(id: string | null): string | undefined {
  return PORTADA.find((rubro) => rubro.id === id)?.nombre ?? CATEGORIAS.find((rubro) => rubro.id === id)?.nombre;
}

export function RubrosInicio({ locales, valor, onCambio }: { locales?: Local[]; valor: string | null; onCambio: (id: string | null) => void }) {
  const { c } = useTema();
  const [expandido, setExpandido] = useState(false);
  const [foco, setFoco] = useState<string | null>(null);
  return (
    <View style={s.explorar}>
      <View style={s.encabezado}>
        <Texto variante="titulo" accessibilityRole="header">Explorá por rubro</Texto>
        <Boton texto={expandido ? 'Ver menos rubros' : 'Ver todos los rubros'} variante="fantasma" onPress={() => setExpandido(!expandido)} />
      </View>
      <View style={s.grilla}>
        {PORTADA.map((rubro) => {
          const count = locales?.filter((local) => coincideRubro(local, rubro.id)).length;
          const disponibilidad = count === undefined ? null : count === 0 ? 'Sin locales' : `${count} ${count === 1 ? 'local' : 'locales'}`;
          return (
            <Pressable
              key={rubro.id}
              accessibilityRole="button"
              aria-pressed={valor === rubro.id}
              accessibilityLabel={[rubro.nombre, disponibilidad].filter(Boolean).join(', ')}
              onFocus={() => setFoco(rubro.id)}
              onBlur={() => setFoco(null)}
              onPress={() => onCambio(valor === rubro.id ? null : rubro.id)}
              style={({ pressed }) => [
                s.rubro,
                { backgroundColor: rubro.fondo, borderColor: valor === rubro.id ? rubro.tinta : 'transparent' },
                foco === rubro.id && { outlineColor: c.foco, outlineWidth: 2, outlineOffset: 2, outlineStyle: 'solid' },
                pressed && { opacity: 0.8 },
              ]}
            >
              <Icon name={rubro.icono} color={rubro.tinta} size={27} />
              <Texto variante="enfasis" style={{ color: rubro.tinta }}>{rubro.nombre}</Texto>
              {disponibilidad ? <Texto variante="micro" style={{ color: rubro.tinta }}>{disponibilidad}</Texto> : null}
            </Pressable>
          );
        })}
      </View>
      {expandido ? (
        <View style={s.grilla}>
          {CATEGORIAS.map((categoria) => (
            <Chip
              key={categoria.id}
              texto={categoria.nombre}
              conmutador
              seleccionado={valor === categoria.id}
              onPress={() => onCambio(valor === categoria.id ? null : categoria.id)}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  explorar: { marginTop: 24, gap: 12 },
  encabezado: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: 8 },
  grilla: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  rubro: { flexGrow: 1, flexBasis: 100, minHeight: 104, borderRadius: 16, borderWidth: 2, padding: 10, gap: 5, alignItems: 'flex-start' },
});
