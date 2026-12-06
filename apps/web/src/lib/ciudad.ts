// Ciudad elegida por la persona: país primero, después ciudad. Sin dependencias de servidor.
// La lista real viene de la tabla cities (ver listarCiudadesActivas en ciudad-servidor.ts).

export type Pais = 'AR' | 'ES';
export type Moneda = 'ARS' | 'EUR';

export interface Ciudad {
  id: string;
  slug: string;
  nombre: string;
  provincia: string;
  pais: Pais;
  moneda: Moneda;
  /** Zona horaria IANA: fechas y horas de los turnos de la ciudad. */
  zona: string;
}

export const NOMBRE_PAIS: Record<Pais, string> = { AR: 'Argentina', ES: 'España' };

export const COOKIE_CIUDAD = 'tuki_ciudad';
export const CIUDAD_POR_DEFECTO = 'rafaela';

/** Texto de cobro según los medios del local. Ninguno pasa por pasarela hoy: el local confirma la seña. */
export function textoCobro(medios: string[], pais: Pais): string {
  if (pais === 'ES' || !medios.includes('mercadopago')) {
    const partes = [medios.includes('transferencia') ? 'transferencia' : null, medios.includes('efectivo') ? 'efectivo en el local' : null].filter(Boolean);
    return partes.length ? `Pagás por ${partes.join(' o ')}. El local confirma tu turno.` : 'El local confirma el pago con vos.';
  }
  return 'La seña no se cobra en línea; el local te confirma el pago.';
}
