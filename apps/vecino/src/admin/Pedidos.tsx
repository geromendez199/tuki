import { useState } from 'react';
import { View } from 'react-native';
import { Segmentado } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoCarga, EstadoVacio, Insignia } from '@tuki/core/src/ui/Estados';
import { Fila, Grupo } from '@tuki/core/src/ui/Estructura';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { usePedidosAdmin } from '@tuki/core/src/backend/consultas';
import type { GrupoPedidos } from '@tuki/core/src/backend/api';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { formatPesos } from '@tuki/core/src/domain/money';
import { formatRelativo } from '@tuki/core/src/domain/clock';
import { ETIQUETA_ESTADO } from '@tuki/core/src/domain/estados';

export function Pedidos() {
  const [grupo, setGrupo] = useState<GrupoPedidos>('activos');
  const q = usePedidosAdmin(true, grupo);
  return (
    <View style={{ gap: espacio[4], paddingTop: espacio[4] }}>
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
      {q.isLoading ? <EstadoCarga etiqueta="Cargando pedidos" /> : null}
      {q.error ? <Aviso tono="error" texto={mensajeDeError(q.error)} /> : null}
      {q.data && q.data.length === 0 ? <EstadoVacio icono="cocina" titulo="No hay pedidos para mostrar" texto="Cuando entren pedidos, aparecen acá." /> : null}
      {q.data && q.data.length > 0 ? (
        <Grupo>
          {q.data.map((p) => (
            <Fila
              key={p.id}
              titulo={`${p.localNombre} · ${formatPesos(p.total)}`}
              detalle={`${ETIQUETA_ESTADO[p.estado as keyof typeof ETIQUETA_ESTADO] ?? p.estado} · ${p.entrega === 'retiro' ? 'Retiro' : `Envío a ${p.barrio}`} · ${formatRelativo(new Date(p.creadoEn))}`}
              derecha={p.entrega === 'envio' && !p.repartidorAsignado && ['preparacion', 'listo_reparto'].includes(p.estado) ? <Insignia texto="Sin repartidor" tono="alerta" /> : undefined}
              etiquetaAccesible={`Pedido de ${p.localNombre}, ${ETIQUETA_ESTADO[p.estado as keyof typeof ETIQUETA_ESTADO] ?? p.estado}`}
            />
          ))}
        </Grupo>
      ) : null}
      <Texto variante="nota" tono="terciario">Solo lectura: los cambios de estado los hace cada comercio o repartidor desde su cuenta.</Texto>
    </View>
  );
}
