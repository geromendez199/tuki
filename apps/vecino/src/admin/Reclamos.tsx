import { View } from 'react-native';
import { Aviso, EstadoCarga, EstadoVacio } from '@tuki/core/src/ui/Estados';
import { Fila, Grupo } from '@tuki/core/src/ui/Estructura';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useReclamosAdmin } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { formatRelativo } from '@tuki/core/src/domain/clock';

export function Reclamos() {
  const q = useReclamosAdmin(true);
  return (
    <View style={{ gap: espacio[4], paddingTop: espacio[4] }}>
      {q.isLoading ? <EstadoCarga etiqueta="Cargando reclamos" /> : null}
      {q.error ? <Aviso tono="error" texto={mensajeDeError(q.error)} /> : null}
      {q.data && q.data.length === 0 ? <EstadoVacio icono="reclamo" titulo="No hay reclamos abiertos" texto="Cuando un vecino reporte un problema con un pedido, aparece acá." /> : null}
      {q.data && q.data.length > 0 ? (
        <Grupo>
          {q.data.map((c) => (
            <Fila key={c.id} titulo={`${c.localNombre} · ${c.motivo.replace(/_/g, ' ')}`} detalle={`${c.estado.replace(/_/g, ' ')} · ${formatRelativo(new Date(c.creadoEn))}`} />
          ))}
        </Grupo>
      ) : null}
    </View>
  );
}
