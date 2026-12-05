// Montos en centavos enteros (nunca flotantes).
export type Centavos = number;

export function pesos(enteros: number): Centavos {
  return Math.round(enteros * 100);
}

// Formato es-AR: $28.000 (con centavos solo si existen).
export function formatPesos(c: Centavos): string {
  const signo = c < 0 ? '-' : '';
  const abs = Math.abs(c);
  const entero = Math.floor(abs / 100);
  const cent = abs % 100;
  const grupos = String(entero).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${signo}$${grupos}${cent ? `,${String(cent).padStart(2, '0')}` : ''}`;
}
