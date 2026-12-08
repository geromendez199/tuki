/**
 * Teléfono de contacto tal como lo guarda la base: opcional "+" y de 8 a 15 dígitos (bookings.contacto_telefono).
 * La gente lo escribe con espacios, guiones o paréntesis ("+54 9 3492 44-5555"); acá se limpia y se valida.
 */
export function normalizarTelefono(valor: string | null | undefined): string | null {
  const limpio = (valor ?? '').replace(/[\s().-]/g, '');
  return /^\+?[0-9]{8,15}$/.test(limpio) ? limpio : null;
}
