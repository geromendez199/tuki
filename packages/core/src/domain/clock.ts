// Reloj de Tuki: todo se muestra en hora de Rafaela (Santa Fe). Rafaela opera en UTC-3 sin horario de verano.
export const OFFSET_RAFAELA_MIN = -180;
export const ZONA_HORARIA = 'America/Argentina/Buenos_Aires';
export const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
export const DIAS_LARGOS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

// Desplaza un instante para leer con getUTC* como hora de Rafaela.
export function enRafaela(d: Date): Date {
  return new Date(d.getTime() + OFFSET_RAFAELA_MIN * 60_000);
}

const pad = (n: number) => String(n).padStart(2, '0');

export function formatHora(d: Date): string {
  const r = enRafaela(d);
  return `${pad(r.getUTCHours())}:${pad(r.getUTCMinutes())}`;
}

// "vie 27/11"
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

// Minutos desde medianoche a partir de "HH:MM". Admite "24:00" (fin de día).
export function aMinutos(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

// Minutos desde medianoche a "HH:MM". 1440 se escribe 24:00.
export function aHorario(minutos: number): string {
  return `${pad(Math.floor(minutos / 60))}:${pad(minutos % 60)}`;
}

// Fecha de hoy en Rafaela como "AAAA-MM-DD" (para pedir disponibilidad).
export function hoyRafaela(ahora: Date = new Date()): string {
  const r = enRafaela(ahora);
  return `${r.getUTCFullYear()}-${pad(r.getUTCMonth() + 1)}-${pad(r.getUTCDate())}`;
}

// Suma días a una fecha "AAAA-MM-DD" sin depender de la zona del dispositivo.
export function sumarDias(fechaIso: string, dias: number): string {
  const [y, m, d] = fechaIso.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + dias));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}
