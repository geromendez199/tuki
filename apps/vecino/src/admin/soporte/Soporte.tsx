// Soporte: cola de reclamos y vista 360° de cada uno, con las acciones del servidor (tomar, aplicar solución, confirmar, registrar reintegro).
import { useState } from 'react';
import { View } from 'react-native';
import { Chip, GrupoChips } from '@tuki/core/src/ui/Controles';
import { Insignia } from '@tuki/core/src/ui/Estados';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useCasosLista } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { duracionLegible, ETIQUETA_CASO_ADMIN, ETIQUETA_SOLICITUD, type CasoLista } from '@tuki/core/src/domain/soporte';
import { TablaDatos, type Columna } from '../ui/TablaDatos';
import { Caso360 } from './Caso360';
import { tonoCaso } from './tono';

export function Soporte() {
  const [id, setId] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<'abiertos' | 'resueltos' | 'todos'>('abiertos');
  const q = useCasosLista(filtro, id === null);
  if (id) return <Caso360 id={id} onVolver={() => setId(null)} />;
  const columnas: Columna<CasoLista>[] = [
    { id: 'i', titulo: 'Reclamo', peso: 1.3, valor: (c) => c.id, celda: (c) => <View><Texto variante="enfasis">{c.id}</Texto><Texto variante="nota" tono="secundario">Pedido {c.pedido}</Texto></View> },
    { id: 'l', titulo: 'Comercio', peso: 2, valor: (c) => c.local, celda: (c) => <Texto variante="cuerpo" numberOfLines={1}>{c.local}</Texto> },
    { id: 'e', titulo: 'Estado', peso: 1.5, valor: (c) => c.estado, celda: (c) => <Insignia texto={ETIQUETA_CASO_ADMIN[c.estado]} tono={tonoCaso(c.estado)} /> },
    { id: 's', titulo: 'Pide', peso: 1.1, celda: (c) => <Texto variante="cuerpo">{ETIQUETA_SOLICITUD[c.solicitud]}</Texto> },
    { id: 'o', titulo: 'Atiende', peso: 1.3, celda: (c) => <Texto variante="nota" tono="secundario">{c.operador ?? 'Nadie todavía'}</Texto> },
    { id: 'a', titulo: 'Antigüedad', peso: 1.2, alinear: 'der', valor: (c) => c.minutos, celda: (c) => <View style={{ alignItems: 'flex-end' }}><Texto variante="cuerpo" tabular>{duracionLegible(c.minutos)}</Texto>{c.repetido ? <Texto variante="micro" tono="alerta">Cliente con reclamos repetidos</Texto> : null}</View> },
  ];
  return (
    <View style={{ gap: espacio[4] }}>
      <GrupoChips etiqueta="Qué reclamos ver">
        {([['abiertos', 'Abiertos'], ['resueltos', 'Resueltos'], ['todos', 'Todos']] as const).map(([v, t]) => <Chip key={v} texto={t} seleccionado={filtro === v} onPress={() => setFiltro(v)} />)}
      </GrupoChips>
      <TablaDatos etiqueta="Reclamos" columnas={columnas} filas={q.data} clave={(c) => c.id} cargando={q.isLoading} error={q.error ? mensajeDeError(q.error) : null} onFila={(c) => setId(c.id)}
        vacio={{ icono: 'reclamo', titulo: filtro === 'abiertos' ? 'No hay reclamos abiertos' : 'No hay reclamos en esta lista', texto: 'Cuando un vecino reporte un problema con un pedido, aparece acá.' }} />
    </View>
  );
}
