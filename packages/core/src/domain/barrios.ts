// Barrios de Rafaela (Santa Fe), según el plano oficial de la Municipalidad de Rafaela
// (Secretaría de Obras Públicas y Planeamiento Urbano, "Plano de la ciudad de Rafaela · barrios/límites").
// Fuente: https://www.rafaela.gob.ar/nuevo/Files/Archivos/arc_199.pdf
export const BARRIOS_RAFAELA = [
  'Microcentro',
  'Martín Güemes',
  'Martín Fierro',
  'Luis Fasoli',
  'Guillermo Lehmann',
  'Barranquitas',
  'Villa Dominga',
  'Italia',
  '9 de Julio',
  '30 de Octubre',
  'Alberdi',
  'Sarmiento',
  'Villa Rosas',
  'Belgrano',
  'Malvinas Argentinas',
  'Los Nogales',
  'Juan de Garay',
  'San Martín',
  'Mosconi',
  'Central Córdoba',
  'Villa del Parque',
  'Fátima',
  'Villa Podio',
  'Amancay',
  'Ilolay',
  '17 de Octubre',
  'Brigadier López',
  'Villa Los Álamos',
  'Villa Aero Club',
  'Antártida Argentina',
  'Pablo Pizzurno',
  'Jardín',
  'Independencia',
  'San José',
  'Nuestra Señora de Luján',
  'Monseñor Zazpe',
  'Mora',
  'Virgen del Rosario',
  '2 de Abril',
] as const;

const normalizar = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/** Filtra barrios sin distinguir mayúsculas ni acentos ("guemes" encuentra "Martín Güemes"). */
export function buscarBarrios(texto: string, opciones: readonly string[] = BARRIOS_RAFAELA): string[] {
  const q = normalizar(texto);
  if (!q) return [...opciones];
  return opciones.filter((b) => normalizar(b).includes(q));
}
