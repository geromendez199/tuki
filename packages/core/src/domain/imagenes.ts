// Pide cada foto al tamaño en que se muestra. Los servidores de los comercios aceptan el ancho en la URL:
// así una tarjeta de 170 px no baja una foto de 1000 px. Si el servidor no se conoce, la URL queda igual.
const ANCHOS = [160, 240, 320, 480, 640, 800, 1024];
const ANCHOS_TIENDANUBE = [240, 320, 480, 640, 1024];

/** `anchoCss`: ancho en pantalla (puntos). Se pide el doble para pantallas de alta densidad, redondeado a un paso fijo
 *  (así las mismas fotos comparten caché). */
export function urlImagen(url: string | null | undefined, anchoCss: number): string | null | undefined {
  if (!url) return url;
  const objetivo = ANCHOS.find((a) => a >= anchoCss * 2) ?? 1024;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return url;
  }
  const host = u.hostname;
  if (host.endsWith('vteximg.com.br') || host.endsWith('vtexassets.com')) {
    u.pathname = u.pathname.replace(/\/arquivos\/ids\/(\d+)(?:-\d+-\d+)?\//, `/arquivos/ids/$1-${objetivo}-${objetivo}/`);
    return u.toString();
  }
  if (host.endsWith('mitiendanube.com')) {
    const t = ANCHOS_TIENDANUBE.find((a) => a >= objetivo) ?? 1024;
    u.pathname = u.pathname.replace(/-\d+-0\.(webp|jpe?g|png)$/, `-${t}-0.$1`);
    return u.toString();
  }
  if (host.endsWith('dhmedia.io')) {
    u.searchParams.set('width', String(objetivo));
    u.searchParams.set('quality', '75');
    u.searchParams.set('webp', '1');
    return u.toString();
  }
  return url;
}
