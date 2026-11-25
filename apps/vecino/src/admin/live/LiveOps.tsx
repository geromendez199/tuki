// Operación en vivo: mapa, excepciones ("Fuegos"), pedidos en curso, flota e intervención (reasignar repartidor).
// Los datos vienen de una sola instantánea del servidor, que se refresca cada 15 segundos.
import { useMemo, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { Chip, Campo, GrupoChips } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoCarga } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { useTema } from '@tuki/core/src/ui/tema';
import { espacio, radio } from '@tuki/core/src/ui/tokens';
import { useLiveSnapshot, usePermisosAdmin, useCancelarPedido, useReasignarRepartidor, useForzarEntrega } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { tienePermiso } from '@tuki/core/src/domain/admin';
import { formatPesos } from '@tuki/core/src/domain/money';
import { candidatosReasignacion, cancelacionValida, contarPorEstado, ETIQUETA_FUEGO, MOTIVOS_CANCELACION, RESPONSABLES, type LiveFlota, type LiveFuego, type LivePedido, type Responsable } from '@tuki/core/src/domain/live';
import { Metrica } from '../Metrica';
import { Panel } from '../Panel';
import { InsigniaEstado } from '../ui/InsigniaEstado';
import { TablaDatos, type Columna } from '../ui/TablaDatos';
import { MapaVivo } from './MapaVivo';
import type { PuntoCliente, PuntoComercio } from './tipos';

const minutosDesde = (iso: string) => Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
const ESTADOS_SIN_REPARTIDOR = ['preparacion', 'listo_reparto'];
const sinRepartidor = (p: LivePedido) => p.entrega === 'envio' && !p.repartidor_id && ESTADOS_SIN_REPARTIDOR.includes(p.estado);

export function LiveOps() {
  const { c } = useTema();
  const { width } = useWindowDimensions();
  const ancho = width >= 1024;
  const q = useLiveSnapshot(true);
  const permisos = usePermisosAdmin().data;
  const puedeIntervenir = tienePermiso(permisos, 'live.intervene');
  const [reasignando, setReasignando] = useState<string | null>(null);
  const [cancelando, setCancelando] = useState<string | null>(null);
  const [forzando, setForzando] = useState<string | null>(null);
  const reasignar = (id: string) => { setCancelando(null); setForzando(null); setReasignando(id); };
  const cancelar = (id: string) => { setReasignando(null); setForzando(null); setCancelando(id); };
  const forzar = (id: string) => { setReasignando(null); setCancelando(null); setForzando(id); };
  const puedeCancelar = tienePermiso(permisos, 'orders.cancel');
  const [foco, setFoco] = useState<{ lat: number; lng: number; clave: string } | null>(null);
  const snap = q.data;

  const { comercios, clientes } = useMemo(() => {
    const por = new Map<string, PuntoComercio>();
    const cli: PuntoCliente[] = [];
    for (const p of snap?.pedidos ?? []) {
      if (p.lat != null && p.lng != null) {
        const x = por.get(p.local_id) ?? { id: p.local_id, nombre: p.local_nombre, lat: p.lat, lng: p.lng, pedidos: 0, conProblema: false };
        x.pedidos += 1;
        x.conProblema = x.conProblema || sinRepartidor(p);
        por.set(p.local_id, x);
      }
      if (p.cliente_lat != null && p.cliente_lng != null) cli.push({ id: p.id, nombre: p.local_nombre, lat: p.cliente_lat, lng: p.cliente_lng });
    }
    return { comercios: [...por.values()], clientes: cli };
  }, [snap]);

  if (q.isLoading) return <EstadoCarga etiqueta="Cargando la operación en vivo" />;
  if (q.error || !snap) return <Aviso tono="error" texto={mensajeDeError(q.error)} />;

  const pedidoPorId = new Map(snap.pedidos.map((p) => [p.id, p]));
  const nombreRepartidor = (id: string | null) => (id ? snap.flota.find((f) => f.id === id)?.nombre ?? 'Asignado' : null);
  const conteo = contarPorEstado(snap.pedidos);
  const sinAceptar = conteo.confirmado ?? 0;
  const sinRep = snap.pedidos.filter(sinRepartidor).length;
  const libres = snap.repartidores.filter((r) => r.presencia === 'online_free').length;
  const ocupados = snap.repartidores.filter((r) => r.presencia === 'online_busy').length;
  const disponiblesSinUbicacion = snap.flota.filter((f) => f.disponible).length - libres;

  const irAlMapa = (p: LivePedido | undefined) => {
    if (p?.lat != null && p.lng != null) setFoco({ lat: p.lat, lng: p.lng, clave: p.id + Date.now() });
  };
  const descripcion = (f: LiveFuego) => {
    if (f.entidad === 'order') {
      const p = pedidoPorId.get(f.id);
      return p ? `${p.local_nombre} · ${p.entrega === 'retiro' ? 'retiro' : `envío a ${p.barrio}`}` : `Pedido ${f.id}`;
    }
    const r = snap.repartidores.find((x) => x.id === f.id);
    return r ? `${r.nombre} (${r.vehiculo})` : 'Repartidor';
  };

  const columnas: Columna<LivePedido>[] = [
    { id: 'local', titulo: 'Comercio', peso: 2, valor: (p) => p.local_nombre, celda: (p) => <Texto variante="enfasis" numberOfLines={1}>{p.local_nombre}</Texto> },
    { id: 'estado', titulo: 'Estado', peso: 1.9, valor: (p) => p.estado, celda: (p) => <InsigniaEstado tipo="pedido" valor={p.estado} /> },
    { id: 'entrega', titulo: 'Entrega', peso: 1.4, celda: (p) => <Texto variante="cuerpo" numberOfLines={1}>{p.entrega === 'retiro' ? 'Retiro' : `Envío a ${p.barrio}`}</Texto> },
    {
      id: 'rep', titulo: 'Repartidor', peso: 1.7,
      celda: (p) => p.entrega === 'retiro' ? <Texto variante="nota" tono="terciario">No aplica</Texto>
        : p.repartidor_id ? <Texto variante="cuerpo" numberOfLines={1}>{nombreRepartidor(p.repartidor_id)}</Texto>
        : <Texto variante="etiqueta" tono="alerta">Sin repartidor</Texto>,
    },
    { id: 'min', titulo: 'En este estado', peso: 1.1, alinear: 'der', valor: (p) => minutosDesde(p.desde), celda: (p) => <Texto variante="nota" tono="secundario" tabular>{minutosDesde(p.desde)} min</Texto> },
    { id: 'total', titulo: 'Total', peso: 1.3, alinear: 'der', valor: (p) => p.total_centavos, celda: (p) => <Texto variante="enfasis" tabular>{formatPesos(p.total_centavos)}</Texto> },
    {
      id: 'acc', titulo: 'Acción', peso: 1.6, alinear: 'der',
      celda: (p) => (
        <View style={{ flexDirection: 'row', gap: espacio[2], flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {puedeIntervenir && p.entrega === 'envio' && p.estado !== 'confirmado' ? <Boton texto="Reasignar" variante="secundario" onPress={() => reasignar(p.id)} /> : null}
          {puedeIntervenir && p.entrega === 'envio' && p.estado === 'en_camino' && p.repartidor_id ? <Boton texto="Entregar sin código" variante="secundario" onPress={() => forzar(p.id)} /> : null}
          {puedeCancelar ? <Boton texto="Cancelar" variante="fantasma" onPress={() => cancelar(p.id)} /> : null}
        </View>
      ),
    },
  ];

  return (
    <View style={{ gap: espacio[4] }}>
      <Texto variante="nota" tono="secundario">
        Actualizado a las {new Date(snap.generado).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })} · se refresca solo cada 15 segundos
      </Texto>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio[3] }}>
        <Metrica titulo="Pedidos en curso" valor={String(snap.pedidos.length)} />
        <Metrica titulo="Sin aceptar" valor={String(sinAceptar)} alerta={sinAceptar > 0} detalle="El comercio todavía no los tomó" />
        <Metrica titulo="Envíos sin repartidor" valor={String(sinRep)} alerta={sinRep > 0} />
        <Metrica titulo="Repartidores con ubicación" valor={`${libres + ocupados}`} detalle={`${libres} libres · ${ocupados} con entrega`} />
        <Metrica titulo="Alertas" valor={String(snap.fuegos.length)} alerta={snap.fuegos.length > 0} />
      </View>

      <View style={{ flexDirection: ancho ? 'row' : 'column', gap: espacio[3], alignItems: 'stretch' }}>
        <View style={{ flex: ancho ? 2 : undefined, gap: espacio[2] }}>
          <View style={{ height: ancho ? 440 : 320, borderRadius: radio.lg, overflow: 'hidden', borderWidth: 1, borderColor: c.linea, backgroundColor: c.superficieHundida }}>
            <MapaVivo comercios={comercios} repartidores={snap.repartidores} clientes={clientes} foco={foco} />
          </View>
          <Texto variante="nota" tono="secundario">
            Azul: comercio con pedidos en curso (rojo si tiene un envío sin repartidor) · Amarillo: repartidor libre · Verde: con una entrega · Rojo con borde azul: detenido hace más de 7 min · Gris: destino.
          </Texto>
          {snap.repartidores.length === 0 && snap.flota.length > 0 ? (
            <Aviso tono="info" texto={`Ningún repartidor está compartiendo su ubicación${disponiblesSinUbicacion > 0 ? ` (${disponiblesSinUbicacion} disponibles sin ubicación)` : ''}. Cada repartidor la activa desde su pantalla de Entregas.`} />
          ) : null}
          {snap.pedidos.length > 0 && clientes.length === 0 ? (
            <Aviso tono="info" texto="Los destinos de los envíos se ubican solos a partir de la dirección, de a uno por minuto. Los que todavía no aparecen están en cola o la calle no se encontró en el mapa." />
          ) : null}
        </View>

        <Panel titulo="Alertas" bajada={snap.fuegos.length ? 'Lo que necesita atención ahora.' : undefined} ancho={ancho ? 300 : 280}>
          {snap.fuegos.length === 0 ? <Texto variante="cuerpo">Sin alertas. Todo dentro de los tiempos esperados.</Texto> : null}
          {snap.fuegos.map((f) => {
            const p = f.entidad === 'order' ? pedidoPorId.get(f.id) : undefined;
            return (
              <View key={`${f.tipo}-${f.id}`} style={{ gap: espacio[1], paddingVertical: espacio[2], borderTopWidth: 1, borderColor: c.linea }}>
                <Texto variante="etiqueta" tono={f.gravedad === 'high' ? 'error' : 'alerta'}>{ETIQUETA_FUEGO[f.tipo]} · {f.minutos} min</Texto>
                <Texto variante="cuerpo" numberOfLines={2}>{descripcion(f)}</Texto>
                <View style={{ flexDirection: 'row', gap: espacio[2], flexWrap: 'wrap' }}>
                  {p?.lat != null ? <Boton texto="Ver en el mapa" variante="fantasma" onPress={() => irAlMapa(p)} /> : null}
                  {puedeIntervenir && p && p.entrega === 'envio' && f.tipo === 'order_no_rider_10m' ? <Boton texto="Asignar repartidor" variante="secundario" onPress={() => reasignar(p.id)} /> : null}
                  {puedeCancelar && p ? <Boton texto="Cancelar pedido" variante="fantasma" onPress={() => cancelar(p.id)} /> : null}
                </View>
              </View>
            );
          })}
        </Panel>
      </View>

      {cancelando && pedidoPorId.get(cancelando) ? <PanelCancelar pedido={pedidoPorId.get(cancelando)!} onCerrar={() => setCancelando(null)} /> : null}
      {forzando && pedidoPorId.get(forzando) ? <PanelForzar pedido={pedidoPorId.get(forzando)!} onCerrar={() => setForzando(null)} /> : null}
      {reasignando && pedidoPorId.get(reasignando) ? <PanelReasignar pedido={pedidoPorId.get(reasignando)!} onCerrar={() => setReasignando(null)} flota={snap.flota} /> : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      <Panel titulo="Pedidos en curso" bajada="Del más antiguo al más nuevo dentro de cada estado." ancho={600}>
        <TablaDatos
          etiqueta="Pedidos en curso"
          columnas={columnas}
          filas={snap.pedidos}
          clave={(p) => p.id}
          vacio={{ icono: 'cocina', titulo: 'No hay pedidos en curso', texto: 'Cuando entren pedidos, aparecen acá y en el mapa.' }}
        />
      </Panel>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      <Panel titulo="Flota" bajada="Repartidores aprobados." ancho={600}>
        {snap.flota.length === 0 ? <Texto variante="nota" tono="secundario">Todavía no hay repartidores aprobados.</Texto> : null}
        {snap.flota.map((f) => {
          const pos = snap.repartidores.find((r) => r.id === f.id);
          return (
            <View key={f.id} style={{ flexDirection: 'row', alignItems: 'center', gap: espacio[3], minHeight: 44, borderTopWidth: 1, borderColor: c.linea }}>
              <Texto variante="enfasis" style={{ flex: 1 }} numberOfLines={1}>{f.nombre} · {f.vehiculo}</Texto>
              <View style={{ minWidth: 110, alignItems: 'flex-start' }}><InsigniaEstado tipo="presencia" valor={pos ? pos.presencia : f.disponible ? (f.activas > 0 ? 'online_busy' : 'online_free') : 'offline'} /></View>
              <Texto variante="nota" tono="secundario">{f.activas} en curso{pos ? '' : ' · sin ubicación'}</Texto>
            </View>
          );
        })}
      </Panel>
      </View>
    </View>
  );
}

function PanelReasignar({ pedido, flota, onCerrar }: { pedido: LivePedido; flota: LiveFlota[]; onCerrar: () => void }) {
  const reasignar = useReasignarRepartidor();
  const [elegido, setElegido] = useState<string | null>(null);
  const [motivo, setMotivo] = useState('');
  const candidatos = candidatosReasignacion(flota, pedido.repartidor_id);
  const valido = !!elegido && motivo.trim().length >= 3;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
    <Panel titulo={`Reasignar el pedido de ${pedido.local_nombre}`} bajada={`Envío a ${pedido.barrio}. Queda registrado en el pedido y en Auditoría.`} ancho={600}>
      {candidatos.length === 0 ? <Aviso tono="alerta" texto="No hay repartidores con lugar (máximo 3 entregas en curso)." /> : (
        <GrupoChips etiqueta="Repartidor">
          {candidatos.map((f) => (
            <Chip key={f.id} texto={`${f.nombre} · ${f.disponible ? 'disponible' : 'no disponible'} · ${f.activas} en curso`} seleccionado={elegido === f.id} onPress={() => setElegido(f.id)} />
          ))}
        </GrupoChips>
      )}
      <Campo etiqueta="Motivo (obligatorio)" valor={motivo} onCambio={setMotivo} maxLength={200} placeholder="Ej.: el repartidor no responde" />
      {reasignar.isError ? <Aviso tono="error" texto={mensajeDeError(reasignar.error)} /> : null}
      {reasignar.isSuccess ? <Aviso tono="ok" texto="Listo: el pedido tiene nuevo repartidor." /> : null}
      <View style={{ flexDirection: 'row', gap: espacio[2] }}>
        <Boton texto="Reasignar" cargando={reasignar.isPending} deshabilitado={!valido} onPress={() => elegido && reasignar.mutate({ pedido: pedido.id, repartidor: elegido, motivo: motivo.trim() }, { onSuccess: onCerrar })} />
        <Boton texto="Cancelar" variante="fantasma" onPress={onCerrar} />
      </View>
    </Panel>
    </View>
  );
}

function PanelForzar({ pedido, onCerrar }: { pedido: LivePedido; onCerrar: () => void }) {
  const forzar = useForzarEntrega();
  const [motivo, setMotivo] = useState('');
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      <Panel titulo={`Confirmar la entrega del pedido de ${pedido.local_nombre}`} bajada={`Envío a ${pedido.barrio}. Se marca como entregado sin el código del cliente. Queda el motivo en el pedido y en Auditoría.`} ancho={600}>
        <Campo etiqueta="Motivo (obligatorio)" valor={motivo} onCambio={setMotivo} maxLength={200} placeholder="Ej.: el cliente confirmó por teléfono que lo recibió" />
        {forzar.isError ? <Aviso tono="error" texto={mensajeDeError(forzar.error)} /> : null}
        <View style={{ flexDirection: 'row', gap: espacio[2] }}>
          <Boton texto="Confirmar entrega" cargando={forzar.isPending} deshabilitado={motivo.trim().length < 3} onPress={() => forzar.mutate({ pedido: pedido.id, motivo: motivo.trim() }, { onSuccess: onCerrar })} />
          <Boton texto="Volver" variante="fantasma" onPress={onCerrar} />
        </View>
      </Panel>
    </View>
  );
}

function PanelCancelar({ pedido, onCerrar }: { pedido: LivePedido; onCerrar: () => void }) {
  const cancelar = useCancelarPedido();
  const [motivo, setMotivo] = useState<string | null>(null);
  const [responsable, setResponsable] = useState<Responsable | null>(null);
  const [nota, setNota] = useState('');
  const elegirMotivo = (codigo: string) => {
    setMotivo(codigo);
    setResponsable(MOTIVOS_CANCELACION.find((m) => m.codigo === codigo)?.responsable ?? null);
  };
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      <Panel titulo={`Cancelar el pedido de ${pedido.local_nombre}`} bajada={`${pedido.entrega === 'retiro' ? 'Retiro' : `Envío a ${pedido.barrio}`} · ${formatPesos(pedido.total_centavos)}. Se avisa al cliente en su pedido y no se cobra nada: el pago es en efectivo al entregar.`} ancho={600}>
        <GrupoChips etiqueta="Motivo">
          {MOTIVOS_CANCELACION.map((m) => <Chip key={m.codigo} texto={m.texto} seleccionado={motivo === m.codigo} onPress={() => elegirMotivo(m.codigo)} />)}
        </GrupoChips>
        <GrupoChips etiqueta="Responsable">
          {RESPONSABLES.map((r) => <Chip key={r.valor} texto={r.texto} seleccionado={responsable === r.valor} onPress={() => setResponsable(r.valor)} />)}
        </GrupoChips>
        <Campo etiqueta={motivo === 'other' ? 'Nota (obligatoria)' : 'Nota (opcional)'} valor={nota} onCambio={setNota} maxLength={500} multilinea />
        {cancelar.isError ? <Aviso tono="error" texto={mensajeDeError(cancelar.error)} /> : null}
        <View style={{ flexDirection: 'row', gap: espacio[2] }}>
          <Boton texto="Cancelar el pedido" variante="peligro" cargando={cancelar.isPending} deshabilitado={!cancelacionValida(motivo, responsable, nota)}
            onPress={() => motivo && responsable && cancelar.mutate({ pedido: pedido.id, motivo, responsable, nota: nota.trim() }, { onSuccess: onCerrar })} />
          <Boton texto="Volver" variante="fantasma" onPress={onCerrar} />
        </View>
      </Panel>
    </View>
  );
}
