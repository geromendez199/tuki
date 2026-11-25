// Reportes del local: ventas, pedidos y ticket promedio contra el período anterior de igual largo.
import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, BarraSuperior, Seccion } from '@tuki/core/src/ui/Estructura';
import { EstadoCarga, EstadoError, EstadoVacio } from '@tuki/core/src/ui/Estados';
import { Segmentado } from '@tuki/core/src/ui/Controles';
import { Barras } from '@tuki/core/src/ui/Barras';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useComercioReporte } from '@tuki/core/src/backend/consultas';
import { PRESETS_RANGO, aPesosEnteros, diaCorto, rangoPreset, textoDemora, textoRango, type PresetRango } from '@tuki/core/src/domain/comercio';
import { formatPesos } from '@tuki/core/src/domain/money';
import { Cifra } from '../../comercio/Cifra';
import { useLocal } from '../../comercio/contexto';

type Serie = 'ventas' | 'pedidos';

export default function Reportes() {
  const router = useRouter();
  const { localId, localNombre } = useLocal();
  const [preset, setPreset] = useState<PresetRango>('7');
  const [serie, setSerie] = useState<Serie>('ventas');
  const { desde, hasta } = rangoPreset(preset);
  const q = useComercioReporte(localId, desde, hasta);
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/comercio'));
  const r = q.data;
  const valores = r ? r.serie.map((d) => (serie === 'ventas' ? d.ventas_centavos : d.pedidos)) : [];
  const mitad = r ? Math.floor(r.serie.length / 2) : 0;

  return (
    <Pantalla barra={<BarraSuperior titulo="Reportes" subtitulo={localNombre ?? undefined} onVolver={volver} />}>
      <View style={{ paddingTop: espacio[4] }}>
        <Segmentado etiqueta="Período" opciones={PRESETS_RANGO} valor={preset} onCambio={setPreset} />
      </View>

      {!localId ? <EstadoVacio icono="tienda" titulo="Sin local vinculado" texto="Vinculá tu local desde Cuenta." /> : null}
      {localId && q.isLoading ? <EstadoCarga etiqueta="Cargando reportes" /> : null}
      {q.error && !r ? <EstadoError error={q.error} onReintentar={() => q.refetch()} /> : null}

      {r ? (
        <>
          <Seccion titulo={`${textoRango(desde, hasta)} contra ${textoRango(r.anterior_desde, r.anterior_hasta)}`}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio[5] }}>
              <Cifra titulo="Ventas" valor={formatPesos(r.actual.ventas_centavos)} actual={r.actual.ventas_centavos} anterior={r.anterior.ventas_centavos} contra="el período anterior" nota="Productos, sin envío ni propina" />
              <Cifra titulo="Pedidos" valor={String(r.actual.pedidos)} actual={r.actual.pedidos} anterior={r.anterior.pedidos} contra="el período anterior" />
              <Cifra titulo="Ticket promedio" valor={formatPesos(aPesosEnteros(r.actual.ticket_centavos))} actual={r.actual.ticket_centavos} anterior={r.anterior.ticket_centavos} contra="el período anterior" />
            </View>
          </Seccion>

          <Seccion titulo="Día por día">
            <Segmentado etiqueta="Qué mostrar" opciones={[{ valor: 'ventas', texto: 'Ventas' }, { valor: 'pedidos', texto: 'Pedidos' }]} valor={serie} onCambio={setSerie} />
            {valores.every((v) => v === 0) ? (
              <Texto variante="cuerpo" tono="secundario">No hubo pedidos en este período.</Texto>
            ) : (
              <Barras
                valores={valores}
                etiquetas={r.serie.length > 1 ? [{ indice: 0, texto: diaCorto(r.serie[0].dia) }, { indice: mitad, texto: diaCorto(r.serie[mitad].dia) }] : [{ indice: 0, texto: diaCorto(r.serie[0].dia) }]}
                descripcion={`${serie === 'ventas' ? 'Ventas' : 'Pedidos'} por día. ${r.serie.map((d) => `${diaCorto(d.dia)}: ${serie === 'ventas' ? formatPesos(d.ventas_centavos) : d.pedidos}`).join(', ')}.`}
              />
            )}
          </Seccion>

          <Seccion titulo="Cómo se entregó">
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio[5] }}>
              <Cifra titulo="Envíos" valor={String(r.actual.envios)} actual={r.actual.envios} anterior={r.anterior.envios} contra="el período anterior" />
              <Cifra titulo="Retiros" valor={String(r.actual.retiros)} actual={r.actual.retiros} anterior={r.anterior.retiros} contra="el período anterior" />
              <Cifra menosEsMejor titulo="Cancelados" valor={String(r.actual.cancelados)} actual={r.actual.cancelados} anterior={r.anterior.cancelados} contra="el período anterior" />
            </View>
            <Texto variante="nota" tono="terciario">Demora media de entrega o retiro: {textoDemora(r.actual.demora_media_min)}. Los cancelados no cuentan en pedidos ni ventas.</Texto>
          </Seccion>
        </>
      ) : null}
    </Pantalla>
  );
}
