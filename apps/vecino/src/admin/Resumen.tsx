import { View } from 'react-native';
import { Seccion } from '@tuki/core/src/ui/Estructura';
import { Aviso, EstadoCarga } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useResumenAdmin } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { formatPesos } from '@tuki/core/src/domain/money';
import { Metrica } from './Metrica';

export function Resumen({ onIr }: { onIr: (sec: string) => void }) {
  const r = useResumenAdmin(true);
  if (r.isLoading) return <EstadoCarga etiqueta="Cargando el resumen" />;
  if (r.error) return <Aviso tono="error" texto={mensajeDeError(r.error)} />;
  const d = r.data!;
  const hoy = new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <View style={{ gap: espacio[5], paddingTop: espacio[4] }}>
      <Texto variante="nota" tono="secundario">{hoy} · se actualiza cada minuto</Texto>
      <Seccion titulo="Hoy">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio[3] }}>
          <Metrica titulo="Pedidos" valor={String(d.pedidos_hoy)} />
          <Metrica titulo="Ventas (sin cancelados)" valor={formatPesos(d.ventas_hoy_centavos)} detalle="Bruto, en efectivo" />
          <Metrica titulo="En curso" valor={String(d.pedidos_activos)} />
        </View>
      </Seccion>
      <Seccion titulo="Requiere atención">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio[3] }}>
          <Metrica titulo="Pedidos sin repartidor" valor={String(d.pedidos_sin_repartidor)} alerta={d.pedidos_sin_repartidor > 0} detalle="Envíos listos sin entregar" />
          <Metrica titulo="Reclamos abiertos" valor={String(d.reclamos_abiertos)} alerta={d.reclamos_abiertos > 0} />
          <Metrica titulo="Altas de comercio" valor={String(d.altas_pendientes)} alerta={d.altas_pendientes > 0} />
          <Metrica titulo="Solicitudes de repartidor" valor={String(d.repartidores_pendientes)} alerta={d.repartidores_pendientes > 0} />
        </View>
      </Seccion>
      <Seccion titulo="Red">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio[3] }}>
          <Metrica titulo="Comercios activos" valor={String(d.locales)} detalle={d.locales_prueba ? `+ ${d.locales_prueba} de prueba` : undefined} />
          <Metrica titulo="Repartidores disponibles" valor={String(d.repartidores_disponibles)} />
        </View>
        <Texto variante="nota" tono="terciario">Ventas y pedidos se cuentan desde las 00:00 de Rafaela. Los números son exactos: salen de la base, no de estimaciones.</Texto>
      </Seccion>
      <Boton texto="Ver pedidos en curso" variante="secundario" ancho onPress={() => onIr('pedidos')} />
    </View>
  );
}
