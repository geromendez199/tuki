import Link from 'next/link';
import { listarCiudadesActivas } from '@/lib/ciudad-servidor';
import { NOMBRE_PAIS, type Pais } from '@/lib/ciudad';

export const metadata = { title: 'Elegí ciudad · Tuki', description: 'Elegí el país y la ciudad donde querés reservar.' };

const PAISES: Pais[] = ['AR', 'ES'];

export default async function PaginaCiudad({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const p = await searchParams;
  const paisElegido = PAISES.find((x) => x === p.pais);
  const error = p.error === '1';

  if (!paisElegido) {
    return (
      <main className="mx-auto flex w-full max-w-(--tuki-ancho-escritorio) flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold text-texto">¿En qué país reservás?</h1>
        <ul className="flex flex-col gap-3">
          {PAISES.map((pais) => (
            <li key={pais}>
              <Link
                href={`/ciudad?pais=${pais}`}
                className="flex min-h-12 items-center rounded-md border border-control-borde px-4 text-base font-semibold text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca"
              >
                {NOMBRE_PAIS[pais]}
              </Link>
            </li>
          ))}
        </ul>
      </main>
    );
  }

  const ciudades = (await listarCiudadesActivas()).filter((c) => c.pais === paisElegido);

  return (
    <main className="mx-auto flex w-full max-w-(--tuki-ancho-escritorio) flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <Link href="/ciudad" className="inline-flex min-h-12 items-center text-base font-semibold text-marca underline underline-offset-4">
        Cambiar país
      </Link>
      <h1 className="text-2xl font-bold text-texto">¿En qué ciudad de {NOMBRE_PAIS[paisElegido]}?</h1>
      {error ? (
        <p role="alert" className="text-base text-texto">Esa ciudad no está disponible. Elegí otra de la lista.</p>
      ) : null}
      {ciudades.length === 0 ? (
        <p className="text-base text-texto-2">Todavía no hay ciudades activas en {NOMBRE_PAIS[paisElegido]}.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {ciudades.map((c) => (
            <li key={c.slug}>
              <Link
                href={`/ciudad/elegir?slug=${encodeURIComponent(c.slug)}`}
                className="flex min-h-12 items-center rounded-md border border-control-borde px-4 text-base font-semibold text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca"
              >
                {c.nombre}, {c.provincia}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
