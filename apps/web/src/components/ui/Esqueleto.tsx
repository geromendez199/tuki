// Skeletons con las mismas formas que las tarjetas reales, para que la carga no salte.
const BLOQUE = 'animate-pulse rounded-sm bg-superficie-hundida motion-reduce:animate-none';

export function EsqueletoMetricas({ cantidad = 4 }: { cantidad?: number }) {
  return (
    <div aria-hidden="true" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: cantidad }, (_, i) => (
        <div key={i} className={`${BLOQUE} h-28 border-2 border-linea bg-superficie`} />
      ))}
    </div>
  );
}

export function EsqueletoFilas({ filas = 5 }: { filas?: number }) {
  return (
    <div aria-hidden="true" className="divide-y divide-linea overflow-hidden rounded-sm border-2 border-linea bg-superficie">
      {Array.from({ length: filas }, (_, i) => (
        <div key={i} className="flex min-h-14 items-center gap-4 px-4 py-3.5">
          <div className={`${BLOQUE} h-5 w-12 shrink-0`} />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className={`${BLOQUE} h-4 w-2/5`} />
            <div className={`${BLOQUE} h-3 w-1/4`} />
          </div>
          <div className={`${BLOQUE} h-6 w-24 shrink-0`} />
        </div>
      ))}
    </div>
  );
}

/** Esqueleto de página completa para los loading.tsx de cada ruta. `conMain` va en false dentro de un layout que ya trae <main>. */
export function EsqueletoPagina({ etiqueta, filas = 5, conMain = true }: { etiqueta: string; filas?: number; conMain?: boolean }) {
  const contenido = (
    <>
      <div aria-hidden="true" className={`${BLOQUE} h-10 w-56`} />
      <EsqueletoFilas filas={filas} />
    </>
  );
  const clases = 'mx-auto flex w-full max-w-(--tuki-ancho-escritorio) flex-col gap-6 px-4 pt-4 pb-16 sm:px-6 lg:px-8';
  return conMain ? (
    <main className={clases} aria-busy="true" aria-label={etiqueta}>{contenido}</main>
  ) : (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label={etiqueta}>{contenido}</div>
  );
}

/** Cabecera de bloque en carga (niveles A y B): misma franja que `CabeceraBloque compacta`, con barras en lugar del texto. */
export function EsqueletoCabecera({ ancho = 'escritorio' }: { ancho?: 'lectura' | 'escritorio' }) {
  return (
    <div aria-hidden="true" className={`ct-cabecera ct-cabecera--compacta ct-cabecera--${ancho}`}>
      <div className="ct-cabecera__interior">
        <div className="ct-cabecera__texto w-full">
          <div className="h-10 w-3/5 max-w-sm animate-pulse rounded-sm bg-sobre-bloque/15 motion-reduce:animate-none" />
          <div className="h-5 w-4/5 max-w-md animate-pulse rounded-sm bg-sobre-bloque/15 motion-reduce:animate-none" />
        </div>
      </div>
    </div>
  );
}
