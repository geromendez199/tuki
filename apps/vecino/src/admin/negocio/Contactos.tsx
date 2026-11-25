// Teléfonos, WhatsApp y web que ve el cliente en la ficha.
import { useState } from 'react';
import { View } from 'react-native';
import { Campo, Chip, GrupoChips } from '@tuki/core/src/ui/Controles';
import { Aviso } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useAdminGuardarLocal } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import type { Contacto, Local } from '@tuki/core/src/domain/types';

const TIPOS: { id: Contacto['tipo']; texto: string }[] = [
  { id: 'telefono', texto: 'Teléfono' },
  { id: 'whatsapp', texto: 'WhatsApp' },
  { id: 'web', texto: 'Web' },
];

export function Contactos({ local }: { local: Local }) {
  const guardar = useAdminGuardarLocal();
  const [lista, setLista] = useState<Contacto[]>(local.contactos ?? []);
  const actual = JSON.stringify(local.contactos ?? []);
  const cambio = JSON.stringify(lista) !== actual;
  const invalido = lista.some((c) => !c.titulo.trim() || !c.valor.trim());
  const editar = (i: number, p: Partial<Contacto>) => setLista(lista.map((c, k) => (k === i ? { ...c, ...p } : c)));
  const quitar = (i: number) => setLista(lista.filter((_, k) => k !== i));
  return (
    <View style={{ gap: espacio[4] }}>
      {lista.length === 0 ? <Texto variante="nota" tono="secundario">Este comercio todavía no tiene contactos cargados.</Texto> : null}
      {lista.map((c, i) => (
        <View key={i} style={{ gap: espacio[2], paddingBottom: espacio[3], borderBottomWidth: 1, borderColor: '#E5DECF' }}>
          <GrupoChips etiqueta="Tipo de contacto">
            {TIPOS.map((t) => (
              <Chip key={t.id} texto={t.texto} seleccionado={c.tipo === t.id} onPress={() => editar(i, { tipo: t.id })} />
            ))}
          </GrupoChips>
          <Campo etiqueta="Nombre que se muestra" valor={c.titulo} onCambio={(v) => editar(i, { titulo: v })} maxLength={60} />
          <Campo etiqueta={c.tipo === 'web' ? 'Dirección web' : 'Número (con código de área)'} valor={c.valor} onCambio={(v) => editar(i, { valor: v, texto: v })} autoCapitalize="none" />
          <Boton texto="Quitar este contacto" variante="fantasma" onPress={() => quitar(i)} />
        </View>
      ))}
      <Boton texto="Agregar contacto" variante="secundario" ancho onPress={() => setLista([...lista, { titulo: '', tipo: 'telefono', valor: '', texto: '' }])} />
      {guardar.isError ? <Aviso tono="error" texto={mensajeDeError(guardar.error)} /> : null}
      <Boton
        texto={cambio ? 'Guardar contactos' : 'Sin cambios para guardar'}
        ancho
        deshabilitado={!cambio || invalido}
        cargando={guardar.isPending}
        onPress={() => guardar.mutate({ local: local.id, datos: { contactos: lista.map((c) => ({ titulo: c.titulo.trim(), tipo: c.tipo, valor: c.valor.trim(), texto: c.valor.trim() })) } })}
      />
    </View>
  );
}
