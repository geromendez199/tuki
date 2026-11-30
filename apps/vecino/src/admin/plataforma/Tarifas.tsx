// Tarifas: tarifa de servicio y recargo por lluvia (manual). Lo calcula el servidor en cada pedido.
import { useState } from 'react';
import { View } from 'react-native';
import { Grilla } from '../Grilla';
import { Campo, Segmentado } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoCarga } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useFlagSet, useGuardarLluvia, useGuardarServicio, usePermisosAdmin, useTarifas } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { tienePermiso } from '@tuki/core/src/domain/admin';
import { formatRelativo } from '@tuki/core/src/domain/clock';
import { parsearMonto, pesosAR } from '@tuki/core/src/domain/finanzas';
import { tarifaServicio, type Tarifas as TarifasT } from '@tuki/core/src/domain/plataforma';
import { Bloque, Panel } from '../Panel';

export function Tarifas() {
  const q = useTarifas(true);
  if (q.isLoading) return <EstadoCarga etiqueta="Cargando tarifas" />;
  if (q.error) return <Aviso tono="error" texto={mensajeDeError(q.error)} />;
  const t = q.data!;
  return (
    <View style={{ gap: espacio[4] }}>
      <Servicio t={t} />
      <Lluvia t={t} />
      <Bloque>
        <Panel titulo="Todavía no disponible" ancho={700}>
          <Texto variante="cuerpo">• Tarifas de envío por kilómetro: las direcciones de los clientes se guardan como texto y no se pueden medir. Hoy cada comercio tiene su envío fijo.</Texto>
          <Texto variante="cuerpo">• Planes de suscripción (Plus y One): necesitan cobro recurrente con una pasarela de pago.</Texto>
        </Panel>
      </Bloque>
    </View>
  );
}

function Servicio({ t }: { t: TarifasT }) {
  const guardar = useGuardarServicio();
  const puede = tienePermiso(usePermisosAdmin().data, 'pricing.manage');
  const [pct, setPct] = useState(t.servicio ? String(t.servicio.pct).replace('.', ',') : '0');
  const [min, setMin] = useState(t.servicio ? String(t.servicio.minimo).replace('.', ',') : '0');
  const [max, setMax] = useState(t.servicio?.maximo != null ? String(t.servicio.maximo).replace('.', ',') : '');
  const p = parsearMonto(pct), mi = parsearMonto(min), ma = max.trim() === '' ? null : parsearMonto(max);
  const errPct = p === null || p < 0 || p > 30 ? 'Entre 0 y 30' : null;
  const errMin = mi === null || mi < 0 ? 'Cero o más' : null;
  const errMax = max.trim() !== '' && (ma === null || (mi !== null && ma < mi)) ? 'Un monto igual o mayor al mínimo' : null;
  const valido = !errPct && !errMin && !errMax;
  const ejemplo = valido ? tarifaServicio(1000000, { pct: p!, minimo: mi!, maximo: ma }) / 100 : null;
  return (
    <Bloque>
      <Panel titulo="Tarifa de servicio" bajada="Se suma al total de cada pedido: un porcentaje de la comida, con mínimo y máximo. Es ingreso de Tuki." ancho={700}>
        <Texto variante="nota" tono="secundario">{t.servicio ? `Hoy: ${t.servicio.pct} % (mínimo ${pesosAR(t.servicio.minimo)}${t.servicio.maximo != null ? `, máximo ${pesosAR(t.servicio.maximo)}` : ', sin máximo'}).` : 'Hoy no se cobra tarifa de servicio.'}</Texto>
        <Grilla>
          <Campo etiqueta="Porcentaje de la comida (%)" valor={pct} onCambio={setPct} teclado="decimal-pad" error={errPct} />
          <Campo etiqueta="Mínimo ($)" valor={min} onCambio={setMin} teclado="decimal-pad" error={errMin} />
          <Campo etiqueta="Máximo ($, vacío = sin máximo)" valor={max} onCambio={setMax} teclado="decimal-pad" error={errMax} />
        </Grilla>
        {ejemplo !== null ? <Texto variante="nota" tono="secundario">Ejemplo: en un pedido de $10.000 de comida, el cliente paga {pesosAR(ejemplo)} de servicio.</Texto> : null}
        {guardar.isError ? <Aviso tono="error" texto={mensajeDeError(guardar.error)} /> : null}
        {guardar.isSuccess ? <Aviso tono="ok" texto="Guardado. Rige en los pedidos nuevos." /> : null}
        {puede ? <Boton texto="Guardar tarifa de servicio" cargando={guardar.isPending} deshabilitado={!valido} onPress={() => valido && guardar.mutate({ pct: p!, minimo: mi!, maximo: ma })} /> : <Aviso tono="info" texto="Tu rol puede ver las tarifas pero no cambiarlas." />}
      </Panel>
    </Bloque>
  );
}

function Lluvia({ t }: { t: TarifasT }) {
  const guardar = useGuardarLluvia();
  const flag = useFlagSet();
  const permisos = usePermisosAdmin().data;
  const puedeTarifa = tienePermiso(permisos, 'pricing.manage');
  const puedeFlag = tienePermiso(permisos, 'flags.manage');
  const [mult, setMult] = useState(t.lluvia_multiplicador ? String(t.lluvia_multiplicador).replace('.', ',') : '1,3');
  const m = parsearMonto(mult);
  const err = m === null || m < 1 || m > 3 ? 'Entre 1 y 3 veces el envío' : null;
  return (
    <Bloque>
      <Panel titulo="Recargo por lluvia" bajada="Multiplica el envío mientras está activo. El repartidor cobra el envío completo con el recargo." ancho={700}>
        <Segmentado etiquetaVisible etiqueta="Modo lluvia" valor={t.lluvia_activa ? 'si' : 'no'} onCambio={(v) => flag.mutate({ clave: 'weather.rain_mode', activo: v === 'si' })} opciones={[{ valor: 'no', texto: 'Apagado' }, { valor: 'si', texto: 'Activo' }]} />
        <Segmentado etiquetaVisible etiqueta="Lluvia automática" valor={t.lluvia_auto ? 'si' : 'no'} onCambio={(v) => flag.mutate({ clave: 'weather.auto', activo: v === 'si' })} opciones={[{ valor: 'no', texto: 'A mano' }, { valor: 'si', texto: 'Automática' }]} />
        <Texto variante="nota" tono="secundario">
          {t.clima_ultimo ? `Última lectura (MET Norway): ${String(t.clima_ultimo.mm).replace('.', ',')} mm en la próxima hora${t.clima_ultimo.temp !== null ? `, ${String(t.clima_ultimo.temp).replace('.', ',')} °C` : ''}, ${formatRelativo(new Date(t.clima_ultimo.observado))}.` : 'Todavía no hay lecturas del clima.'}
        </Texto>
        {!puedeFlag ? <Texto variante="nota" tono="terciario">Prender o apagar el modo lluvia lo hace quien administra interruptores.</Texto> : null}
        {flag.isError ? <Aviso tono="error" texto={mensajeDeError(flag.error)} /> : null}
        <Campo etiqueta="Multiplicador del envío" valor={mult} onCambio={setMult} teclado="decimal-pad" error={err} placeholder="Ej.: 1,3" />
        <Texto variante="nota" tono="secundario">{m !== null && !err ? `Un envío de $2.000 pasa a ${pesosAR(2000 * m)}.` : ' '}</Texto>
        {guardar.isError ? <Aviso tono="error" texto={mensajeDeError(guardar.error)} /> : null}
        {guardar.isSuccess ? <Aviso tono="ok" texto="Guardado." /> : null}
        {puedeTarifa ? <Boton texto="Guardar multiplicador" cargando={guardar.isPending} deshabilitado={!!err || m === null} onPress={() => m !== null && guardar.mutate(m)} /> : null}
      </Panel>
    </Bloque>
  );
}
