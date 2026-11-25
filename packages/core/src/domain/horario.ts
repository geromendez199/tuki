// Horario de atención en lenguaje claro: "Lunes a viernes" y "08:00 a 20:00".
import type { Franja } from './types';

const NOMBRES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

export function nombreDias(dias: number[]): string {
  const d = [...new Set(dias)].sort((a, b) => a - b);
  const clave = d.join(',');
  if (d.length === 7) return 'Todos los días';
  if (clave === '1,2,3,4,5') return 'Lunes a viernes';
  if (clave === '1,2,3,4,5,6') return 'Lunes a sábado';
  if (d.length === 1) {
    const n = NOMBRES[d[0]];
    return `${n.charAt(0).toUpperCase()}${n.slice(1)}s`;
  }
  return d.map((x) => NOMBRES[x]).join(', ');
}

export function horarioLineas(franjas: Franja[]): { dias: string; horas: string }[] {
  return franjas.map((f) => ({ dias: nombreDias(f.dias), horas: `${f.desde} a ${f.hasta}` }));
}
