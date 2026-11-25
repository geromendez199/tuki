// Cola de verificación de comercios: los que esperan revisión primero. Al elegir uno se abre su pestaña fiscal.
import { useState } from 'react';
import { View } from 'react-native';
import { Aviso } from '@tuki/core/src/ui/Estados';
import { Chip, GrupoChips } from '@tuki/core/src/ui/Controles';
import { Insignia } from '@tuki/core/src/ui/Estados';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useColaKyb } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { ETIQUETA_KYB, formatearCuit, type FilaKyb } from '@tuki/core/src/domain/finanzas';
import { TablaDatos, type Columna } from '../ui/TablaDatos';

const FILTROS: { id: string | null; texto: string }[] = [
  { id: null, texto: 'Todos' }, { id: 'pending_review', texto: 'Por revisar' }, { id: 'approved', texto: 'Aprobados' }, { id: 'suspended', texto: 'Suspendidos' }, { id: 'rejected', texto: 'Rechazados' },
];

export function Verificacion({ onElegir }: { onElegir: (id: string) => void }) {
  const [filtro, setFiltro] = useState<string | null>('pending_review');
  const q = useColaKyb(filtro, true);
  const columnas: Columna<FilaKyb>[] = [
    { id: 'n', titulo: 'Comercio', peso: 2, valor: (f) => f.nombre, celda: (f) => <View><Texto variante="enfasis" numberOfLines={1}>{f.nombre}</Texto><Texto variante="nota" tono="secundario" numberOfLines={1}>{f.razon_social}</Texto></View> },
    { id: 'c', titulo: 'CUIT', peso: 1.4, celda: (f) => <Texto variante="cuerpo" tabular>{formatearCuit(f.cuit)}</Texto> },
    { id: 'e', titulo: 'Estado', peso: 1.3, valor: (f) => f.estado, celda: (f) => <Insignia texto={ETIQUETA_KYB[f.estado]} tono={f.estado === 'approved' ? 'ok' : f.estado === 'pending_review' ? 'alerta' : 'error'} /> },
    { id: 'b', titulo: 'Datos bancarios', peso: 1.3, celda: (f) => <Insignia texto={f.banco ? 'Cargados' : 'Faltan'} tono={f.banco ? 'ok' : 'alerta'} /> },
    { id: 'p', titulo: 'Comisión', peso: 1, alinear: 'der', valor: (f) => f.comision, celda: (f) => <Texto variante="cuerpo" tabular>{f.comision} %</Texto> },
  ];
  return (
    <View style={{ gap: espacio[4] }}>
      <GrupoChips etiqueta="Estado de verificación">
        {FILTROS.map((f) => <Chip key={f.texto} texto={f.texto} seleccionado={filtro === f.id} onPress={() => setFiltro(f.id)} />)}
      </GrupoChips>
      {q.data && q.data.sin_datos > 0 ? <Aviso tono="info" texto={`${q.data.sin_datos} comercio(s) todavía no tienen razón social ni CUIT: no aparecen acá hasta cargarlos desde su pestaña "Fiscal y comisión".`} /> : null}
      <TablaDatos etiqueta="Verificación de comercios" columnas={columnas} filas={q.data?.filas} clave={(f) => f.id} cargando={q.isLoading} error={q.error ? mensajeDeError(q.error) : null} onFila={(f) => onElegir(f.id)}
        vacio={{ icono: 'tienda', titulo: filtro === 'pending_review' ? 'No hay comercios esperando revisión' : 'No hay comercios en este estado', texto: 'Los comercios aparecen cuando se cargan sus datos fiscales.' }} />
    </View>
  );
}
