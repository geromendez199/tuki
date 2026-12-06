import { connection } from 'next/server';

/**
 * Hora del servidor para decisiones de tiempo real (vencimientos, cierres de inscripción).
 * `connection()` marca la ruta como dinámica, así que nunca se congela en build.
 */
export async function instanteActual(): Promise<number> {
  await connection();
  return Date.now();
}
