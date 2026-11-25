// Tabla de datos del backoffice. En pantallas anchas es una tabla ordenable; en celular, una lista de fichas
// (la primera columna es el título y el resto va como "etiqueta: valor"). Cubre carga, error, vacío y paginación.
import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { Aviso, EstadoCarga, EstadoVacio } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Icon, type IconName } from '@tuki/core/src/ui/Icon';
import { Texto } from '@tuki/core/src/ui/Texto';
import { useTema } from '@tuki/core/src/ui/tema';
import { espacio, radio, TOQUE_MIN } from '@tuki/core/src/ui/tokens';

export interface Columna<T> {
  id: string;
  titulo: string;
  celda: (fila: T) => ReactNode;
  /** Valor para ordenar; si falta, la columna no se ordena. */
  valor?: (fila: T) => string | number;
  /** Peso relativo del ancho en la tabla (por defecto 1). */
  peso?: number;
  alinear?: 'izq' | 'der';
}

interface Props<T> {
  etiqueta: string;
  columnas: Columna<T>[];
  filas: T[] | undefined;
  clave: (fila: T) => string;
  cargando?: boolean;
  error?: string | null;
  vacio?: { icono?: IconName; titulo: string; texto?: string };
  onFila?: (fila: T) => void;
  paginacion?: { pagina: number; hayMas: boolean; onPagina: (n: number) => void };
}

export function TablaDatos<T>({ etiqueta, columnas, filas, clave, cargando, error, vacio, onFila, paginacion }: Props<T>) {
  const { c } = useTema();
  const { width } = useWindowDimensions();
  const ancha = width >= 900;
  const [orden, setOrden] = useState<{ id: string; dir: 1 | -1 } | null>(null);

  const ordenadas = useMemo(() => {
    if (!filas || !orden) return filas ?? [];
    const col = columnas.find((x) => x.id === orden.id);
    if (!col?.valor) return filas;
    const v = col.valor;
    return [...filas].sort((a, b) => {
      const x = v(a), y = v(b);
      return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'es')) * orden.dir;
    });
  }, [filas, orden, columnas]);

  if (cargando) return <EstadoCarga etiqueta={`Cargando ${etiqueta.toLowerCase()}`} />;
  if (error) return <Aviso tono="error" texto={error} />;
  if (!filas || filas.length === 0) {
    return <EstadoVacio icono={vacio?.icono ?? 'info'} titulo={vacio?.titulo ?? 'No hay datos para mostrar'} texto={vacio?.texto ?? 'Cuando haya datos, aparecen acá.'} />;
  }

  const alternar = (id: string) => setOrden((o) => (o?.id === id ? (o.dir === 1 ? { id, dir: -1 } : null) : { id, dir: 1 }));

  return (
    <View style={{ gap: espacio[3] }}>
      {ancha ? (
        <View accessibilityLabel={etiqueta} {...({ role: 'table' } as object)} style={{ borderWidth: 1, borderColor: c.linea, borderRadius: radio.md, overflow: 'hidden', backgroundColor: c.superficie }}>
          <View accessibilityRole="none" {...({ role: 'row' } as object)} style={{ flexDirection: 'row', backgroundColor: c.superficieHundida, borderBottomWidth: 1, borderColor: c.linea }}>
            {columnas.map((col) => {
              const activa = orden?.id === col.id;
              const contenido = (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio[1], justifyContent: col.alinear === 'der' ? 'flex-end' : 'flex-start' }}>
                  <Texto variante="etiqueta" tono="secundario">{col.titulo}</Texto>
                  {col.valor ? <Icon name="ordenar" size={14} color={activa ? c.marca : c.texto3} /> : null}
                </View>
              );
              const base = { flex: col.peso ?? 1, minWidth: 0, minHeight: 44, paddingHorizontal: espacio[3], justifyContent: 'center' as const };
              return col.valor ? (
                <Pressable key={col.id} onPress={() => alternar(col.id)} accessibilityRole="button" accessibilityLabel={`Ordenar por ${col.titulo}`} {...({ role: 'columnheader', 'aria-sort': activa ? (orden!.dir === 1 ? 'ascending' : 'descending') : 'none' } as object)} style={base}>
                  {contenido}
                </Pressable>
              ) : (
                <View key={col.id} {...({ role: 'columnheader' } as object)} style={base}>{contenido}</View>
              );
            })}
          </View>
          {ordenadas.map((f, i) => {
            const fila = (
              <View {...({ role: 'row' } as object)} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, borderTopWidth: i === 0 ? 0 : 1, borderColor: c.linea }}>
                {columnas.map((col) => (
                  <View key={col.id} {...({ role: 'cell' } as object)} style={{ flex: col.peso ?? 1, minWidth: 0, paddingHorizontal: espacio[3], paddingVertical: espacio[2], alignItems: col.alinear === 'der' ? 'flex-end' : 'flex-start' }}>
                    {col.celda(f)}
                  </View>
                ))}
              </View>
            );
            return onFila ? (
              <Pressable key={clave(f)} onPress={() => onFila(f)} accessibilityRole="button" style={({ pressed }) => (pressed ? { backgroundColor: c.superficieHundida } : undefined)}>{fila}</Pressable>
            ) : (
              <View key={clave(f)}>{fila}</View>
            );
          })}
        </View>
      ) : (
        <View accessibilityLabel={etiqueta} style={{ gap: espacio[2] }}>
          {ordenadas.map((f) => {
            const [primera, ...resto] = columnas;
            const ficha = (
              <View style={{ gap: espacio[2], padding: espacio[4], borderRadius: radio.md, borderWidth: 1, borderColor: c.linea, backgroundColor: c.superficie }}>
                <View>{primera.celda(f)}</View>
                {resto.map((col) => (
                  <View key={col.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: espacio[3] }}>
                    <Texto variante="nota" tono="secundario">{col.titulo}</Texto>
                    <View style={{ flexShrink: 1, alignItems: 'flex-end' }}>{col.celda(f)}</View>
                  </View>
                ))}
              </View>
            );
            return onFila ? (
              <Pressable key={clave(f)} onPress={() => onFila(f)} accessibilityRole="button" style={{ minHeight: TOQUE_MIN }}>{ficha}</Pressable>
            ) : (
              <View key={clave(f)}>{ficha}</View>
            );
          })}
        </View>
      )}
      {paginacion ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: espacio[3] }}>
          <Boton texto="Anterior" variante="secundario" deshabilitado={paginacion.pagina === 0} onPress={() => paginacion.onPagina(paginacion.pagina - 1)} />
          <Texto variante="nota" tono="secundario">Página {paginacion.pagina + 1}</Texto>
          <Boton texto="Siguiente" variante="secundario" deshabilitado={!paginacion.hayMas} onPress={() => paginacion.onPagina(paginacion.pagina + 1)} />
        </View>
      ) : null}
    </View>
  );
}
