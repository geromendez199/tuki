import { useState } from 'react';
import { View } from 'react-native';
import { Campo } from '@tuki/core/src/ui/Controles';
import { Aviso } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { Insignia } from '@tuki/core/src/ui/Estados';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useActualizarLiquidacion, useAjusteManual, useComerciosCobro, useCrearLiquidacion } from '@tuki/core/src/backend/consultas';
import { opsLiquidacionDetalle } from '@tuki/core/src/backend/api';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { csvLiquidacion, fechaCorta, fechaValida, motivoNoLiquidable, parsearMonto, pesosAR, periodoDe, type Liquidacion, type ResumenFinanzas } from '@tuki/core/src/domain/finanzas';
import { Bloque, Panel } from '../Panel';
import { InsigniaEstado } from '../ui/InsigniaEstado';
import { TablaDatos, type Columna } from '../ui/TablaDatos';
import { descargarTexto } from './descargar';

type Comercio = ResumenFinanzas['comercios'][number];

export function Comercios({ comercios, liquidaciones, puedeAjustar, puedeLiquidar }: { comercios: Comercio[]; liquidaciones: Liquidacion[]; puedeAjustar: boolean; puedeLiquidar: boolean }) {
  const [ajustando, setAjustando] = useState<Comercio | null>(null);
  const cobro = useComerciosCobro(true).data;
  const columnas: Columna<Comercio>[] = [
    { id: 'n', titulo: 'Comercio', peso: 2.2, valor: (c) => c.nombre, celda: (c) => <Texto variante="enfasis" numberOfLines={1}>{c.nombre}</Texto> },
    { id: 'p', titulo: 'Pedidos', peso: 0.9, alinear: 'der', valor: (c) => c.pedidos, celda: (c) => <Texto variante="cuerpo" tabular>{c.pedidos}</Texto> },
    { id: 's', titulo: 'Saldo sin liquidar', peso: 1.6, alinear: 'der', valor: (c) => c.saldo, celda: (c) => <Texto variante="enfasis" tabular tono={c.saldo < 0 ? 'error' : 'principal'}>{pesosAR(c.saldo)}</Texto> },
    { id: 'd', titulo: 'Quién debe', peso: 1.6, celda: (c) => <Texto variante="nota" tono="secundario">{c.saldo >= 0 ? 'Tuki le debe al comercio' : 'El comercio le debe a Tuki'}</Texto> },
    { id: 'l', titulo: 'Liquidación', peso: 1.6, celda: (c) => {
      if (c.saldo <= 0) return <Texto variante="nota" tono="terciario">—</Texto>;
      const m = motivoNoLiquidable(cobro?.find((x) => x.id === c.id));
      return <Insignia texto={m ? `No entra: ${m.toLowerCase()}` : 'Entra en el lote'} tono={m ? 'alerta' : 'ok'} />;
    } },
    { id: 'a', titulo: 'Acción', peso: 1.2, alinear: 'der', celda: (c) => (puedeAjustar ? <Boton texto="Ajustar" variante="fantasma" onPress={() => setAjustando(c)} /> : <Texto variante="nota" tono="terciario">—</Texto>) },
  ];
  return (
    <View style={{ gap: espacio[4] }}>
      {puedeLiquidar ? <NuevoLote /> : null}
      <Bloque>
        <Panel titulo="Lotes de liquidación" bajada="Cada lote reúne los saldos a favor de los comercios de un período. Los saldos en contra quedan para el próximo." ancho={700}>
          <Lotes lotes={liquidaciones} puedeLiquidar={puedeLiquidar} />
        </Panel>
      </Bloque>
      {ajustando ? <PanelAjuste comercio={ajustando} onCerrar={() => setAjustando(null)} /> : null}
      <Bloque>
        <Panel titulo="Saldos sin liquidar" bajada="Positivo: Tuki le debe al comercio. Negativo: el comercio le debe a Tuki." ancho={700}>
          <TablaDatos etiqueta="Saldos de comercios" columnas={columnas} filas={comercios} clave={(c) => c.id} vacio={{ icono: 'tienda', titulo: 'No hay saldos pendientes', texto: 'Se generan al entregarse los pedidos.' }} />
        </Panel>
      </Bloque>
    </View>
  );
}

function NuevoLote() {
  const crear = useCrearLiquidacion();
  const inicial = periodoDe('7d');
  const [desde, setDesde] = useState(inicial.desde);
  const [hasta, setHasta] = useState(inicial.hasta);
  const valido = fechaValida(desde) && fechaValida(hasta) && desde <= hasta;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      <Panel titulo="Armar un lote" bajada="Elegí el período (AAAA-MM-DD). Solo entran saldos del período que todavía no estén liquidados." ancho={560}>
        <Campo etiqueta="Desde" valor={desde} onCambio={setDesde} maxLength={10} />
        <Campo etiqueta="Hasta" valor={hasta} onCambio={setHasta} maxLength={10} />
        {crear.isError ? <Aviso tono="error" texto={mensajeDeError(crear.error)} /> : null}
        {crear.isSuccess ? <Aviso tono="ok" texto="Lote creado. Lo ves abajo en pendiente." /> : null}
        <View style={{ flexDirection: 'row' }}>
          <Boton texto="Crear lote" cargando={crear.isPending} deshabilitado={!valido} onPress={() => crear.mutate({ desde, hasta })} />
        </View>
      </Panel>
    </View>
  );
}

function Lotes({ lotes, puedeLiquidar }: { lotes: Liquidacion[]; puedeLiquidar: boolean }) {
  const act = useActualizarLiquidacion();
  const [pagando, setPagando] = useState<string | null>(null);
  const [ref, setRef] = useState('');
  const [aviso, setAviso] = useState<string | null>(null);
  const exportar = async (l: Liquidacion) => {
    const detalle = await opsLiquidacionDetalle(l.id);
    const ok = descargarTexto(`liquidacion-${l.desde}-a-${l.hasta}.csv`, csvLiquidacion(detalle));
    setAviso(ok ? null : 'La descarga está disponible en la versión web.');
  };
  const columnas: Columna<Liquidacion>[] = [
    { id: 'p', titulo: 'Período', peso: 1.8, valor: (l) => l.desde, celda: (l) => <Texto variante="enfasis">{fechaCorta(l.desde)} al {fechaCorta(l.hasta)}</Texto> },
    { id: 'c', titulo: 'Comercios', peso: 1, alinear: 'der', celda: (l) => <Texto variante="cuerpo" tabular>{l.comercios}</Texto> },
    { id: 't', titulo: 'Total', peso: 1.4, alinear: 'der', valor: (l) => l.total, celda: (l) => <Texto variante="enfasis" tabular>{pesosAR(l.total)}</Texto> },
    { id: 'e', titulo: 'Estado', peso: 1.3, celda: (l) => <View style={{ gap: 2, alignItems: 'flex-start' }}><InsigniaEstado tipo="liquidacion" valor={l.estado} />{l.referencia ? <Texto variante="micro" tono="secundario">Ref. {l.referencia}</Texto> : null}</View> },
    {
      id: 'a', titulo: 'Acción', peso: 2.6, alinear: 'der',
      celda: (l) => (
        <View style={{ flexDirection: 'row', gap: espacio[2], flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <Boton texto="Descargar CSV" variante="fantasma" onPress={() => exportar(l)} />
          {puedeLiquidar && (l.estado === 'pending' || l.estado === 'failed') ? <Boton texto="En proceso" variante="secundario" cargando={act.isPending} onPress={() => act.mutate({ id: l.id, estado: 'processing', referencia: '' })} /> : null}
          {puedeLiquidar && l.estado === 'processing' ? <Boton texto="Marcar pagada" variante="secundario" onPress={() => { setPagando(l.id); setRef(''); }} /> : null}
          {puedeLiquidar && l.estado === 'processing' ? <Boton texto="Falló" variante="fantasma" onPress={() => act.mutate({ id: l.id, estado: 'failed', referencia: '' })} /> : null}
        </View>
      ),
    },
  ];
  return (
    <View style={{ gap: espacio[3] }}>
      {aviso ? <Aviso tono="info" texto={aviso} /> : null}
      {act.isError ? <Aviso tono="error" texto={mensajeDeError(act.error)} /> : null}
      {pagando ? (
        <View style={{ gap: espacio[2] }}>
          <Campo etiqueta="Referencia de la transferencia" valor={ref} onCambio={setRef} maxLength={80} />
          <View style={{ flexDirection: 'row', gap: espacio[2] }}>
            <Boton texto="Confirmar pago" cargando={act.isPending} deshabilitado={ref.trim().length < 3} onPress={() => act.mutate({ id: pagando, estado: 'paid', referencia: ref.trim() }, { onSuccess: () => setPagando(null) })} />
            <Boton texto="Cancelar" variante="fantasma" onPress={() => setPagando(null)} />
          </View>
        </View>
      ) : null}
      <TablaDatos etiqueta="Lotes de liquidación" columnas={columnas} filas={lotes} clave={(l) => l.id} vacio={{ icono: 'pago', titulo: 'Todavía no hay lotes', texto: 'Armá el primero con el período que quieras liquidar.' }} />
    </View>
  );
}

function PanelAjuste({ comercio, onCerrar }: { comercio: Comercio; onCerrar: () => void }) {
  const aj = useAjusteManual();
  const [monto, setMonto] = useState('');
  const [motivo, setMotivo] = useState('');
  const m = parsearMonto(monto);
  const valido = m !== null && m !== 0 && motivo.trim().length >= 3;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      <Panel titulo={`Ajuste para ${comercio.nombre}`} bajada="Positivo: suma a favor del comercio. Negativo: lo descuenta. Queda en el libro mayor y en Auditoría; no se puede borrar." ancho={560}>
        <Campo etiqueta="Monto (con signo)" valor={monto} onCambio={setMonto} teclado="numbers-and-punctuation" placeholder="Ej.: -2.500 o 1.000,50" error={monto && m === null ? 'Escribí un importe válido' : null} />
        <Campo etiqueta="Motivo (obligatorio)" valor={motivo} onCambio={setMotivo} maxLength={300} />
        {aj.isError ? <Aviso tono="error" texto={mensajeDeError(aj.error)} /> : null}
        <View style={{ flexDirection: 'row', gap: espacio[2] }}>
          <Boton texto="Registrar ajuste" cargando={aj.isPending} deshabilitado={!valido} onPress={() => m !== null && aj.mutate({ parte: 'merchant', parteId: comercio.id, monto: m, motivo: motivo.trim() }, { onSuccess: onCerrar })} />
          <Boton texto="Cancelar" variante="fantasma" onPress={onCerrar} />
        </View>
      </Panel>
    </View>
  );
}
