// Servicios con turno (consultas, peluquería, etc.). Un servicio con turnos no se borra: se desactiva.
import { useState } from 'react';
import { View } from 'react-native';
import { Grilla } from '../Grilla';
import { Campo, Chip, GrupoChips } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoVacio, Insignia } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Fila, Grupo } from '@tuki/core/src/ui/Estructura';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useAdminEliminarServicio, useAdminGuardarServicio } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { formatPesos } from '@tuki/core/src/domain/money';
import type { Local, Servicio } from '@tuki/core/src/domain/types';

type Form = { nombre: string; descripcion: string; duracion: string; precio: string; activo: boolean };
const vacio = (): Form => ({ nombre: '', descripcion: '', duracion: '30', precio: '', activo: true });

export function Servicios({ local }: { local: Local }) {
  const [editando, setEditando] = useState<{ id: string | null } | null>(null);
  const [f, setF] = useState<Form>(vacio());
  const [aviso, setAviso] = useState<string | null>(null);
  const [confirmar, setConfirmar] = useState(false);
  const guardar = useAdminGuardarServicio();
  const eliminar = useAdminEliminarServicio();
  const duracion = Number(f.duracion);
  const precio = f.precio.trim() === '' ? null : Math.round(Number(f.precio.replace(',', '.')) * 100);
  const valido = f.nombre.trim().length >= 3 && duracion >= 5 && duracion <= 240 && (precio === null || precio >= 0);
  const abrir = (s: Servicio | null) => {
    setEditando({ id: s?.id ?? null });
    setF(s ? { nombre: s.nombre, descripcion: s.descripcion, duracion: String(s.duracionMin), precio: s.precio == null ? '' : String(s.precio / 100), activo: s.activo } : vacio());
    setAviso(null); setConfirmar(false);
  };
  const enviar = () => {
    if (!editando) return;
    guardar.mutate(
      { local: local.id, servicio: editando.id, datos: { nombre: f.nombre.trim(), descripcion: f.descripcion.trim(), duracion_min: duracion, precio_centavos: precio, activo: f.activo } },
      { onSuccess: () => { setAviso('Guardado en el servidor.'); setEditando(null); } },
    );
  };
  const quitar = () => {
    if (!editando?.id) return;
    eliminar.mutate({ local: local.id, servicio: editando.id }, {
      onSuccess: (r) => { setAviso(r === 'desactivado' ? 'Tenía turnos: lo desactivamos en lugar de borrarlo.' : 'Servicio eliminado.'); setEditando(null); },
    });
  };
  return (
    <View style={{ gap: espacio[4] }}>
      {aviso ? <Aviso tono="ok" texto={aviso} /> : null}
      {guardar.isError ? <Aviso tono="error" texto={mensajeDeError(guardar.error)} /> : null}
      {eliminar.isError ? <Aviso tono="error" texto={mensajeDeError(eliminar.error)} /> : null}
      <Boton texto="Agregar servicio" ancho variante="secundario" onPress={() => abrir(null)} />
      {editando === null && (local.servicios ?? []).length === 0 ? <EstadoVacio icono="persona" titulo="Sin servicios con turno" texto="Si este comercio atiende con turnos, agregá el servicio para que los clientes puedan reservar." /> : null}
      {editando === null && (local.servicios ?? []).length > 0 ? (
        <Grupo>
          {(local.servicios ?? []).map((s) => (
            <Fila key={s.id} titulo={s.nombre} detalle={`${s.duracionMin} min · ${s.precio == null ? 'Consultar precio' : formatPesos(s.precio)}`} onPress={() => abrir(s)} derecha={<Insignia texto="Editar" />} />
          ))}
        </Grupo>
      ) : null}
      {editando !== null ? (
        <View style={{ gap: espacio[4] }}>
          <Texto variante="enfasis">{editando.id ? 'Editar servicio' : 'Servicio nuevo'}</Texto>
          <Grilla>
            <Campo etiqueta="Nombre del servicio" valor={f.nombre} onCambio={(v) => setF({ ...f, nombre: v })} maxLength={80} />
            <Campo etiqueta="Duración (minutos, 5 a 240)" valor={f.duracion} onCambio={(v) => setF({ ...f, duracion: v })} teclado="numeric" error={f.duracion && (duracion < 5 || duracion > 240) ? 'Entre 5 y 240 minutos.' : null} />
            <Campo etiqueta="Precio ($, vacío = consultar)" valor={f.precio} onCambio={(v) => setF({ ...f, precio: v })} teclado="numeric" />
          </Grilla>
          <Campo etiqueta="Descripción (opcional)" valor={f.descripcion} onCambio={(v) => setF({ ...f, descripcion: v })} multilinea maxLength={500} />
          <GrupoChips etiqueta="Estado">
            <Chip texto="Reservable" seleccionado={f.activo} onPress={() => setF({ ...f, activo: true })} />
            <Chip texto="Pausado" seleccionado={!f.activo} onPress={() => setF({ ...f, activo: false })} />
          </GrupoChips>
          <Boton texto="Guardar servicio" ancho deshabilitado={!valido} cargando={guardar.isPending} onPress={enviar} />
          {editando.id ? (
            confirmar ? (
              <Aviso tono="alerta" titulo="¿Quitar este servicio?" texto="Si tiene turnos, se pausa; si no, se borra." accion={<Boton texto="Sí, quitarlo" variante="peligro" cargando={eliminar.isPending} onPress={quitar} />} />
            ) : (
              <Boton texto="Quitar servicio" variante="fantasma" onPress={() => setConfirmar(true)} />
            )
          ) : null}
          <Boton texto="Volver a la lista" variante="fantasma" onPress={() => setEditando(null)} />
        </View>
      ) : null}
    </View>
  );
}
