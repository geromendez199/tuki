import Image from 'next/image';
import Link from 'next/link';
import { CATEGORIAS, buscarLocales, fechaLocal, pesos } from '@/lib/publico';
import { ICONO_CATEGORIA, Icono } from '@/components/Icon';

export default async function Inicio() {
  const hoy = fechaLocal(0);
  const { locales, error } = await buscarLocales({ fecha: hoy, amenities: [] });

  return (
    <main className="mx-auto flex w-full max-w-(--tuki-ancho-escritorio) flex-col gap-16 px-4 pt-6 pb-16 sm:px-6 lg:px-8">
      <header className="flex items-center justify-between gap-4">
        <Link href="/" aria-label="Tuki, inicio" className="inline-flex min-h-12 items-center rounded-sm">
          <Image src="/tuki-logo.svg" alt="" width={96} height={96} priority className="h-auto w-28" />
        </Link>
        <Link href="/explorar" className="inline-flex min-h-12 items-center text-base font-semibold text-marca underline underline-offset-4">
          Explorar turnos
        </Link>
      </header>

      <section className="flex max-w-2xl flex-col gap-6 pt-4 sm:pt-12">
        <h1 className="text-[2.5rem] leading-[1.1] font-extrabold tracking-tight text-marca sm:text-5xl">
          Reservá tu turno en Rafaela
        </h1>
        <p className="max-w-prose text-base leading-6 text-texto-2">
          Elegís cancha y horario, completás tus datos y el turno queda bloqueado 7 minutos para que lo confirmes.
        </p>
        <div>
          <Link
            href="/explorar"
            className="inline-flex min-h-12 items-center rounded-sm bg-marca px-6 text-base font-semibold text-sobre-marca hover:bg-marca/90 active:bg-marca/80"
          >
            Ver turnos disponibles
          </Link>
        </div>
      </section>

      <section aria-labelledby="deportes" className="flex flex-col gap-4">
        <h2 id="deportes" className="text-2xl font-bold text-texto">Qué querés reservar</h2>
        <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-linea bg-linea sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORIAS.map(([slug, nombre]) => (
            <li key={slug} className="bg-fondo">
              <Link
                href={`/explorar?categoria=${slug}`}
                className="flex min-h-24 flex-col justify-between gap-3 p-4 text-base font-semibold text-texto hover:bg-marca-suave active:bg-marca-suave"
              >
                <Icono nombre={ICONO_CATEGORIA[slug]} className="size-6 text-marca" />
                {nombre}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="locales" className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="locales" className="text-2xl font-bold text-texto">Locales publicados</h2>
          {locales.length > 0 ? (
            <Link href="/explorar" className="inline-flex min-h-12 items-center text-base text-texto-2 underline underline-offset-4">
              Ver todos
            </Link>
          ) : null}
        </div>

        {error ? (
          <p role="alert" className="border-t border-linea pt-6 text-base text-error">{error}</p>
        ) : locales.length === 0 ? (
          <div className="flex flex-col gap-2 border-t border-linea pt-6">
            <p className="text-base font-semibold text-texto">Todavía no hay turnos para reservar.</p>
            <p className="text-base text-texto-2">Estamos sumando los primeros locales de la ciudad.</p>
          </div>
        ) : (
          <ul className="grid sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-3">
            {locales.map((l) => {
              const desde = Math.min(...l.recursos.map((r) => r.precioBaseCentavos));
              return (
                <li key={l.id} className="flex flex-col gap-3 border-t border-linea py-6">
                  <Link href={`/v/${l.slug}?fecha=${hoy}`} className="text-2xl font-bold text-marca underline-offset-4 hover:underline">
                    {l.nombre}
                  </Link>
                  <p className="flex items-start gap-2 text-sm text-texto-2">
                    <Icono nombre="ubicacion" className="mt-0.5 size-4 shrink-0" />
                    {l.direccion}
                  </p>
                  <p className="text-base text-texto">
                    {l.recursos.length} {l.recursos.length === 1 ? 'cancha' : 'canchas'} · desde{' '}
                    <span className="bg-acento px-1 font-bold tabular-nums box-decoration-clone text-texto">{pesos(desde)}</span> por turno
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
