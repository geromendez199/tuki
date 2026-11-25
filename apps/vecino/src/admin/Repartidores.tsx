import { useState } from 'react';
import { View } from 'react-native';
import { Campo, Segmentado } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoCarga, EstadoVacio, Insignia } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Fila, Grupo, Seccion } from '@tuki/core/src/ui/Estructura';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useRepartidoresAdmin, useResolverRepartidor } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';

const ESTADO_REP: Record<string, string> = { pendiente: 'Pendiente', aprobado: 'Habilitado', rechazado: 'Rechazado', suspendido: 'Suspendido' };

export function Repartidores() {
  const [filtro, setFiltro] = useState<'pendiente' | 'todos'>('pendiente');
  const lista = useRepartidoresAdmin(true);
  const resolver = useResolverRepartidor();
  const [motivo, setMotivo] = useState<Record<string, string>>({});
  const filas = (lista.data ?? []).filter((r) => filtro === 'todos' || r.estado === 'pendiente');
  return (
    <View style={{ gap: espacio[4], paddingTop: espacio[4] }}>
      <Segmentado etiqueta="Qué ver" valor={filtro} onCambio={setFiltro} opciones={[{ valor: 'pendiente', texto: 'Pendientes' }, { valor: 'todos', texto: 'Todos' }]} />
      {lista.isLoading ? <EstadoCarga etiqueta="Cargando repartidores" /> : null}
      {lista.error ? <Aviso tono="error" texto={mensajeDeError(lista.error)} /> : null}
      {lista.data && filas.length === 0 ? <EstadoVacio icono="reparto" titulo="No hay solicitudes pendientes" texto="Cuando alguien pida ser repartidor, aparece acá." /> : null}
      {resolver.isError ? <Aviso tono="error" texto={mensajeDeError(resolver.error)} /> : null}
      {filas.map((r) => (
        <Seccion key={r.usuarioId} titulo={`${r.nombre} · ${r.vehiculo.replace('_', ' ')}`}>
          <Grupo>
            <Fila titulo="Teléfono" detalle={r.telefono} derecha={<Insignia texto={ESTADO_REP[r.estado]} tono={r.estado === 'aprobado' ? 'ok' : r.estado === 'pendiente' ? 'neutro' : 'alerta'} />} />
            {r.motivo ? <Fila titulo="Motivo" detalle={r.motivo} /> : null}
          </Grupo>
          {r.estado !== 'aprobado' ? <Boton texto="Habilitar" onPress={() => resolver.mutate({ usuario: r.usuarioId, estado: 'aprobado' })} /> : null}
          {r.estado !== 'rechazado' && r.estado !== 'suspendido' ? (
            <>
              <Campo etiqueta="Motivo (obligatorio)" valor={motivo[r.usuarioId] ?? ''} onCambio={(v) => setMotivo({ ...motivo, [r.usuarioId]: v })} />
              <Boton
                texto={r.estado === 'pendiente' ? 'Rechazar' : 'Suspender'}
                variante="peligro"
                deshabilitado={(motivo[r.usuarioId] ?? '').trim().length < 3}
                onPress={() => resolver.mutate({ usuario: r.usuarioId, estado: r.estado === 'pendiente' ? 'rechazado' : 'suspendido', motivo: motivo[r.usuarioId] })}
              />
            </>
          ) : null}
        </Seccion>
      ))}
    </View>
  );
}
