// Datos solo para pruebas: espejo del catálogo de prueba cargado en Supabase
// (supabase/migrations/20261124030000_catalogo_gastronomia_demo.sql).
import { pesos } from './money';
import type { Local } from './types';

const TODO_EL_DIA = [{ dias: [0, 1, 2, 3, 4, 5, 6], desde: '12:00', hasta: '23:30' }];
const base = { ficticio: true, fuente: 'Carta de prueba ficticia', verificadoEl: '2026-11-20', horario: TODO_EL_DIA };

export const LOCALES_PRUEBA: Local[] = [
  {
    ...base,
    id: 'loc-roca', nombre: 'Pizzería Demo Roca', rubro: 'Comida Rápida y Minutas', barrio: 'Centro', referencia: 'Paseo Roca',
    barriosEnvio: ['Centro', 'Norte'], envio: pesos(2000), demora: { min: 30, max: 40 }, puntoRetiro: 'Mostrador',
    menu: [
      { id: 'piz-muzza-2', nombre: 'Pizza muzzarella para dos', descripcion: '2 porciones', precio: pesos(18000), vegetariano: true, porciones: 2, disponible: true },
      { id: 'tar-veg-1', nombre: 'Tarta individual vegetariana', descripcion: '1 porción', precio: pesos(8000), vegetariano: true, porciones: 1, disponible: true },
      { id: 'piz-lomo-2', nombre: 'Pizza de lomo para dos', descripcion: '2 porciones', precio: pesos(21000), vegetariano: false, porciones: 2, disponible: true },
    ],
  },
  {
    ...base,
    id: 'loc-yrigoyen', nombre: 'Cocina Demo Yrigoyen', rubro: 'Restaurantes y Parrillas', barrio: 'Centro', referencia: 'Paseo Yrigoyen',
    barriosEnvio: ['Centro'], envio: pesos(4000), demora: { min: 30, max: 40 }, puntoRetiro: 'Local',
    menu: [
      { id: 'nok-2', nombre: 'Ñoquis para dos', descripcion: '2 porciones', precio: pesos(17000), vegetariano: true, porciones: 2, disponible: true },
      { id: 'tar-yri-1', nombre: 'Tarta de verdura individual', descripcion: '1 porción', precio: pesos(10000), vegetariano: true, porciones: 1, disponible: true },
    ],
  },
  {
    ...base,
    id: 'loc-oeste', nombre: 'Rotisería Demo Oeste', rubro: 'Comida Rápida y Minutas', barrio: 'Oeste', referencia: 'Comercial Oeste',
    barriosEnvio: ['Oeste', 'Centro'], envio: pesos(2000), demora: { min: 55, max: 65 }, puntoRetiro: 'Mostrador',
    menu: [
      { id: 'rot-pollo-3', nombre: 'Pollo al horno para tres', descripcion: '3 porciones', precio: pesos(20000), vegetariano: false, porciones: 3, disponible: true },
      { id: 'tar-oes-1', nombre: 'Tarta vegetariana individual', descripcion: '1 porción', precio: pesos(6000), vegetariano: true, porciones: 1, disponible: true },
    ],
  },
  {
    ...base,
    id: 'loc-libreria-roca', nombre: 'Librería Demo Roca', rubro: 'Librerías y Jugueterías', barrio: 'Centro', referencia: 'Paseo Roca',
    barriosEnvio: ['Centro', 'Norte'], envio: pesos(1500), demora: { min: 60, max: 90 }, puntoRetiro: 'Mostrador',
    horario: [{ dias: [1, 2, 3, 4, 5], desde: '09:00', hasta: '13:00' }, { dias: [1, 2, 3, 4, 5], desde: '17:00', hasta: '21:00' }],
    menu: [
      { id: 'lib-cuad-a4', nombre: 'Cuaderno A4 rayado', descripcion: '80 hojas', precio: pesos(1500), vegetariano: false, porciones: 1, disponible: true },
    ],
  },
];
