import type { Franja } from './types';

// Rafaela (Santa Fe) opera en UTC-3 sin horario de verano.
export const OFFSET_RAFAELA_MIN = -180;
// Reloj de demo reproducible: viernes 27/11/2026 a las 20:30 en Rafaela.
export const BASE_DEMO_ISO = '2026-11-27T20:30:00-03:00';
export const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

export function demoNow(offsetMin: number): Date {
  return new Date(Date.parse(BASE_DEMO_ISO) + offsetMin * 60_000);
}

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

export function aMinutos(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function estaAbierto(horario: Franja[], d: Date): boolean {
  const r = enRafaela(d);
  const dia = r.getUTCDay();
  const min = r.getUTCHours() * 60 + r.getUTCMinutes();
  return horario.some(
    (f) => f.dias.includes(dia) && min >= aMinutos(f.desde) && min < aMinutos(f.hasta),
  );
}

// Próxima apertura dentro de los 8 días siguientes.
export function proximaApertura(horario: Franja[], d: Date): string | null {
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
      return `${DIAS[dia]} a las ${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
    }
  }
  return null;
}

export function sumarMinutos(d: Date, min: number): Date {
  return new Date(d.getTime() + min * 60_000);
}
