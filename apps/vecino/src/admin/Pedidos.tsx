import { useState } from 'react';
import { View } from 'react-native';
import { Segmentado } from '@tuki/core/src/ui/Controles';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { usePedidosAdmin } from '@tuki/core/src/backend/consultas';
import type { GrupoPedidos } from '@tuki/core/src/backend/api';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { formatPesos } from '@tuki/core/src/domain/money';
import { formatRelativo } from '@tuki/core/src/domain/clock';
import { InsigniaEstado } from './ui/InsigniaEstado';
import { TablaDatos, type Columna } from './ui/TablaDatos';

type Pedido = NonNullable<ReturnType<typeof usePedidosAdmin>['data']>[number];

const COLUMNAS: Columna<Pedido>[] = [
  { id: 'local', titulo: 'Comercio', peso: 2, valor: (p) => p.localNombre, celda: (p) => <Texto variante="enfasis" numberOfLines={1}>{p.localNombre}</Texto> },
  { id: 'estado', titulo: 'Estado', peso: 1.4, valor: (p) => p.estado, celda: (p) => <InsigniaEstado tipo="pedido" valor={p.estado} /> },
  { id: 'entrega', titulo: 'Entrega', peso: 1.4, celda: (p) => <Texto variante="cuerpo" numberOfLines={1}>{p.entrega === 'retiro' ? 'Retiro' : `Envío a ${p.barrio}`}</Texto> },
  {
    id: 'reparto', titulo: 'Repartidor', peso: 1.2,
    celda: (p) => p.entrega !== 'envio' ? <Texto variante="nota" tono="terciario">No aplica</Texto>
      : p.repartidorAsignado ? <Texto variante="cuerpo">Asignado</Texto>
      : ['preparacion', 'listo_reparto'].includes(p.estado) ? <Texto variante="etiqueta" tono="alerta">Sin repartidor</Texto>
      : <Texto variante="nota" tono="terciario">Todavía no</Texto>,
  },
  { id: 'total', titulo: 'Total', peso: 1, alinear: 'der', valor: (p) => p.total, celda: (p) => <Texto variante="enfasis" tabular>{formatPesos(p.total)}</Texto> },
  { id: 'hace', titulo: 'Hace', peso: 1, alinear: 'der', valor: (p) => new Date(p.creadoEn).getTime(), celda: (p) => <Texto variante="nota" tono="secundario">{formatRelativo(new Date(p.creadoEn))}</Texto> },
];

export function Pedidos() {
  const [grupo, setGrupo] = useState<GrupoPedidos>('activos');
  const q = usePedidosAdmin(true, grupo);
  return (
    <View style={{ gap: espacio[4], paddingTop: espacio[2] }}>
      <Segmentado
        etiqueta="Qué pedidos ver"
        valor={grupo}
        onCambio={setGrupo}
        opciones={[
          { valor: 'activos', texto: 'En curso' },
          { valor: 'hoy', texto: 'Hoy' },
          { valor: 'todos', texto: 'Últimos 50' },
        ]}
      />
      <TablaDatos
        etiqueta="Pedidos"
        columnas={COLUMNAS}
        filas={q.data}
        clave={(p) => p.id}
        cargando={q.isLoading}
        error={q.error ? mensajeDeError(q.error) : null}
        vacio={{ icono: 'cocina', titulo: 'No hay pedidos para mostrar', texto: 'Cuando entren pedidos, aparecen acá.' }}
      />
      <Texto variante="nota" tono="terciario">Solo lectura: los cambios de estado los hace cada comercio o repartidor desde su cuenta.</Texto>
    </View>
  );
}
