/** Ruta interna a la que volver tras ingresar. Sólo rutas relativas del propio sitio. */
export function rutaSegura(valor: string | undefined, porDefecto = '/'): string {
  if (!valor || !valor.startsWith('/') || valor.startsWith('//') || valor.includes('\\')) return porDefecto;
  return valor;
}
