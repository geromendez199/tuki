import { View } from 'react-native';
import { Aviso, EstadoCarga, EstadoVacio } from '@tuki/core/src/ui/Estados';
import { Fila, Grupo } from '@tuki/core/src/ui/Estructura';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useAuditoriaAdmin } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { formatRelativo } from '@tuki/core/src/domain/clock';

const ACCION: Record<string, string> = {
  resolver_alta: 'Alta de comercio',
  resolver_repartidor: 'Solicitud de repartidor',
  asignar_entrega: 'Asignación de entrega',
  borrado_de_datos: 'Borrado de datos a pedido',
};

export function Auditoria() {
  const q = useAuditoriaAdmin(true);
  return (
    <View style={{ gap: espacio[4], paddingTop: espacio[4] }}>
      <Aviso tono="info" texto="Registro de decisiones sensibles. Lo escribe el servidor; no se puede editar desde la app." />
      {q.isLoading ? <EstadoCarga etiqueta="Cargando el registro" /> : null}
      {q.error ? <Aviso tono="error" texto={mensajeDeError(q.error)} /> : null}
      {q.data && q.data.length === 0 ? <EstadoVacio icono="info" titulo="Todavía no hay decisiones registradas" texto="Aparecen acá cuando se aprueba, rechaza o asigna algo." /> : null}
      {q.data && q.data.length > 0 ? (
        <Grupo>
          {q.data.map((a) => (
            <Fila key={a.id} titulo={ACCION[a.accion] ?? a.accion.replace(/_/g, ' ')} detalle={`${a.autorRol} · ${formatRelativo(new Date(a.creadoEn))}`} />
          ))}
        </Grupo>
      ) : null}
    </View>
  );
}
