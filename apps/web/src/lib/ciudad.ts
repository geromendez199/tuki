// Ciudad elegida por la persona. Las ciudades nacen de la dirección de cada local. Sin dependencias de servidor.
// La lista real viene de la tabla cities (ver listarCiudadesActivas en ciudad-servidor.ts).

// Tuki opera solo en Argentina. Los tipos quedan por si más adelante se suman países.
export type Pais = 'AR';
export type Moneda = 'ARS';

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

export const NOMBRE_PAIS: Record<Pais, string> = { AR: 'Argentina' };

export const COOKIE_CIUDAD = 'tuki_ciudad';
export const CIUDAD_POR_DEFECTO = 'rafaela';
