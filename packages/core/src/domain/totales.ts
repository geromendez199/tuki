// Totales para mostrar antes de confirmar. El servidor recalcula todo al crear el pedido (public.crear_pedido).
import { formatPesos } from './money';
import { generarPropuestas } from './propuestas';
import type { CartLine, CriteriosCena, Entrega, Evaluacion, Local, LineaEvaluada, PropuestaBase, Totales } from './types';

export const MAX_PROPUESTAS = 3;

export function calcularTotales(
  local: Local,
  lineas: CartLine[],
  opciones: { entrega: Entrega; barrio: string; propina: number },
): Totales {
  const detalle: LineaEvaluada[] = [];
  let disponible = true;
  let porciones = 0;
  let tieneVegetariano = false;
  for (const l of lineas) {
    if (l.cantidad <= 0) continue;
    const item = local.menu.find((m) => m.id === l.itemId);
    if (!item) {
      disponible = false;
      continue;
    }
    if (!item.disponible) disponible = false;
    if (item.vegetariano) tieneVegetariano = true;
    porciones += item.porciones * l.cantidad;
    detalle.push({ itemId: item.id, nombre: item.nombre, cantidad: l.cantidad, precio: item.precio, subtotal: item.precio * l.cantidad });
  }
  const comida = detalle.reduce((acc, l) => acc + l.subtotal, 0);
  const envio = opciones.entrega === 'retiro' ? 0 : local.envio;
  const cubreBarrio = opciones.entrega === 'retiro' || local.barriosEnvio.includes(opciones.barrio);
  return {
    lineas: detalle,
    comida,
    envio,
    propina: opciones.propina,
    total: comida + envio + opciones.propina,
    porciones,
    tieneVegetariano,
    disponible,
    cubreBarrio,
  };
}

export function evaluarPropuesta(propuesta: PropuestaBase, c: CriteriosCena, locales: Local[]): Evaluacion | null {
  const local = locales.find((l) => l.id === propuesta.localId);
  if (!local) return null;
  const t = calcularTotales(local, propuesta.lineas, { entrega: c.entrega, barrio: c.barrio, propina: 0 });
  const motivos: string[] = [];
  if (!t.disponible) motivos.push('Algún plato no está disponible');
  if (t.porciones < c.personas) motivos.push(`Alcanza para ${t.porciones} y son ${c.personas}`);
  if (c.vegetariano && !t.tieneVegetariano) motivos.push('No tiene opción vegetariana');
  if (!t.cubreBarrio) motivos.push(c.barrio ? `No entrega en ${c.barrio}` : 'Elegí tu barrio para ver si llega');
  const excedePresupuesto = Math.max(0, t.total - c.presupuesto);
  if (excedePresupuesto > 0) motivos.push(`Se pasa ${formatPesos(excedePresupuesto)} de tu presupuesto`);
  const excedeEspera = Math.max(0, local.demora.max - c.esperaMax);
  if (excedeEspera > 0) motivos.push(`Puede tardar hasta ${local.demora.max} min y tu máximo es ${c.esperaMax}`);
  return {
    ...t,
    propuestaId: propuesta.id,
    localId: local.id,
    localNombre: local.nombre,
    demora: local.demora,
    cumple: motivos.length === 0,
    motivos,
    excedePresupuesto,
    excedeEspera,
  };
}

// Coincidencias (hasta tres) ordenadas por total y demora; el resto queda con sus motivos.
export function resolverCena(c: CriteriosCena, locales: Local[]) {
  const evaluadas = generarPropuestas(locales, c)
    .map((p) => evaluarPropuesta(p, c, locales))
    .filter((e): e is Evaluacion => e !== null);
  const coincidencias = evaluadas
    .filter((e) => e.cumple)
    .sort((a, b) => a.total - b.total || a.demora.max - b.demora.max)
    .slice(0, MAX_PROPUESTAS);
  const fueraDeLimite = evaluadas.filter((e) => !e.cumple).sort((a, b) => a.total - b.total);
  return { coincidencias, fueraDeLimite };
}
