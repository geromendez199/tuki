// Finanzas: resumen, efectivo de repartidores, saldos y liquidaciones de comercios, y libro mayor.
// Todo sale del libro mayor de partida doble del servidor; esta pantalla no calcula dinero.
import { useState } from 'react';
import { View } from 'react-native';
import { Segmentado } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoCarga } from '@tuki/core/src/ui/Estados';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useFinanzasResumen, usePermisosAdmin } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { tienePermiso } from '@tuki/core/src/domain/admin';
import { pesosAR, periodoDe, type Rango } from '@tuki/core/src/domain/finanzas';
import { Metrica } from '../Metrica';
import { Panel } from '../Panel';
import { Comercios } from './Comercios';
import { Efectivo } from './Efectivo';
import { Libro } from './Libro';

type Vista = 'resumen' | 'efectivo' | 'comercios' | 'libro';

export function Finanzas() {
  const [vista, setVista] = useState<Vista>('resumen');
  const [rango, setRango] = useState<Rango>('hoy');
  const { desde, hasta } = periodoDe(rango);
  const q = useFinanzasResumen(desde, hasta, true);
  const permisos = usePermisosAdmin().data;
  const r = q.data;

  return (
    <View style={{ gap: espacio[4] }}>
      <Segmentado
        etiqueta="Sección de finanzas"
        valor={vista}
        onCambio={setVista}
        opciones={[
          { valor: 'resumen', texto: 'Resumen' },
          { valor: 'efectivo', texto: 'Efectivo' },
          { valor: 'comercios', texto: 'Comercios' },
          { valor: 'libro', texto: 'Libro mayor' },
        ]}
      />
      {vista === 'resumen' ? (
        <Segmentado
          etiqueta="Período"
          valor={rango}
          onCambio={setRango}
          opciones={[{ valor: 'hoy', texto: 'Hoy' }, { valor: '7d', texto: '7 días' }, { valor: '30d', texto: '30 días' }]}
        />
      ) : null}

      {q.isLoading ? <EstadoCarga etiqueta="Cargando finanzas" /> : null}
      {q.error ? <Aviso tono="error" texto={mensajeDeError(q.error)} /> : null}

      {r && r.sin_asiento > 0 ? (
        <Aviso tono="alerta" titulo="Pedidos sin asiento contable" texto={`${r.sin_asiento} pedido(s) entregados no se pudieron contabilizar. Revisá la Auditoría (acción ledger_post_failed).`} />
      ) : null}

      {r && vista === 'resumen' ? (
        <View style={{ gap: espacio[4] }}>
          <Texto variante="nota" tono="secundario">Del {desde} al {hasta} · pedidos entregados o retirados en ese período</Texto>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio[3] }}>
            <Metrica titulo="Pedidos cobrados" valor={String(r.pedidos)} detalle={r.cancelados ? `${r.cancelados} cancelados` : undefined} />
            <Metrica titulo="Efectivo cobrado" valor={pesosAR(r.cobrado)} />
            <Metrica titulo="Comida" valor={pesosAR(r.comida)} detalle="Ventas de los comercios" />
            <Metrica titulo="Envíos y propinas" valor={pesosAR(r.envios + r.propinas)} detalle={`${pesosAR(r.envios)} envíos · ${pesosAR(r.propinas)} propinas`} />
            <Metrica titulo="Ingreso de Tuki" valor={pesosAR(r.comision + r.servicio)} detalle={`${pesosAR(r.comision)} comisión · ${pesosAR(r.servicio)} servicio`} />
            <Metrica titulo="Efectivo en repartidores" valor={pesosAR(r.efectivo_en_repartidores)} detalle="Todavía sin depositar" alerta={r.repartidores.some((x) => x.bloqueado)} />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            <Panel titulo="Cómo se calcula" ancho={560}>
              <Texto variante="cuerpo">Envío: el repartidor cobra el total, se queda con el envío y la propina, y deposita el resto. Tuki le paga al comercio la comida menos la comisión.</Texto>
              <Texto variante="cuerpo">Retiro: el comercio cobra en el mostrador y le debe a Tuki la comisión.</Texto>
              <Texto variante="nota" tono="secundario">La comisión de cada comercio se aplica cuando tiene sus datos fiscales cargados; sin eso es 0 %. Todo se cobra en efectivo: no hay pasarela de pago, así que no hay contracargos ni reembolsos automáticos.</Texto>
            </Panel>
          </View>
        </View>
      ) : null}

      {r && vista === 'efectivo' ? <Efectivo repartidores={r.repartidores} puedeDepositar={tienePermiso(permisos, 'riders.cash.manage')} /> : null}
      {r && vista === 'comercios' ? <Comercios comercios={r.comercios} liquidaciones={r.liquidaciones} puedeAjustar={tienePermiso(permisos, 'finance.adjust')} puedeLiquidar={tienePermiso(permisos, 'finance.settle')} /> : null}
      {vista === 'libro' ? <Libro /> : null}
    </View>
  );
}
