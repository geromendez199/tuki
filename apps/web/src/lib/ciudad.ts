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
