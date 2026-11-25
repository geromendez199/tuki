// Carta del negocio: alta, edición, precio, disponibilidad y categoría. Un producto con pedidos no se borra: se oculta.
import { useState } from 'react';
import { View } from 'react-native';
import { Grilla } from '../Grilla';
import { Campo, Chip, GrupoChips } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoVacio, Insignia } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Fila, Grupo } from '@tuki/core/src/ui/Estructura';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useAdminEliminarProducto, useAdminGuardarProducto } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { formatPesos } from '@tuki/core/src/domain/money';
import type { Local, MenuItem } from '@tuki/core/src/domain/types';

const CATEGORIAS = ['Medicamentos', 'Antiparasitarios', 'Alimento', 'Higiene y cuidado', 'Accesorios y juguetes', 'Suplementos', 'Otros'];
type Form = { nombre: string; descripcion: string; precio: string; disponible: boolean; vegetariano: boolean; porciones: string; categoria: string; imagen: string };
const vacio = (): Form => ({ nombre: '', descripcion: '', precio: '', disponible: true, vegetariano: false, porciones: '0', categoria: '', imagen: '' });
const desde = (m: MenuItem): Form => ({
  nombre: m.nombre, descripcion: m.descripcion, precio: String(m.precio / 100), disponible: m.disponible, vegetariano: m.vegetariano,
  porciones: String(m.porciones), categoria: m.categoria ?? '', imagen: m.imagen ?? '',
});

export function Productos({ local }: { local: Local }) {
  const [editando, setEditando] = useState<{ id: string | null } | null>(null);
  const [f, setF] = useState<Form>(vacio());
  const [aviso, setAviso] = useState<string | null>(null);
  const [confirmar, setConfirmar] = useState<string | null>(null);
  const guardar = useAdminGuardarProducto();
  const eliminar = useAdminEliminarProducto();
  const abrir = (m: MenuItem | null) => {
    setEditando({ id: m?.id ?? null });
    setF(m ? desde(m) : vacio());
    setAviso(null); setConfirmar(null);
  };
  const centavos = Math.round(Number(f.precio.replace(',', '.')) * 100);
  const valido = f.nombre.trim().length >= 2 && Number.isFinite(centavos) && centavos >= 0;
  const enviar = () => {
    if (!editando) return;
    guardar.mutate(
      { local: local.id, item: editando.id, datos: { nombre: f.nombre.trim(), descripcion: f.descripcion.trim(), precio_centavos: centavos, disponible: f.disponible, vegetariano: f.vegetariano, porciones: Number(f.porciones) || 0, categoria: f.categoria || null, imagen_url: f.imagen.trim() || null } },
      { onSuccess: () => { setAviso('Guardado en el servidor.'); setEditando(null); } },
    );
  };
  const borrar = (id: string) => {
    eliminar.mutate({ local: local.id, item: id }, {
      onSuccess: (r) => { setAviso(r === 'ocultado' ? 'Tenía pedidos: lo ocultamos de la carta en lugar de borrarlo.' : 'Producto eliminado.'); setEditando(null); setConfirmar(null); },
    });
  };
  return (
    <View style={{ gap: espacio[4] }}>
      <Texto variante="nota" tono="secundario">{local.menu.length} productos · {local.menu.filter((m) => m.disponible).length} disponibles</Texto>
      {aviso ? <Aviso tono="ok" texto={aviso} /> : null}
      {guardar.isError ? <Aviso tono="error" texto={mensajeDeError(guardar.error)} /> : null}
      {eliminar.isError ? <Aviso tono="error" texto={mensajeDeError(eliminar.error)} /> : null}
      <Boton texto="Agregar producto" ancho variante="secundario" onPress={() => abrir(null)} />
      {local.menu.length === 0 ? <EstadoVacio icono="cocina" titulo="Todavía no hay productos" texto="Agregá el primero para que el comercio aparezca con su carta." /> : null}
      {editando === null && local.menu.length > 0 ? (
        <Grupo>
          {local.menu.map((m) => (
            <Fila
              key={m.id}
              titulo={m.nombre}
              detalle={`${formatPesos(m.precio)}${m.categoria ? ` · ${m.categoria}` : ''}`}
              derecha={<Insignia texto={m.disponible ? 'Disponible' : 'Agotado'} tono={m.disponible ? 'ok' : 'alerta'} />}
              onPress={() => abrir(m)}
              etiquetaAccesible={`Editar ${m.nombre}, ${formatPesos(m.precio)}, ${m.disponible ? 'disponible' : 'agotado'}`}
            />
          ))}
        </Grupo>
      ) : null}
      {editando !== null ? (
        <View style={{ gap: espacio[4] }}>
          <Texto variante="enfasis">{editando.id ? 'Editar producto' : 'Producto nuevo'}</Texto>
          <Grilla>
            <Campo etiqueta="Nombre" valor={f.nombre} onCambio={(v) => setF({ ...f, nombre: v })} maxLength={80} />
            <Campo etiqueta="Precio ($)" valor={f.precio} onCambio={(v) => setF({ ...f, precio: v })} teclado="numeric" error={f.precio && !valido ? 'Revisá el precio.' : null} />
          </Grilla>
          <Campo etiqueta="Descripción (opcional)" valor={f.descripcion} onCambio={(v) => setF({ ...f, descripcion: v })} multilinea maxLength={500} />
          <GrupoChips etiqueta="Disponibilidad">
            <Chip texto="Disponible" seleccionado={f.disponible} onPress={() => setF({ ...f, disponible: true })} />
            <Chip texto="Agotado por ahora" seleccionado={!f.disponible} onPress={() => setF({ ...f, disponible: false })} />
          </GrupoChips>
          <GrupoChips etiqueta="Categoría">
            {CATEGORIAS.map((c) => (
              <Chip key={c} texto={c} seleccionado={f.categoria === c} onPress={() => setF({ ...f, categoria: f.categoria === c ? '' : c })} />
            ))}
          </GrupoChips>
          <GrupoChips etiqueta="Opciones">
            <Chip texto="Vegetariano" seleccionado={f.vegetariano} onPress={() => setF({ ...f, vegetariano: !f.vegetariano })} />
          </GrupoChips>
          <Grilla>
            <Campo etiqueta="Porciones que rinde (0 si no aplica)" valor={f.porciones} onCambio={(v) => setF({ ...f, porciones: v })} teclado="numeric" />
            <Campo etiqueta="Foto (dirección https)" valor={f.imagen} onCambio={(v) => setF({ ...f, imagen: v })} autoCapitalize="none" placeholder="https://…" />
          </Grilla>
          <Boton texto="Guardar producto" ancho deshabilitado={!valido} cargando={guardar.isPending} onPress={enviar} />
          {editando.id ? (
            confirmar === editando.id ? (
              <Aviso tono="alerta" titulo="¿Quitarlo de la carta?" texto="Si tiene pedidos, se oculta; si no, se borra." accion={<Boton texto="Sí, quitarlo" variante="peligro" cargando={eliminar.isPending} onPress={() => borrar(editando.id!)} />} />
            ) : (
              <Boton texto="Quitar de la carta" variante="fantasma" onPress={() => setConfirmar(editando.id)} />
            )
          ) : null}
          <Boton texto="Volver a la lista" variante="fantasma" onPress={() => setEditando(null)} />
        </View>
      ) : null}
    </View>
  );
}
