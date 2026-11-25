import { useState } from 'react';
import { View } from 'react-native';
import { Campo } from '@tuki/core/src/ui/Controles';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useLibroMayor } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { ETIQUETA_ASIENTO, ETIQUETA_PARTE, pesosAR, type AsientoMayor } from '@tuki/core/src/domain/finanzas';
import { TablaDatos, type Columna } from '../ui/TablaDatos';

const COLUMNAS: Columna<AsientoMayor>[] = [
  { id: 'f', titulo: 'Fecha', peso: 1.3, valor: (a) => a.creado, celda: (a) => <Texto variante="nota" tono="secundario">{new Date(a.creado).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</Texto> },
  { id: 'p', titulo: 'Pedido', peso: 1.2, valor: (a) => a.pedido ?? '', celda: (a) => <Texto variante="cuerpo">{a.pedido ?? '—'}</Texto> },
  { id: 't', titulo: 'Concepto', peso: 1.8, valor: (a) => a.tipo, celda: (a) => <Texto variante="enfasis" numberOfLines={1}>{ETIQUETA_ASIENTO[a.tipo] ?? a.tipo}</Texto> },
  { id: 'q', titulo: 'Cuenta', peso: 2, celda: (a) => <Texto variante="cuerpo" numberOfLines={1}>{ETIQUETA_PARTE[a.parte] ?? a.parte}{a.nombre && a.parte !== 'platform' ? ` · ${a.nombre}` : ''}</Texto> },
  { id: 'm', titulo: 'Debe / Haber', peso: 1.4, alinear: 'der', valor: (a) => a.monto, celda: (a) => <Texto variante="enfasis" tabular tono={a.monto < 0 ? 'secundario' : 'principal'}>{a.monto > 0 ? `Debe ${pesosAR(a.monto)}` : `Haber ${pesosAR(-a.monto)}`}</Texto> },
];

export function Libro() {
  const [buscado, setBuscado] = useState('');
  const pedido = buscado.trim() || null;
  const q = useLibroMayor(pedido, true);
  return (
    <View style={{ gap: espacio[4] }}>
      <Texto variante="nota" tono="secundario">Cada pedido entregado deja un asiento de partida doble: lo que suma en el Debe es igual a lo que suma en el Haber. Los asientos no se editan ni se borran; las correcciones son ajustes nuevos.</Texto>
      <Campo etiqueta="Buscar por número de pedido" valor={buscado} onCambio={setBuscado} placeholder="Ej.: PED-000123" maxLength={20} autoCapitalize="characters" />
      <TablaDatos etiqueta="Libro mayor" columnas={COLUMNAS} filas={q.data} clave={(a) => String(a.id)} cargando={q.isLoading} error={q.error ? mensajeDeError(q.error) : null} vacio={{ icono: 'nota', titulo: pedido ? 'Ese pedido no tiene asientos' : 'Todavía no hay asientos', texto: 'Se crean cuando un pedido se entrega.' }} />
    </View>
  );
}
