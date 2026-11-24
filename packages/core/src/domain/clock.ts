import type { Franja } from './types';

// Rafaela (Santa Fe) opera en UTC-3 sin horario de verano.
export const OFFSET_RAFAELA_MIN = -180;
export const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
export const DIAS_LARGOS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

// Desplaza un instante para leer con getUTC* como hora de Rafaela.
function enRafaela(d: Date): Date {
  return new Date(d.getTime() + OFFSET_RAFAELA_MIN * 60_000);
}

const pad = (n: number) => String(n).padStart(2, '0');

export function formatHora(d: Date): string {
  const r = enRafaela(d);
  return `${pad(r.getUTCHours())}:${pad(r.getUTCMinutes())}`;
}

export function formatFecha(d: Date): string {
  const r = enRafaela(d);
  return `${DIAS[r.getUTCDay()]} ${pad(r.getUTCDate())}/${pad(r.getUTCMonth() + 1)}`;
}

export function formatFechaHora(d: Date): string {
  return `${formatFecha(d)} · ${formatHora(d)}`;
}

// "Hoy 21:40", "Ayer 13:05" o "vie 27/11 · 21:40".
export function formatRelativo(d: Date, ahora: Date = new Date()): string {
  const dia = (x: Date) => Math.floor(enRafaela(x).getTime() / 86_400_000);
  const diff = dia(ahora) - dia(d);
  if (diff === 0) return `Hoy ${formatHora(d)}`;
  if (diff === 1) return `Ayer ${formatHora(d)}`;
  return formatFechaHora(d);
}

export function aMinutos(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function estaAbierto(horario: Franja[], d: Date = new Date()): boolean {
  const r = enRafaela(d);
  const dia = r.getUTCDay();
  const min = r.getUTCHours() * 60 + r.getUTCMinutes();
  return horario.some(
    (f) => f.dias.includes(dia) && min >= aMinutos(f.desde) && min < aMinutos(f.hasta),
  );
}

// Cierre de la franja vigente, para mostrar "Cierra a las 23:30".
export function cierreActual(horario: Franja[], d: Date = new Date()): string | null {
  const r = enRafaela(d);
  const dia = r.getUTCDay();
  const min = r.getUTCHours() * 60 + r.getUTCMinutes();
  const f = horario.find((x) => x.dias.includes(dia) && min >= aMinutos(x.desde) && min < aMinutos(x.hasta));
  return f ? f.hasta : null;
}

// Próxima apertura dentro de los 8 días siguientes: "hoy a las 17:00", "mañana a las 9:00", "el lunes a las 9:00".
export function proximaApertura(horario: Franja[], d: Date = new Date()): string | null {
  const r = enRafaela(d);
  const minAhora = r.getUTCHours() * 60 + r.getUTCMinutes();
  for (let i = 0; i < 8; i++) {
    const dia = (r.getUTCDay() + i) % 7;
    const aperturas = horario
      .filter((f) => f.dias.includes(dia))
      .map((f) => aMinutos(f.desde))
      .filter((m) => i > 0 || m > minAhora)
      .sort((a, b) => a - b);
    if (aperturas.length) {
      const m = aperturas[0];
      const hora = `${Math.floor(m / 60)}:${pad(m % 60)}`;
      const cuando = i === 0 ? 'hoy' : i === 1 ? 'mañana' : `el ${DIAS_LARGOS[dia]}`;
      return `${cuando} a las ${hora}`;
    }
  }
  return null;
}

export function sumarMinutos(d: Date, min: number): Date {
  return new Date(d.getTime() + min * 60_000);
}

// "Abierto, cierra 23:30" o "Cerrado, abre mañana a las 12:00".
export function textoHorario(horario: Franja[], ahora: Date = new Date()): string {
  if (estaAbierto(horario, ahora)) {
    const cierre = cierreActual(horario, ahora);
    return cierre ? `Abierto, cierra ${cierre}` : 'Abierto';
  }
  const prox = proximaApertura(horario, ahora);
  return prox ? `Cerrado, abre ${prox}` : 'Cerrado';
}
