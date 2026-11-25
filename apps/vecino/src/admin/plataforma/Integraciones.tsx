// Integraciones: qué hay conectado y el registro de llamadas entrantes y salientes. Hoy no hay ninguna conectada.
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Chip, GrupoChips } from '@tuki/core/src/ui/Controles';
import { Aviso, Insignia } from '@tuki/core/src/ui/Estados';
import { Texto } from '@tuki/core/src/ui/Texto';
import { useTema } from '@tuki/core/src/ui/tema';
import { espacio, radio } from '@tuki/core/src/ui/tokens';
import { useWebhooks } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { ETIQUETA_WEBHOOK, INTEGRACIONES, INTEGRACIONES_ACTIVAS, type EventoWebhook } from '@tuki/core/src/domain/plataforma';
import { Bloque, Panel } from '../Panel';
import { TablaDatos, type Columna } from '../ui/TablaDatos';

const ESTADOS: { id: string | null; texto: string }[] = [{ id: null, texto: 'Todos' }, { id: 'failed', texto: 'Fallaron' }, { id: 'retrying', texto: 'Reintentando' }, { id: 'processed', texto: 'Procesados' }, { id: 'dead', texto: 'Descartados' }];
const tono = (e: EventoWebhook['estado']) => (e === 'processed' ? 'ok' : e === 'received' ? 'neutro' : e === 'retrying' ? 'alerta' : 'error') as 'ok' | 'neutro' | 'alerta' | 'error';

export function Integraciones() {
  const { c } = useTema();
  const [estado, setEstado] = useState<string | null>(null);
  const [abierto, setAbierto] = useState<EventoWebhook | null>(null);
  const q = useWebhooks(estado, null, true);
  const columnas: Columna<EventoWebhook>[] = [
    { id: 'f', titulo: 'Fecha', peso: 1.3, valor: (e) => e.creado, celda: (e) => <Texto variante="nota" tono="secundario">{new Date(e.creado).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })}</Texto> },
    { id: 'p', titulo: 'Proveedor', peso: 1.3, valor: (e) => e.proveedor, celda: (e) => <Texto variante="enfasis">{e.proveedor}</Texto> },
    { id: 'd', titulo: 'Sentido', peso: 1, celda: (e) => <Texto variante="cuerpo">{e.direccion === 'inbound' ? 'Entrante' : 'Saliente'}</Texto> },
    { id: 'v', titulo: 'Evento', peso: 2, celda: (e) => <Texto variante="cuerpo" numberOfLines={1}>{e.evento}</Texto> },
    { id: 'h', titulo: 'HTTP', peso: 0.8, alinear: 'der', valor: (e) => e.http ?? 0, celda: (e) => <Texto variante="cuerpo" tabular>{e.http ?? '—'}</Texto> },
    { id: 'e', titulo: 'Estado', peso: 1.3, celda: (e) => <Insignia texto={ETIQUETA_WEBHOOK[e.estado]} tono={tono(e.estado)} /> },
  ];
  return (
    <View style={{ gap: espacio[4] }}>
      <Bloque>
        {INTEGRACIONES_ACTIVAS.map((i) => (
          <Panel key={i.id} titulo={i.nombre} bajada={i.detalle} ancho={330}>
            <Insignia texto="Conectada" tono="ok" />
            <Texto variante="nota" tono="secundario">{i.privacidad}</Texto>
          </Panel>
        ))}
        {INTEGRACIONES.map((i) => (
          <Panel key={i.id} titulo={i.nombre} bajada={i.detalle} ancho={330}>
            <Insignia texto="No conectada" tono="neutro" />
            <Texto variante="nota" tono="secundario">Falta: {i.falta}</Texto>
          </Panel>
        ))}
      </Bloque>
      <GrupoChips etiqueta="Filtrar llamadas por estado">
        {ESTADOS.map((e) => <Chip key={e.texto} texto={e.texto} seleccionado={estado === e.id} onPress={() => setEstado(e.id)} />)}
      </GrupoChips>
      <TablaDatos etiqueta="Llamadas de integraciones" columnas={columnas} filas={q.data?.filas} clave={(e) => e.id} cargando={q.isLoading} error={q.error ? mensajeDeError(q.error) : null} onFila={(e) => setAbierto(e)}
        vacio={{ icono: 'enlaces', titulo: q.data?.total === 0 ? 'Todavía no hay llamadas registradas' : 'No hay llamadas con ese filtro', texto: 'Cuando se conecte una integración, cada llamada entrante o saliente aparece acá con su estado y su contenido.' }} />
      {abierto ? (
        <Bloque>
          <Panel titulo={`${abierto.proveedor} · ${abierto.evento}`} bajada={`${abierto.direccion === 'inbound' ? 'Entrante' : 'Saliente'} · ${abierto.intentos} intento(s)${abierto.firma_valida === false ? ' · firma inválida' : ''}`} ancho={700}>
            {abierto.error ? <Aviso tono="error" texto={abierto.error} /> : null}
            <Texto variante="etiqueta">Contenido enviado</Texto>
            <ScrollView style={{ maxHeight: 240, borderRadius: radio.md, borderWidth: 1, borderColor: c.linea, padding: espacio[3] }}><Texto variante="nota">{JSON.stringify(abierto.payload, null, 2) ?? 'Sin contenido'}</Texto></ScrollView>
            <Texto variante="etiqueta">Respuesta</Texto>
            <ScrollView style={{ maxHeight: 240, borderRadius: radio.md, borderWidth: 1, borderColor: c.linea, padding: espacio[3] }}><Texto variante="nota">{JSON.stringify(abierto.respuesta, null, 2) ?? 'Sin respuesta'}</Texto></ScrollView>
            <Texto variante="nota" tono="terciario">El reintento manual todavía no está: hace falta una integración real que pueda reenviar la llamada.</Texto>
          </Panel>
        </Bloque>
      ) : null}
    </View>
  );
}
