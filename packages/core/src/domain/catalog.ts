// Constantes de producto. El catálogo de locales vive en el servidor (tablas locales y menu_items).
import type { CriteriosCena } from './types';
import { pesos } from './money';

export const ZONAS = ['Centro', 'Norte', 'Oeste'] as const;

// Atención local de Tuki: lunes a sábado de 9 a 21 (espejo de public.abrir_caso).
export const ATENCION_HORARIO = [{ dias: [1, 2, 3, 4, 5, 6], desde: '09:00', hasta: '21:00' }];

export const RUBRO_GASTRONOMIA = 'Comida preparada';

export const CRITERIOS_INICIALES: CriteriosCena = {
  personas: 3,
  presupuesto: pesos(30000),
  vegetariano: true,
  entrega: 'envio',
  esperaMax: 45,
  barrio: 'Centro',
};
