// Reglas de pedidos y reclamos. Funciones puras: reciben el estado y devuelven el estado nuevo.
import { ATENCION, ATENCION_HORARIO, LOCALES, estadoInicial } from './catalog';
import { demoNow, formatHora, sumarMinutos, estaAbierto, proximaApertura } from './clock';
import { formatPesos } from './money';
import { calcularTotales } from './totales';
import type {
  Actor,
  Caso,
  Carrito,
  Entrega,
  EstadoPedido,
  Evento,
  OpsState,
  Pedido,
  Scenario,
  TipoSolucion,
} from './types';

export type Accion =
  | { tipo: 'ELEGIR_CARRITO'; carrito: Carrito | null }
  | { tipo: 'CONFIRMAR_CARRITO'; intentoId: string }
  | { tipo: 'AVANZAR_PEDIDO'; pedidoId: string }
  | { tipo: 'ABRIR_CASO'; pedidoId: string; faltantes: { itemId: string; cantidad: number }[]; solicitud: TipoSolucion; explicacion: string }
  | { tipo: 'TOMAR_CASO'; casoId: string }
  | { tipo: 'APLICAR_SOLUCION'; casoId: string }
  | { tipo: 'CONFIRMAR_REPOSICION'; casoId: string }
  | { tipo: 'ACREDITAR_REINTEGRO'; casoId: string }
  | { tipo: 'REABRIR_CASO'; casoId: string }
  | { tipo: 'AVANZAR_RELOJ'; minutos: number }
  | { tipo: 'FIJAR_ACTOR'; actor: Actor }
  | { tipo: 'ACTUALIZAR_CRITERIOS'; criterios: OpsState['criterios'] }
  | { tipo: 'CARGAR_ESCENARIO'; scenario: Scenario };

const PASOS_ENVIO: EstadoPedido[] = ['confirmado', 'preparacion', 'listo_reparto', 'en_camino', 'entregado'];
const PASOS_RETIRO: EstadoPedido[] = ['confirmado', 'preparacion', 'listo_retiro', 'retirado'];
export const ETIQUETA_ESTADO: Record<EstadoPedido, string> = {
  confirmado: 'Confirmado',
  preparacion: 'En preparación',
  listo_reparto: 'Listo · esperando repartidor',
  en_camino: 'En camino',
  entregado: 'Entregado',
  listo_retiro: 'Listo para retirar',
  retirado: 'Retirado',
};

function ev(now: Date, autor: string, texto: string): Evento {
  return { at: now.toISOString(), autor, texto };
}

export function idCon(prefijo: string, n: number): string {
  return `${prefijo}-${String(n).padStart(4, '0')}`;
}

export function pasosPedido(entrega: Entrega): EstadoPedido[] {
  return entrega === 'retiro' ? PASOS_RETIRO : PASOS_ENVIO;
}

export function siguientePaso(p: Pedido): EstadoPedido | null {
  const pasos = pasosPedido(p.entrega);
  const i = pasos.indexOf(p.estado);
  return i >= 0 && i < pasos.length - 1 ? pasos[i + 1] : null;
}

export function confirmarCarrito(state: OpsState, intentoId: string): OpsState {
  const c = state.cart;
  if (!c) return state;
  // Idempotencia: un mismo intento de confirmación genera un solo pedido y un solo pago.
  if (state.pedidos.some((p) => p.intentoId === intentoId)) return { ...state, cart: null };
  const now = demoNow(state.clockOffset);
  const local = LOCALES.find((l) => l.id === c.localId);
  if (!local) return state;
  const t = calcularTotales(local, c.lineas, { entrega: c.entrega, barrio: c.barrio, propina: c.propina });
  if (!t.disponible || t.lineas.length === 0 || !t.cubreBarrio) return state;
  if (!estaAbierto(local.horario, now)) return state;
  const n = state.seq + 1;
  const pedido: Pedido = {
    id: idCon('PED', n),
    intentoId,
    localId: local.id,
    localNombre: local.nombre,
    creadoEn: now.toISOString(),
    entrega: c.entrega,
    barrio: c.barrio,
    puntoRetiro: local.puntoRetiro,
    lineas: t.lineas.map((l) => ({ ...l })),
    comida: t.comida,
    envio: t.envio,
    propina: t.propina,
    total: t.total,
    demora: local.demora,
    ventana: {
      desde: formatHora(sumarMinutos(now, local.demora.min)),
      hasta: formatHora(sumarMinutos(now, local.demora.max)),
    },
    pago: { id: idCon('PAG', n), monto: t.total, estado: 'aprobado', medio: 'Medio de prueba' },
    estado: 'confirmado',
    eventos: [
      ev(now, 'Tuki', `Pago de prueba aprobado · ${formatPesos(t.total)}`),
      ev(now, local.nombre, 'Pedido recibido'),
    ],
  };
  return { ...state, seq: n, cart: null, pedidos: [pedido, ...state.pedidos] };
}

export function avanzarPedido(state: OpsState, pedidoId: string): OpsState {
  const now = demoNow(state.clockOffset);
  return {
    ...state,
    pedidos: state.pedidos.map((p) => {
      if (p.id !== pedidoId) return p;
      const sig = siguientePaso(p);
      if (!sig) return p;
      const autor = p.entrega === 'retiro' ? p.localNombre : sig === 'en_camino' || sig === 'entregado' ? 'Repartidor de prueba' : p.localNombre;
      return { ...p, estado: sig, eventos: [...p.eventos, ev(now, autor, ETIQUETA_ESTADO[sig])] };
    }),
  };
}

export function abrirCaso(
  state: OpsState,
  pedidoId: string,
  faltantes: { itemId: string; cantidad: number }[],
  solicitud: TipoSolucion,
  explicacion: string,
): OpsState {
  const pedido = state.pedidos.find((p) => p.id === pedidoId);
  if (!pedido) return state;
  // La cantidad reclamada nunca supera la comprada en esa línea.
  const items = pedido.lineas.flatMap((l) => {
    const f = faltantes.find((x) => x.itemId === l.itemId);
    const cantidad = Math.min(l.cantidad, Math.max(0, Math.floor(f?.cantidad ?? 0)));
    return cantidad > 0 ? [{ itemId: l.itemId, nombre: l.nombre, cantidad, subtotal: l.precio * cantidad }] : [];
  });
  if (items.length === 0) return state;
  // Un caso abierto por pedido: si ya hay uno, se devuelve el existente.
  const existente = state.casos.find((c) => c.pedidoId === pedidoId && c.estado !== 'resuelto');
  if (existente) return state;
  const now = demoNow(state.clockOffset);
  const n = state.seq + 1;
  const caso: Caso = {
    id: idCon('CAS', n),
    pedidoId,
    creadoEn: now.toISOString(),
    estado: 'abierto',
    motivo: 'faltante',
    items,
    explicacion: explicacion.trim(),
    solicitud,
    eventos: [
      ev(now, 'Vecino', `Reclamo: falta ${items.map((i) => `${i.nombre} ×${i.cantidad}`).join(', ')}`),
      ev(now, 'Tuki', `Pidió ${solicitud === 'reposicion' ? 'reposición' : `reintegro de ${formatPesos(items.reduce((a, i) => a + i.subtotal, 0))}`}`),
    ],
  };
  if (!estaAbierto(ATENCION_HORARIO, now)) {
    const prox = proximaApertura(ATENCION_HORARIO, now);
    caso.proximaActualizacion = prox ?? undefined;
    caso.eventos.push(ev(now, 'Tuki', `Fuera de horario de atención. Lo retoma ${prox ?? 'en la próxima apertura'}.`));
  }
  return { ...state, seq: n, casos: [caso, ...state.casos] };
}

export function tomarCaso(state: OpsState, casoId: string): OpsState {
  const now = demoNow(state.clockOffset);
  return actualizarCaso(state, casoId, (c) => {
    if (c.estado === 'resuelto' || c.estado === 'en_atencion') return c;
    return {
      ...c,
      estado: c.solucion ? c.estado : 'en_atencion',
      operador: ATENCION,
      proximaActualizacion: formatHora(sumarMinutos(now, 60)),
      eventos: [...c.eventos, ev(now, ATENCION.nombre, 'Tomó el caso · próxima actualización en 1 hora')],
    };
  });
}

// Aplica la solución pedida una sola vez. Repetir la acción no genera otro pago ni otra devolución.
export function aplicarSolucion(state: OpsState, casoId: string): OpsState {
  const now = demoNow(state.clockOffset);
  return actualizarCaso(state, casoId, (c) => {
    if (c.solucion || c.estado === 'resuelto') return c;
    const monto = c.items.reduce((a, i) => a + i.subtotal, 0);
    const pedido = state.pedidos.find((p) => p.id === c.pedidoId);
    if (!pedido) return c;
    if (c.solicitud === 'reposicion') {
      return {
        ...c,
        estado: 'reposicion_prometida',
        solucion: { tipo: 'reposicion', monto, aplicadaEn: now.toISOString(), pagoId: pedido.pago.id },
        eventos: [...c.eventos, ev(now, ATENCION.nombre, 'Reposición prometida · queda abierta hasta la entrega')],
      };
    }
    const cobrado = pedido.lineas
      .filter((l) => c.items.some((i) => i.itemId === l.itemId))
      .reduce((a, l) => a + l.subtotal, 0);
    if (monto > cobrado) return c; // nunca se devuelve más de lo cobrado
    return {
      ...c,
      estado: 'reintegro_solicitado',
      solucion: { tipo: 'reintegro', monto, aplicadaEn: now.toISOString(), pagoId: pedido.pago.id },
      eventos: [
        ...c.eventos,
        ev(now, ATENCION.nombre, `Reintegro de ${formatPesos(monto)} solicitado al medio de prueba · asociado a ${pedido.pago.id}`),
      ],
    };
  });
}

export function confirmarReposicion(state: OpsState, casoId: string): OpsState {
  const now = demoNow(state.clockOffset);
  return actualizarCaso(state, casoId, (c) => {
    if (c.estado !== 'reposicion_prometida') return c;
    return { ...c, estado: 'resuelto', eventos: [...c.eventos, ev(now, 'Tuki', 'Reposición entregada · caso resuelto')] };
  });
}

export function acreditarReintegro(state: OpsState, casoId: string): OpsState {
  const now = demoNow(state.clockOffset);
  return actualizarCaso(state, casoId, (c) => {
    if (c.estado !== 'reintegro_solicitado' || !c.solucion || c.solucion.acreditadoEn) return c;
    return {
      ...c,
      estado: 'resuelto',
      solucion: { ...c.solucion, acreditadoEn: now.toISOString() },
      eventos: [
        ...c.eventos,
        ev(now, 'Tuki', `Importe devuelto ${formatPesos(c.solucion.monto)} al medio de prueba · asociado a ${c.solucion.pagoId}`),
      ],
    };
  });
}

export function reabrirCaso(state: OpsState, casoId: string): OpsState {
  const now = demoNow(state.clockOffset);
  return actualizarCaso(state, casoId, (c) => {
    if (c.estado !== 'resuelto') return c;
    return {
      ...c,
      estado: c.operador ? 'en_atencion' : 'abierto',
      eventos: [...c.eventos, ev(now, 'Vecino', 'Sigo con el problema · caso reabierto')],
    };
  });
}

function actualizarCaso(state: OpsState, casoId: string, f: (c: Caso) => Caso): OpsState {
  return { ...state, casos: state.casos.map((c) => (c.id === casoId ? f(c) : c)) };
}

export function avanzarReloj(state: OpsState, minutos: number): OpsState {
  return { ...state, clockOffset: state.clockOffset + minutos };
}

export function cargarEscenario(scenario: Scenario): OpsState {
  return estadoInicial(scenario);
}

export function reducir(state: OpsState, a: Accion): OpsState {
  switch (a.tipo) {
    case 'ELEGIR_CARRITO':
      return { ...state, cart: a.carrito };
    case 'CONFIRMAR_CARRITO':
      return confirmarCarrito(state, a.intentoId);
    case 'AVANZAR_PEDIDO':
      return avanzarPedido(state, a.pedidoId);
    case 'ABRIR_CASO':
      return abrirCaso(state, a.pedidoId, a.faltantes, a.solicitud, a.explicacion);
    case 'TOMAR_CASO':
      return tomarCaso(state, a.casoId);
    case 'APLICAR_SOLUCION':
      return aplicarSolucion(state, a.casoId);
    case 'CONFIRMAR_REPOSICION':
      return confirmarReposicion(state, a.casoId);
    case 'ACREDITAR_REINTEGRO':
      return acreditarReintegro(state, a.casoId);
    case 'REABRIR_CASO':
      return reabrirCaso(state, a.casoId);
    case 'AVANZAR_RELOJ':
      return avanzarReloj(state, a.minutos);
    case 'FIJAR_ACTOR':
      return { ...state, actor: a.actor };
    case 'ACTUALIZAR_CRITERIOS':
      return { ...state, criterios: a.criterios };
    case 'CARGAR_ESCENARIO':
      return cargarEscenario(a.scenario);
  }
}

