import Link from 'next/link';
import { listarCiudadesActivas } from '@/lib/ciudad-servidor';
import { BuscadorPortada } from './BuscadorPortada';

const DEPORTES = [
  { slug: '', texto: 'Todos los deportes' },
  { slug: 'futbol-5', texto: 'Fútbol 5' },
  { slug: 'futbol-7', texto: 'Fútbol 7' },
  { slug: 'padel', texto: 'Pádel' },
  { slug: 'tenis', texto: 'Tenis' },
] as const;

const PASOS = [
  { titulo: 'Buscás la cancha', texto: 'Ciudad, deporte, día y franja horaria.' },
  { titulo: 'Elegís el horario', texto: 'Libre o ocupado, con el precio a la vista.' },
  { titulo: 'Confirmás con tu WhatsApp', texto: 'El comprobante trae el código y la seña, si el local la pide.' },
] as const;

export async function Hero() {
  const ciudades = (await listarCiudadesActivas()).map((c) => ({ slug: c.slug, nombre: c.nombre, provincia: c.provincia }));

  return (
    <>
      <section className="mx-auto flex w-full max-w-(--tuki-ancho-escritorio) flex-col gap-10 px-4 pt-12 pb-16 sm:px-6 md:pt-20 md:pb-20 lg:px-8">
        <div className="flex max-w-3xl flex-col gap-4">
          <h1 className="text-[2.5rem] leading-[1.05] font-bold tracking-[-0.03em] text-balance text-texto sm:text-5xl">
            Canchas de fútbol 5, pádel y tenis
          </h1>
          <p className="max-w-2xl text-lg leading-relaxed text-texto-2">Reservá en Rafaela o en Madrid. Si tenés un local, también lo podés cargar acá.</p>
        </div>

        <ul className="grid gap-4 md:grid-cols-2">
          <li>
            <BuscadorPortada ciudades={ciudades} deportes={[...DEPORTES]} />
          </li>
          <li>
            <Link
              href="/registrar-local"
              className="flex h-full min-h-44 flex-col justify-between gap-6 rounded-2xl border border-linea bg-superficie p-6 transition-colors duration-300 hover:bg-superficie-hundida focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca"
            >
              <span className="flex flex-col gap-2">
                <span className="text-2xl font-semibold tracking-tight text-texto">Registrar mi cancha</span>
                <span className="text-base text-texto-2">Si tenés un local, cargá tus canchas, precios y horarios. Si ya tenés cuenta, iniciá sesión.</span>
              </span>
              <span className="inline-flex min-h-12 w-fit items-center rounded-full border border-control-borde px-6 text-base font-semibold text-texto">Entrar o registrar mi local</span>
            </Link>
          </li>
        </ul>
      </section>

      <section id="como-funciona" aria-labelledby="pasos-titulo" className="border-t border-linea">
        <div className="mx-auto flex w-full max-w-(--tuki-ancho-escritorio) flex-col gap-8 px-4 py-12 sm:px-6 lg:px-8">
          <h2 id="pasos-titulo" className="text-2xl font-semibold tracking-tight text-texto">Cómo reservás</h2>
          <ol className="grid gap-6 md:grid-cols-3">
            {PASOS.map((p, i) => (
              <li key={p.titulo} className="flex gap-4">
                <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-marca-suave text-base font-semibold text-marca">{i + 1}</span>
                <div className="flex flex-col gap-1">
                  <p className="text-base font-semibold text-texto">{p.titulo}</p>
                  <p className="text-base text-texto-2">{p.texto}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
