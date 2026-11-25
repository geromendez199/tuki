// Vista 360° de un reclamo: el reclamo, el pedido con sus tiempos exactos, el repartidor y su recorrido, y los antecedentes del cliente.
import { useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { Campo } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoCarga, EstadoVacio, Insignia } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Icon } from '@tuki/core/src/ui/Icon';
import { Texto } from '@tuki/core/src/ui/Texto';
import { useTema } from '@tuki/core/src/ui/tema';
import { espacio, radio, TOQUE_MIN } from '@tuki/core/src/ui/tokens';
import { useAccionCasoOps, useCaso360, useCompensarCaso, usePermisosAdmin } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { formatPesos } from '@tuki/core/src/domain/money';
import { tienePermiso } from '@tuki/core/src/domain/admin';
import { parsearMonto } from '@tuki/core/src/domain/finanzas';
import { ETIQUETA_ESTADO } from '@tuki/core/src/domain/estados';
import { accionesCaso, duracionLegible, ETIQUETA_CASO_ADMIN, ETIQUETA_SOLICITUD, minutosEntre } from '@tuki/core/src/domain/soporte';
import { Panel } from '../Panel';
import { MapaRuta } from './MapaRuta';
import { tonoCaso } from './tono';

const hora = (iso: string) => new Date(iso).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
const filaDato = (k: string, v: string) => (
  <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: espacio[3] }}>
    <Texto variante="nota" tono="secundario">{k}</Texto>
    <Texto variante="cuerpo" style={{ flexShrink: 1, textAlign: 'right' }}>{v}</Texto>
  </View>
);

export function Caso360({ id, onVolver }: { id: string; onVolver: () => void }) {
  const { c } = useTema();
  const { width } = useWindowDimensions();
  const ancho = width >= 1100;
  const q = useCaso360(id);
  const accion = useAccionCasoOps(id);
  const permisos = usePermisosAdmin().data;
  const [quien, setQuien] = useState('');
  const compensar = useCompensarCaso(id);
  const [montoComp, setMontoComp] = useState('');
  if (q.isLoading) return <EstadoCarga etiqueta="Cargando el reclamo" />;
  if (q.error) return <Aviso tono="error" texto={mensajeDeError(q.error)} />;
  const d = q.data;
  if (!d) return <EstadoVacio icono="reclamo" titulo="No encontramos este reclamo" texto="Volvé a la lista." />;
  const acciones = accionesCaso(d.caso.estado, permisos);
  const total = d.items.reduce((a, i) => a + i.subtotal_centavos, 0);
  const sinRuta = d.ruta.length === 0;
  const t0 = d.tiempos[0]?.en;

  return (
    <View style={{ gap: espacio[4] }}>
      <Pressable onPress={onVolver} accessibilityRole="button" accessibilityLabel="Volver a la lista de reclamos" style={{ flexDirection: 'row', alignItems: 'center', gap: espacio[2], minHeight: TOQUE_MIN, alignSelf: 'flex-start' }}>
        <Icon name="volver" size={20} color={c.marca} />
        <Texto variante="etiqueta" tono="marca">Todos los reclamos</Texto>
      </Pressable>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio[3], flexWrap: 'wrap' }}>
        <Texto variante="titulo">{d.caso.id}</Texto>
        <Insignia texto={ETIQUETA_CASO_ADMIN[d.caso.estado]} tono={tonoCaso(d.caso.estado)} />
        <Texto variante="nota" tono="secundario">Abierto el {hora(d.caso.creado)}{d.caso.operador ? ` · lo atiende ${d.caso.operador}` : ''}</Texto>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        <Panel titulo="Qué hacer" ancho={ancho ? 430 : 300}>
          {d.caso.estado === 'resuelto' ? <Texto variante="cuerpo">Resuelto. {d.caso.solucion === 'reintegro' && d.caso.devuelto_por ? `Devolvió el dinero: ${d.caso.devuelto_por}.` : ''}</Texto> : null}
          {acciones.length === 0 && d.caso.estado !== 'resuelto' ? <Aviso tono="info" texto="Tu rol puede ver este reclamo pero no resolverlo." /> : null}
          {acciones.includes('tomar') ? <Boton texto="Tomar este reclamo" cargando={accion.isPending} onPress={() => accion.mutate({ tipo: 'tomar' })} /> : null}
          {acciones.includes('aplicar') ? (
            <View style={{ gap: espacio[2] }}>
              <Texto variante="cuerpo">{d.caso.solicitud === 'reintegro' ? `El cliente pide el reintegro de ${formatPesos(total)}. El local se lo devuelve en efectivo.` : 'El cliente pide la reposición de lo que faltó. Se confirma con el local.'}</Texto>
              <Boton texto={d.caso.solicitud === 'reintegro' ? `Aprobar reintegro de ${formatPesos(total)}` : 'Confirmar reposición con el local'} cargando={accion.isPending} onPress={() => accion.mutate({ tipo: 'aplicar' })} />
            </View>
          ) : null}
          {acciones.includes('confirmar') ? <Boton texto="Marcar reposición entregada" cargando={accion.isPending} onPress={() => accion.mutate({ tipo: 'confirmar_reposicion' })} /> : null}
          {acciones.includes('reintegro') ? (
            <View style={{ gap: espacio[2] }}>
              <Campo etiqueta="Quién devolvió el dinero" valor={quien} onCambio={setQuien} maxLength={80} placeholder="Ej.: el local, Mariela" />
              <Boton texto={`Registrar reintegro de ${formatPesos(d.caso.monto_centavos ?? total)}`} cargando={accion.isPending} deshabilitado={quien.trim().length < 2} onPress={() => accion.mutate({ tipo: 'registrar_reintegro', devueltoPor: quien.trim() })} />
            </View>
          ) : null}
          {accion.isError ? <Aviso tono="error" texto={mensajeDeError(accion.error)} /> : null}
          {tienePermiso(permisos, 'support.compensate') ? (
            <View style={{ gap: espacio[2], borderTopWidth: 1, borderColor: c.linea, paddingTop: espacio[3] }}>
              <Texto variante="etiqueta">Regalar un cupón de compensación</Texto>
              <Campo etiqueta="Monto ($, hasta 50.000)" valor={montoComp} onCambio={setMontoComp} teclado="decimal-pad" />
              {compensar.isError ? <Aviso tono="error" texto={mensajeDeError(compensar.error)} /> : null}
              {compensar.isSuccess ? <Aviso tono="ok" texto={`Listo. Código ${compensar.data}: el cliente lo ve en el historial de su reclamo. Vale 30 días y es de un solo uso.`} /> : null}
              <Boton texto="Dar cupón" variante="secundario" cargando={compensar.isPending} deshabilitado={!(parsearMonto(montoComp) && parsearMonto(montoComp)! > 0)} onPress={() => { const m = parsearMonto(montoComp); if (m) compensar.mutate({ monto: m, dias: 30 }); }} />
            </View>
          ) : null}
          <Texto variante="nota" tono="terciario">Soluciones disponibles: reposición, reintegro en efectivo por el local y cupón de compensación. El reintegro a billetera o tarjeta necesita una pasarela de pago, que todavía no existe.</Texto>
        </Panel>
        <Panel titulo="Reclamo" bajada={`Pide: ${ETIQUETA_SOLICITUD[d.caso.solicitud]}`} ancho={ancho ? 430 : 300}>
          {d.items.map((i) => filaDato(`${i.cantidad} × ${i.nombre}`, formatPesos(i.subtotal_centavos)))}
          {d.caso.explicacion ? <Texto variante="cuerpo">“{d.caso.explicacion}”</Texto> : <Texto variante="nota" tono="terciario">Sin explicación escrita.</Texto>}
          {d.eventos.map((e, i) => (
            <View key={i} style={{ gap: 2, borderTopWidth: 1, borderColor: c.linea, paddingTop: espacio[2] }}>
              <Texto variante="cuerpo">{e.texto}</Texto>
              <Texto variante="micro" tono="secundario">{e.autor} · {hora(e.en)}</Texto>
            </View>
          ))}
        </Panel>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        <Panel titulo={`Pedido ${d.pedido.id}`} bajada={`${d.pedido.local} · ${d.pedido.entrega === 'retiro' ? 'Retiro' : `Envío a ${d.pedido.direccion ?? d.pedido.barrio}`}`} ancho={ancho ? 430 : 300}>
          {d.lineas.map((l) => filaDato(`${l.cantidad} × ${l.nombre}`, formatPesos(l.subtotal_centavos)))}
          {filaDato('Envío', formatPesos(d.pedido.envio_centavos))}
          {d.pedido.propina_centavos > 0 ? filaDato('Propina', formatPesos(d.pedido.propina_centavos)) : null}
          {filaDato('Total', formatPesos(d.pedido.total_centavos))}
          {filaDato('Pago', d.pedido.pago_estado === 'cobrado' ? 'Cobrado en efectivo' : 'Pendiente')}
        </Panel>
        <Panel titulo="Línea de tiempo exacta" bajada="Cuándo cambió de estado y cuánto tardó cada paso." ancho={ancho ? 430 : 300}>
          {d.tiempos.length === 0 ? <Texto variante="nota" tono="secundario">Este pedido es anterior al registro de tiempos.</Texto> : null}
          {d.tiempos.map((t, i) => (
            <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: espacio[3] }}>
              <Texto variante="cuerpo">{ETIQUETA_ESTADO[t.estado as keyof typeof ETIQUETA_ESTADO] ?? t.estado}</Texto>
              <Texto variante="nota" tono="secundario" tabular>{hora(t.en)}{i > 0 ? ` · +${duracionLegible(minutosEntre(d.tiempos[i - 1].en, t.en))}` : ''}</Texto>
            </View>
          ))}
          {t0 && d.tiempos.length > 1 ? <Texto variante="nota" tono="terciario">Total hasta el último estado: {duracionLegible(minutosEntre(t0, d.tiempos[d.tiempos.length - 1].en))}</Texto> : null}
        </Panel>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        <Panel titulo="Repartidor y recorrido" bajada={d.repartidor ? `${d.repartidor.nombre} · ${d.repartidor.vehiculo} · ${d.repartidor.telefono}` : d.pedido.entrega === 'retiro' ? 'Pedido para retirar: no hubo repartidor.' : 'No hubo repartidor asignado.'} ancho={ancho ? 1010 : 300}>
          {d.repartidor ? (
            sinRuta ? (
              <Aviso tono="info" texto="No hay recorrido registrado: el repartidor no compartió su ubicación durante este pedido." />
            ) : (
              <View style={{ height: 300, borderRadius: radio.md, overflow: 'hidden', borderWidth: 1, borderColor: c.linea }}>
                <MapaRuta ruta={d.ruta} comercio={d.pedido.local_lat != null && d.pedido.local_lng != null ? { lat: d.pedido.local_lat, lng: d.pedido.local_lng } : null} />
              </View>
            )
          ) : null}
          {d.repartidor && !sinRuta ? <Texto variante="nota" tono="secundario">{d.ruta.length} puntos entre {hora(d.ruta[0].en)} y {hora(d.ruta[d.ruta.length - 1].en)} · Azul: comercio · Amarillo: primer punto · Verde: último punto.</Texto> : null}
          {d.repartidor ? <Texto variante="nota" tono="terciario">Todavía no se guarda la ruta esperada ni una foto de la entrega, así que no se pueden comparar.</Texto> : null}
        </Panel>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        <Panel titulo="Cliente" bajada={d.cliente.anonima ? 'Cuenta sin email' : 'Cuenta con email'} ancho={ancho ? 430 : 300}>
          {filaDato('Pedidos hechos', String(d.cliente.pedidos))}
          {filaDato('Reclamos en 30 días', String(d.cliente.reclamos_30d))}
          {d.cliente.reclamos_30d >= 2 ? <Aviso tono="alerta" texto="Tiene 2 o más reclamos en 30 días. Revisá el historial antes de resolver." /> : null}
          {d.cliente.otros.map((o) => filaDato(`${o.id} · pedido ${o.pedido}`, `${ETIQUETA_CASO_ADMIN[o.estado]} · ${new Date(o.creado).toLocaleDateString('es-AR')}`))}
          {d.cliente.otros.length === 0 ? <Texto variante="nota" tono="terciario">Sin otros reclamos.</Texto> : null}
          <Texto variante="nota" tono="terciario">Las alertas por varias cuentas en un mismo dispositivo todavía no están: no se registran dispositivos.</Texto>
        </Panel>
      </View>
    </View>
  );
}
