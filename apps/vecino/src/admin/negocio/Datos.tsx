// Datos generales del negocio. Solo se envía lo que cambió; el servidor valida y audita.
import { useState } from 'react';
import { View } from 'react-native';
import { Grilla } from '../Grilla';
import { Campo } from '@tuki/core/src/ui/Controles';
import { Aviso } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useAdminGuardarLocal } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import type { Local } from '@tuki/core/src/domain/types';

type Campos = { nombre: string; rubro: string; barrio: string; referencia: string; punto_retiro: string; logo_url: string };

function desdeLocal(l: Local): Campos {
  return { nombre: l.nombre, rubro: l.rubro, barrio: l.barrio, referencia: l.referencia, punto_retiro: l.puntoRetiro, logo_url: l.logo ?? '' };
}

export function Datos({ local }: { local: Local }) {
  const guardar = useAdminGuardarLocal();
  const original = desdeLocal(local);
  const [f, setF] = useState<Campos>(original);
  const cambios = (Object.keys(original) as (keyof Campos)[]).filter((k) => f[k].trim() !== original[k].trim());
  const enviar = () => {
    const datos: Record<string, string | null> = {};
    for (const k of cambios) datos[k] = k === 'logo_url' ? (f.logo_url.trim() || null) : f[k].trim();
    guardar.mutate({ local: local.id, datos });
  };
  return (
    <View style={{ gap: espacio[5] }}>
      <Grilla>
        <Campo etiqueta="Nombre del comercio" valor={f.nombre} onCambio={(v) => setF({ ...f, nombre: v })} maxLength={80} />
        <Campo etiqueta="Rubro (exacto, como en la lista de Tuki)" valor={f.rubro} onCambio={(v) => setF({ ...f, rubro: v })} />
        <Campo etiqueta="Barrio de referencia" valor={f.barrio} onCambio={(v) => setF({ ...f, barrio: v })} />
        <Campo etiqueta="Punto de retiro" valor={f.punto_retiro} onCambio={(v) => setF({ ...f, punto_retiro: v })} maxLength={120} />
        <Campo etiqueta="Dónde está (referencia para el cliente)" valor={f.referencia} onCambio={(v) => setF({ ...f, referencia: v })} maxLength={120} />
        <Campo etiqueta="Logo (dirección https)" valor={f.logo_url} onCambio={(v) => setF({ ...f, logo_url: v })} autoCapitalize="none" placeholder="https://…" />
      </Grilla>
      {guardar.isError ? <Aviso tono="error" texto={mensajeDeError(guardar.error)} /> : null}
      {guardar.isSuccess && cambios.length === 0 ? <Aviso tono="ok" texto="Guardado en el servidor." /> : null}
      <Boton texto={cambios.length ? `Guardar ${cambios.length} ${cambios.length === 1 ? 'cambio' : 'cambios'}` : 'Sin cambios para guardar'} ancho deshabilitado={cambios.length === 0} cargando={guardar.isPending} onPress={enviar} />
      <Texto variante="nota" tono="terciario">Los cambios se publican en la app al guardar.</Texto>
    </View>
  );
}
