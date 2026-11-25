// Finanzas del local (solo lectura): saldo, ventas, comisión y neto del período, pedidos y liquidaciones. Todo sale del libro mayor.
import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, BarraSuperior, Seccion, Grupo, Fila } from '@tuki/core/src/ui/Estructura';
import { Aviso, EstadoCarga, EstadoError, EstadoVacio, Insignia } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Segmentado } from '@tuki/core/src/ui/Controles';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useComercioFinanzas } from '@tuki/core/src/backend/consultas';
import { PRESETS_RANGO, rangoPreset, textoRango, type PresetRango } from '@tuki/core/src/domain/comercio';
import { ETIQUETA_LIQUIDACION, avisoCobro, csvPedidos, netoCentavos, textoSaldo } from '@tuki/core/src/domain/comercioFinanzas';
import { formatFecha } from '@tuki/core/src/domain/clock';
import { formatPesos } from '@tuki/core/src/domain/money';
import { descargarTexto } from '../../admin/finanzas/descargar';
import { Cifra } from '../../comercio/Cifra';
import { puedeGestionar } from '@tuki/core/src/domain/equipo';
import { useLocal } from '../../comercio/contexto';

export default function Finanzas() {
  const router = useRouter();
  const { roles, localId, localNombre } = useLocal();
  const gestiona = puedeGestionar(roles, localId);
  const [preset, setPreset] = useState<PresetRango>('30');
  const [aviso, setAviso] = useState<string | null>(null);
  const { desde, hasta } = rangoPreset(preset);
  const q = useComercioFinanzas(gestiona ? localId : null, desde, hasta);
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/comercio/resumen'));
  const f = q.data;
  const saldo = f ? textoSaldo(f.saldo_centavos) : null;
  const falta = f ? avisoCobro(f) : null;

  return (
    <Pantalla barra={<BarraSuperior titulo="Finanzas" subtitulo={localNombre ?? undefined} onVolver={volver} />}>
      {localId && !gestiona ? <EstadoVacio icono="llave" titulo="Finanzas es del encargado" texto="Pedile al encargado del local que te muestre el saldo y las liquidaciones, o que te haga encargado desde Equipo." /> : null}
      {!localId ? <EstadoVacio icono="tienda" titulo="Sin local vinculado" texto="Vinculá tu local desde Cuenta." /> : null}
      {localId && gestiona && q.isLoading ? <EstadoCarga etiqueta="Cargando finanzas" /> : null}
      {q.error && !f ? <EstadoError error={q.error} onReintentar={() => q.refetch()} /> : null}

      {f && saldo ? (
        <>
          {falta ? <View style={{ paddingTop: espacio[4] }}><Aviso tono="alerta" titulo="Todavía no podemos liquidarte" texto={falta} /></View> : null}

          <Seccion titulo="Saldo sin liquidar">
            <View accessible accessibilityLabel={`${saldo.titulo}: ${formatPesos(Math.abs(f.saldo_centavos))}. ${saldo.detalle}`} style={{ gap: espacio[1] }}>
              <Texto variante="nota" tono="secundario">{saldo.titulo}</Texto>
              <Texto variante="display" tabular>{formatPesos(Math.abs(f.saldo_centavos))}</Texto>
              <Texto variante="nota" tono="terciario">{saldo.detalle}</Texto>
            </View>
          </Seccion>

          <Seccion titulo={`Período · ${textoRango(desde, hasta)}`}>
            <Segmentado etiqueta="Período" opciones={PRESETS_RANGO} valor={preset} onCambio={setPreset} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio[5], paddingTop: espacio[3] }}>
              <Cifra titulo="Ventas" valor={formatPesos(f.periodo.ventas_centavos)} nota={`${f.periodo.pedidos} ${f.periodo.pedidos === 1 ? 'pedido' : 'pedidos'}`} />
              <Cifra titulo={`Comisión de Tuki${f.comision_pct !== null ? ` (${String(f.comision_pct).replace('.', ',')} %)` : ''}`} valor={formatPesos(f.periodo.comision_centavos)} />
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio[5], paddingTop: espacio[3] }}>
              <Cifra titulo="Descuentos que pagaste" valor={formatPesos(f.periodo.descuentos_centavos)} />
              <Cifra titulo="Neto para vos" valor={formatPesos(netoCentavos(f.periodo.ventas_centavos, f.periodo.descuentos_centavos, f.periodo.comision_centavos))} nota="Ventas − descuentos − comisión" />
            </View>
            {f.periodo.cobrado_en_local_centavos > 0 ? <Texto variante="nota" tono="terciario">Cobraste {formatPesos(f.periodo.cobrado_en_local_centavos)} en efectivo en el local (retiros). Eso ya lo tenés vos y se descuenta del saldo.</Texto> : null}
          </Seccion>

          <Seccion titulo="Liquidaciones">
            {f.liquidaciones.length === 0 ? (
              <Texto variante="cuerpo" tono="secundario">Todavía no hubo liquidaciones. Tuki las arma por período y te transfiere a tu cuenta.</Texto>
            ) : (
              <Grupo>
                {f.liquidaciones.map((l) => (
                  <Fila
                    key={l.id}
                    icono="billetera"
                    titulo={`${textoRango(l.desde, l.hasta)} · ${formatPesos(l.monto_centavos)}`}
                    detalle={[l.referencia ? `Ref. ${l.referencia}` : null, l.pagada ? formatFecha(new Date(l.pagada)) : null].filter(Boolean).join(' · ')}
                    derecha={<Insignia texto={ETIQUETA_LIQUIDACION[l.estado]} tono={l.estado === 'paid' ? 'ok' : l.estado === 'failed' ? 'error' : 'neutro'} />}
                  />
                ))}
              </Grupo>
            )}
          </Seccion>

          <Seccion titulo={`Pedidos del período · ${f.pedidos.length}`}>
            {f.pedidos.length === 0 ? (
              <Texto variante="cuerpo" tono="secundario">No hay pedidos entregados o retirados en este período.</Texto>
            ) : (
              <>
                <Grupo>
                  {f.pedidos.map((p) => (
                    <Fila
                      key={p.pedido}
                      titulo={`${p.pedido} · ${formatPesos(netoCentavos(p.venta_centavos, p.descuento_centavos, p.comision_centavos))} neto`}
                      detalle={`${formatFecha(new Date(p.fecha))} · Venta ${formatPesos(p.venta_centavos)} · Comisión ${formatPesos(p.comision_centavos)}${p.descuento_centavos > 0 ? ` · Descuento ${formatPesos(p.descuento_centavos)}` : ''}${p.liquidado ? ' · Liquidado' : ''}`}
                    />
                  ))}
                </Grupo>
                {f.pedidos.length >= 200 ? <Texto variante="nota" tono="terciario">Se muestran los 200 más recientes del período.</Texto> : null}
                {aviso ? <Aviso texto={aviso} /> : null}
                <Boton texto="Descargar planilla (CSV)" variante="secundario" onPress={() => {
                  const ok = descargarTexto(`finanzas-${desde}-a-${hasta}.csv`, csvPedidos(f.pedidos, (iso) => formatFecha(new Date(iso))));
                  setAviso(ok ? null : 'La descarga está disponible desde el navegador.');
                }} />
              </>
            )}
          </Seccion>
          <Texto variante="nota" tono="terciario">Las cifras salen del libro mayor de Tuki: lo que ves acá es lo que se contabilizó al entregar o retirar cada pedido.</Texto>
        </>
      ) : null}
    </Pantalla>
  );
}
