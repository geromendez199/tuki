// Altas de comercio: revisar titularidad y decidir. Las decisiones quedan registradas en auditoría (lado servidor).
import { useState } from 'react';
import { View } from 'react-native';
import { Campo, Segmentado } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoCarga, EstadoVacio, Insignia } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Fila, Grupo, Seccion } from '@tuki/core/src/ui/Estructura';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useAltasAdmin, useResolverAlta } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import type { EstadoAlta } from '@tuki/core/src/domain/alta';

const ESTADO_TXT: Record<EstadoAlta, string> = { pendiente: 'Pendiente', documentos_recibidos: 'Documentos recibidos', verificada: 'Verificada', rechazada: 'Rechazada' };

export function Comercios() {
  const [estado, setEstado] = useState<EstadoAlta>('pendiente');
  const altas = useAltasAdmin(true, estado);
  const resolver = useResolverAlta();
  const [motivo, setMotivo] = useState<Record<string, string>>({});
  return (
    <View style={{ gap: espacio[4], paddingTop: espacio[4] }}>
      <Segmentado
        etiqueta="Estado de la solicitud"
        valor={estado}
        onCambio={setEstado}
        opciones={[
          { valor: 'pendiente', texto: 'Pendientes' },
          { valor: 'documentos_recibidos', texto: 'Con documentos' },
          { valor: 'verificada', texto: 'Verificadas' },
          { valor: 'rechazada', texto: 'Rechazadas' },
        ]}
      />
      {altas.isLoading ? <EstadoCarga etiqueta="Cargando solicitudes" /> : null}
      {altas.error ? <Aviso tono="error" texto={mensajeDeError(altas.error)} /> : null}
      {altas.data && altas.data.length === 0 ? <EstadoVacio icono="tienda" titulo="No hay solicitudes en este estado" texto="Cuando alguien pida dar de alta un comercio, aparece acá." /> : null}
      {resolver.isError ? <Aviso tono="error" texto={mensajeDeError(resolver.error)} /> : null}
      {(altas.data ?? []).map((a) => (
        <Seccion key={a.id} titulo={`${a.nombreComercial} · ${a.rubro}`}>
          <Grupo>
            <Fila titulo="Solicitud" valor={a.codigo} />
            <Fila titulo="Dirección" detalle={`${a.direccion} · ${a.barrio}`} />
            <Fila titulo="Horario" detalle={a.horarioTexto} />
            <Fila titulo="Titular" detalle={`${a.responsableNombre} · ${a.metodo.replace(/_/g, ' ')}`} derecha={<Insignia texto={ESTADO_TXT[a.estado]} tono={a.estado === 'verificada' ? 'ok' : a.estado === 'rechazada' ? 'alerta' : 'neutro'} />} />
          </Grupo>
          {a.estado !== 'verificada' && a.estado !== 'rechazada' ? (
            <>
              <Campo etiqueta="Motivo (obligatorio para rechazar)" valor={motivo[a.id] ?? ''} onCambio={(v) => setMotivo({ ...motivo, [a.id]: v })} />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio[2] }}>
                {a.estado === 'pendiente' ? <Boton texto="Documentos recibidos" variante="secundario" onPress={() => resolver.mutate({ id: a.id, estado: 'documentos_recibidos' })} /> : null}
                <Boton texto="Verificar y habilitar" onPress={() => resolver.mutate({ id: a.id, estado: 'verificada' })} />
                <Boton texto="Rechazar" variante="peligro" deshabilitado={(motivo[a.id] ?? '').trim().length < 3} onPress={() => resolver.mutate({ id: a.id, estado: 'rechazada', motivo: motivo[a.id] })} />
              </View>
            </>
          ) : null}
          {a.estado === 'rechazada' && a.motivoRechazo ? <Texto variante="nota" tono="secundario">Motivo: {a.motivoRechazo}</Texto> : null}
        </Seccion>
      ))}
    </View>
  );
}
