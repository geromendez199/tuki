// Precios y disponibilidad de todos los comercios. Cada cambio pasa por la función del servidor (actualizar_producto).
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Campo, Chip, GrupoChips } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoCarga } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useActualizarProducto, useCatalogoEditable } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { formatPesos } from '@tuki/core/src/domain/money';

export function Precios() {
  const catalogo = useCatalogoEditable(true);
  const actualizar = useActualizarProducto();
  const locales = useMemo(() => {
    const m = new Map<string, string>();
    for (const r of catalogo.data ?? []) m.set(r.localId, r.localNombre);
    return [...m.entries()];
  }, [catalogo.data]);
  const [localId, setLocalId] = useState<string | null>(null);
  const [edicion, setEdicion] = useState<Record<string, { precio: string; disponible: boolean }>>({});
  if (catalogo.isLoading) return <EstadoCarga etiqueta="Cargando catálogo" />;
  if (catalogo.error) return <Aviso tono="error" texto={mensajeDeError(catalogo.error)} />;
  const actual = localId ?? locales[0]?.[0] ?? null;
  const filas = (catalogo.data ?? []).filter((r) => r.localId === actual);
  return (
    <View style={{ gap: espacio[4], paddingTop: espacio[4] }}>
      <GrupoChips etiqueta="Comercio">
        {locales.map(([id, nombre]) => (
          <Chip key={id} texto={nombre} seleccionado={id === actual} onPress={() => setLocalId(id)} />
        ))}
      </GrupoChips>
      {actualizar.isError ? <Aviso tono="error" texto={mensajeDeError(actualizar.error)} /> : null}
      {filas.map((r) => {
        const e = edicion[r.itemId] ?? { precio: String(r.precio / 100), disponible: r.disponible };
        const nuevo = Math.round(Number(e.precio.replace(',', '.')) * 100) || 0;
        return (
          <View key={r.itemId} style={{ gap: espacio[2], paddingVertical: espacio[2] }}>
            <Texto variante="enfasis">{r.nombre}</Texto>
            <Campo etiqueta={`Precio ($) · ahora ${formatPesos(r.precio)}`} valor={e.precio} onCambio={(v) => setEdicion({ ...edicion, [r.itemId]: { ...e, precio: v } })} teclado="numeric" />
            <GrupoChips etiqueta="Disponibilidad">
              <Chip texto="Disponible" seleccionado={e.disponible} onPress={() => setEdicion({ ...edicion, [r.itemId]: { ...e, disponible: true } })} />
              <Chip texto="Agotado" seleccionado={!e.disponible} onPress={() => setEdicion({ ...edicion, [r.itemId]: { ...e, disponible: false } })} />
            </GrupoChips>
            <Boton
              texto={`Guardar ${formatPesos(nuevo)}`}
              variante="secundario"
              deshabilitado={nuevo === r.precio && e.disponible === r.disponible}
              cargando={actualizar.isPending && actualizar.variables?.itemId === r.itemId}
              onPress={() => actualizar.mutate({ itemId: r.itemId, precio: nuevo, disponible: e.disponible })}
            />
          </View>
        );
      })}
    </View>
  );
}
