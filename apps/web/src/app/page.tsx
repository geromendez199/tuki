import Image from 'next/image';
import Link from 'next/link';
import { CATEGORIAS, SERVICIOS_TARJETA, AMENITIES, buscarLocales, enlaceMapa, enlaceWhatsapp, fechaLocal, importe } from '@/lib/publico';
import { ciudadOIr } from '@/lib/ciudad-servidor';
import { Cancha, ICONO_CATEGORIA, Icono, type Deporte } from '@/components/Icon';
import { Pie } from '@/components/Pie';
import { MisReservas } from '@/components/MisReservas';

// Deporte visual de cada local: el de su primera cancha. Si no hay categoría, no se dibuja plano.
const deporteDeCategoria = (slug: string | undefined): Deporte | null => {
  const icono = slug ? ICONO_CATEGORIA[slug] : undefined;
  return icono === 'futbol5' || icono === 'padel' || icono === 'tenis' ? icono : null;
};

const ACCESOS = [
  { href: '/torneos', titulo: 'Torneos', detalle: 'Inscribí a tu equipo' },
  { href: '/buscar-equipo', titulo: 'Buscar equipo', detalle: 'Sumá jugadores a tu equipo' },
  { href: '/buscar-equipo?tipo=buscar_rival', titulo: 'Buscar rival', detalle: 'Encontrá con quién jugar' },
] as const;

export default async function Inicio() {
  const ciudad = await ciudadOIr();
  const hoy = fechaLocal(ciudad.zona, 0);
  const { locales, error } = await buscarLocales({ fecha: hoy, amenities: [], ciudad: ciudad.slug });

  return (
    <main className="mx-auto flex w-full max-w-(--tuki-ancho-escritorio) flex-col pb-12">
      <header className="flex items-center justify-between gap-4 px-4 pt-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="Tuki, inicio" className="inline-flex min-h-12 items-center rounded-sm">
          <Image src="/tuki-wordmark.svg" alt="" width={1152} height={356} priority className="h-auto w-28" />
        </Link>
        <Link href="/explorar" className="inline-flex min-h-12 items-center text-base font-semibold text-marca underline underline-offset-4">
          Explorar turnos
        </Link>
      </header>

      <section aria-labelledby="inicio-titulo" className="mt-4 bg-bloque text-sobre-bloque">
        <div className="flex flex-col gap-8 px-4 py-12 sm:px-6 sm:py-20 lg:px-8">
          <h1 id="inicio-titulo" className="max-w-3xl text-[2.5rem] leading-[1.05] font-extrabold tracking-tight sm:text-5xl">
            Reservá tu cancha en {ciudad.nombre} sin llamar.
          </h1>
          <p className="max-w-prose text-base leading-6 text-sobre-bloque/90">
            Elegís deporte y horario. El turno queda bloqueado mientras completás tus datos.
          </p>
          <div>
            <Link
              href="/explorar"
              className="inline-flex min-h-12 items-center rounded-sm bg-acento px-6 text-base font-semibold text-sobre-acento hover:bg-acento/90 active:bg-acento/80"
            >
              Buscar turno
            </Link>
          </div>
          <nav aria-label="Torneos y jugadores" className="grid gap-2 sm:grid-cols-3">
            {ACCESOS.map((a) => (
              <Link
                key={a.href}
                href={a.href}
                className="flex min-h-12 flex-col justify-center gap-1 rounded-sm border border-sobre-bloque/40 px-4 py-3 hover:bg-sobre-bloque/10 active:bg-sobre-bloque/20"
              >
                <span className="text-base font-semibold">{a.titulo}</span>
                <span className="text-sm text-sobre-bloque/80">{a.detalle}</span>
              </Link>
            ))}
          </nav>
        </div>
      </section>

      <section aria-labelledby="deportes" className="flex flex-col gap-6 px-4 pt-12 sm:px-6 sm:pt-16 lg:px-8">
        <h2 id="deportes" className="text-2xl font-bold text-texto">Qué querés reservar</h2>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {CATEGORIAS.map(([slug, nombre]) => (
            <li key={slug}>
              <Link
                href={`/explorar?categoria=${slug}`}
                className="flex min-h-24 flex-col justify-between gap-3 rounded-sm border border-control-borde bg-superficie p-4 text-base font-semibold text-texto hover:border-marca hover:bg-marca-suave active:bg-marca-suave"
              >
                <Icono nombre={ICONO_CATEGORIA[slug]} className="size-8 text-marca" />
                {nombre}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="locales" className="flex flex-col gap-6 px-4 pt-12 sm:px-6 sm:pt-16 lg:px-8">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="locales" className="text-2xl font-bold text-texto">Locales publicados</h2>
          {locales.length > 0 ? (
            <Link href="/explorar" className="inline-flex min-h-12 items-center text-base whitespace-nowrap text-texto underline underline-offset-4">
              Ver todos
            </Link>
          ) : null}
        </div>

        {error ? (
          <p role="alert" className="rounded-sm border border-error p-4 text-base text-error">{error}</p>
        ) : locales.length === 0 ? (
          <div className="flex flex-col gap-3 rounded-sm border border-dashed border-control-borde p-6">
            <p className="text-base font-semibold text-texto">Todavía no hay locales publicados en {ciudad.nombre}.</p>
            <p className="max-w-prose text-base text-texto-2">Cuando un local cargue sus canchas y horarios, aparece acá.</p>
          </div>
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {locales.map((l) => {
              const desde = Math.min(...l.recursos.map((r) => r.precioBaseCentavos));
              const deporte = deporteDeCategoria(l.recursos[0]?.categoria?.slug);
              const servicios = SERVICIOS_TARJETA.filter((k) => l.amenities[k]);
              return (
                <li key={l.id} className="flex flex-col overflow-hidden rounded-sm border border-linea bg-superficie">
                  <div className="flex aspect-[3/2] items-center justify-center bg-marca-suave text-marca">
                    {deporte ? <Cancha deporte={deporte} className="h-3/5 w-auto" /> : null}
                  </div>
                  <div className="flex flex-1 flex-col gap-4 p-5">
                    <div className="flex flex-col gap-2">
                      <Link href={`/v/${l.slug}?fecha=${hoy}`} className="text-2xl font-bold text-marca underline-offset-4 hover:underline">
                        {l.nombre}
                      </Link>
                      <p className="flex items-start gap-2 text-sm text-texto-2">
                        <Icono nombre="ubicacion" className="mt-0.5 size-4 shrink-0" />
                        <span>{[l.barrio, l.direccion].filter(Boolean).join(' · ')}</span>
                      </p>
                    </div>
                    {servicios.length > 0 ? (
                      <ul aria-label="Servicios" className="flex flex-wrap gap-2">
                        {servicios.map((k) => (
                          <li key={k} className="rounded-sm bg-marca-suave px-2 py-1 text-sm text-texto">
                            {AMENITIES[k]}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    <div className="mt-auto flex items-end justify-between gap-4 border-t border-linea pt-4">
                      <p className="flex flex-col">
                        <span className="text-sm text-texto-2">desde</span>
                        <span className="text-2xl font-bold tabular-nums text-texto">{importe(desde, l.ciudad.moneda)}</span>
                        <span className="text-sm text-texto-2">por turno</span>
                      </p>
                      <p className="text-sm text-texto-2">
                        {l.recursos.length} {l.recursos.length === 1 ? 'cancha' : 'canchas'}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={enlaceMapa(l.direccion, l.ciudad)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-12 items-center rounded-sm border border-control-borde px-4 text-base font-semibold text-texto hover:bg-marca-suave active:bg-marca-suave"
                      >
                        Cómo llegar<span className="sr-only"> a {l.nombre} (se abre en otra pestaña)</span>
                      </a>
                      {l.whatsapp ? (
                        <a
                          href={enlaceWhatsapp(l.whatsapp, `Hola, te escribo por Tuki por una cancha en ${l.nombre}.`)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-12 items-center rounded-sm border border-control-borde px-4 text-base font-semibold text-texto hover:bg-marca-suave active:bg-marca-suave"
                        >
                          Escribir por WhatsApp<span className="sr-only"> a {l.nombre} (se abre en otra pestaña)</span>
                        </a>
                      ) : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <div className="px-4 sm:px-6 lg:px-8 pt-12"><MisReservas /></div>

      <div className="px-4 sm:px-6 lg:px-8 pt-12"><Pie /></div>
    </main>
  );
}
