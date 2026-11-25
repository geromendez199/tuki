// Horario semanal editable y pausa temporal de pedidos. Pura. El servidor valida de nuevo y es quien decide si un pedido entra.
import { formatHora } from './clock';
import type { Franja } from './types';

export interface FranjaEditable { dias: number[]; desde: string; hasta: string }
export const MAX_FRANJAS = 14;
/** Lunes primero, como se lee en Argentina. El valor es el día de la semana de JavaScript (0 = domingo). */
export const DIAS_SEMANA: { valor: number; corto: string; largo: string }[] = [
  { valor: 1, corto: 'Lun', largo: 'Lunes' }, { valor: 2, corto: 'Mar', largo: 'Martes' }, { valor: 3, corto: 'Mié', largo: 'Miércoles' },
  { valor: 4, corto: 'Jue', largo: 'Jueves' }, { valor: 5, corto: 'Vie', largo: 'Viernes' }, { valor: 6, corto: 'Sáb', largo: 'Sábado' }, { valor: 0, corto: 'Dom', largo: 'Domingo' },
];

const HORA = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
const minutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));

/** Errores en lenguaje claro; vacío si se puede guardar. */
export function validarHorario(franjas: FranjaEditable[]): string[] {
  const e: string[] = [];
  if (franjas.length > MAX_FRANJAS) e.push(`Podés cargar hasta ${MAX_FRANJAS} franjas.`);
  franjas.forEach((f, i) => {
    const n = i + 1;
    if (f.dias.length === 0) e.push(`Franja ${n}: elegí al menos un día.`);
    if (!HORA.test(f.desde) || !HORA.test(f.hasta)) e.push(`Franja ${n}: escribí las horas como 08:30.`);
    else if (minutos(f.hasta) <= minutos(f.desde)) e.push(`Franja ${n}: el cierre tiene que ser después de la apertura. Para pasar la medianoche, cargá dos franjas.`);
  });
  // Dos franjas que se pisan el mismo día.
  for (const d of DIAS_SEMANA) {
    const del = franjas.filter((f) => f.dias.includes(d.valor) && HORA.test(f.desde) && HORA.test(f.hasta) && minutos(f.hasta) > minutos(f.desde)).sort((a, b) => minutos(a.desde) - minutos(b.desde));
    for (let i = 1; i < del.length; i++) if (minutos(del[i].desde) < minutos(del[i - 1].hasta)) { e.push(`El ${d.largo.toLowerCase()} tiene franjas que se pisan.`); break; }
  }
  return e;
}

/** Una línea por día, de lunes a domingo: "08:00 a 20:00" o "Cerrado". */
export function resumenSemana(horario: Franja[]): { dia: string; horas: string }[] {
  return DIAS_SEMANA.map((d) => {
    const del = horario.filter((f) => f.dias.includes(d.valor)).sort((a, b) => minutos(a.desde) - minutos(b.desde));
    return { dia: d.largo, horas: del.length === 0 ? 'Cerrado' : del.map((f) => `${f.desde} a ${f.hasta}`).join(' y ') };
  });
}
export const franjaNueva = (): FranjaEditable => ({ dias: [1, 2, 3, 4, 5], desde: '09:00', hasta: '18:00' });

// ---------------------------------------------------------------- pausa
export type ModoPausa = '30' | '60' | '120' | 'hoy' | 'reanudar';
export const OPCIONES_PAUSA: { valor: Exclude<ModoPausa, 'reanudar'>; texto: string }[] = [
  { valor: '30', texto: '30 minutos' }, { valor: '60', texto: '1 hora' }, { valor: '120', texto: '2 horas' }, { valor: 'hoy', texto: 'Hasta mañana' },
];
export function pausaActiva(pausadoHasta: string | null | undefined, ahora: Date = new Date()): boolean {
  return !!pausadoHasta && new Date(pausadoHasta).getTime() > ahora.getTime();
}
export function textoPausa(pausadoHasta: string, ahora: Date = new Date()): string {
  const hasta = new Date(pausadoHasta);
  const mismoDia = hasta.getTime() - ahora.getTime() < 24 * 3600_000 && formatHora(hasta) !== '00:00';
  return mismoDia ? `Pausado hasta las ${formatHora(hasta)}` : 'Pausado hasta mañana';
}
/** ¿Recibe pedidos ahora? Horario y pausa. */
export function recibePedidos(local: { horario: Franja[]; pausadoHasta?: string | null }, estaAbierto: (h: Franja[], d: Date) => boolean, ahora: Date = new Date()): boolean {
  return estaAbierto(local.horario, ahora) && !pausaActiva(local.pausadoHasta, ahora);
}
