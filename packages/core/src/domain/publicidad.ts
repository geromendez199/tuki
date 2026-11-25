// Publicidad: tipos y reglas del formulario. Los banners usan una imagen por dirección https (todavía no hay subida de archivos).
import { fechaValida } from './finanzas';

export type TipoAnuncio = 'home_banner' | 'featured_merchant';
export interface Anuncio {
  id: string; tipo: TipoAnuncio; titulo: string; comercio: string | null; comercio_nombre: string | null; imagen: string | null; prioridad: number;
  desde: string; hasta: string; activo: boolean; vigente: boolean; impresiones: number; clics: number;
}
export interface AnunciosActivos { banners: { id: string; titulo: string; imagen: string; comercio: string | null }[]; destacados: { id: string; comercio: string }[] }
export interface DatosAnuncio { tipo: TipoAnuncio; titulo: string; comercio: string; imagen: string; prioridad: string; desde: string; hasta: string }

export const ETIQUETA_ANUNCIO: Record<TipoAnuncio, string> = { home_banner: 'Banner del inicio', featured_merchant: 'Comercio destacado' };

export function validarAnuncio(d: DatosAnuncio): Partial<Record<keyof DatosAnuncio, string>> {
  const e: Partial<Record<keyof DatosAnuncio, string>> = {};
  if (d.titulo.trim().length < 3 || d.titulo.trim().length > 80) e.titulo = 'Entre 3 y 80 caracteres';
  if (d.tipo === 'featured_merchant' && !d.comercio) e.comercio = 'Elegí el comercio a destacar';
  if (d.tipo === 'home_banner' && !/^https:\/\/\S+$/.test(d.imagen.trim())) e.imagen = 'La dirección tiene que empezar con https://';
  const p = Number(d.prioridad);
  if (!Number.isInteger(p) || p < 0 || p > 100) e.prioridad = 'Un número entero de 0 a 100';
  if (!fechaValida(d.desde)) e.desde = 'AAAA-MM-DD';
  if (!fechaValida(d.hasta)) e.hasta = 'AAAA-MM-DD';
  if (!e.desde && !e.hasta && d.hasta < d.desde) e.hasta = 'No puede ser anterior al inicio';
  return e;
}
/** Porcentaje de personas que tocaron el anuncio entre las que lo vieron; null si todavía no se mostró. */
export const tasaClics = (a: Pick<Anuncio, 'impresiones' | 'clics'>) => (a.impresiones > 0 ? Math.round((a.clics / a.impresiones) * 1000) / 10 : null);
