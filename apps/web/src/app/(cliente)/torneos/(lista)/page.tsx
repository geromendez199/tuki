import type { Metadata } from 'next';
import Link from 'next/link';
import { categoriasActivas, fechaHoraLocal, importe, listarTorneos } from '@/lib/publico';
import { ciudadOIr } from '@/lib/ciudad-servidor';
import { CabeceraBloque } from '@/components/cartel/CabeceraBloque';
import { metaPagina } from '@/lib/meta';

export const metadata: Metadata = metaPagina({ titulo: 'Torneos · Tuki', descripcion: 'Torneos de fútbol 5, pádel y tenis publicados por los locales de tu ciudad, con fechas e inscripción.', ruta: '/torneos' });

const NIVELES: Record<string, string> = { principiante: 'Principiante', intermedio: 'Intermedio', avanzado: 'Avanzado', libre: 'Libre' };
const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function Torneos({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const f = await searchParams;
  const categoriaSlug = uno(f.deporte) ?? '';
  const nivel = uno(f.nivel) ?? '';
  const categorias = await categoriasActivas();
  const ciudad = await ciudadOIr();
  const { torneos, error } = await listarTorneos({ categoriaId: categorias.find((c) => c.slug === categoriaSlug)?.id, nivel, ciudad: ciudad.slug });

  return (
    <main className="flex w-full flex-col pb-16">
      <CabeceraBloque
        compacta
        ancho="escritorio"
        antes={
          <nav aria-label="Volver">
            <Link href="/" className="inline-flex min-h-12 items-center text-base text-sobre-bloque underline underline-offset-4">Volver al inicio</Link>
          </nav>
        }
        titulo="Torneos"
        subtitulo="Torneos publicados por los locales. Los cupos libres se calculan en el servidor."
        planos={['futbol5', 'padel']}
      />
      <div className="mx-auto flex w-full max-w-(--tuki-ancho-escritorio) flex-col gap-8 px-4 pt-8 sm:px-6 lg:px-8">

      <form method="get" aria-label="Filtrar torneos" className="flex flex-wrap items-end gap-4">
        <label className="flex flex-col gap-2 text-sm font-semibold text-texto">
          Deporte
          <select name="deporte" defaultValue={categoriaSlug} className="ct-select font-normal">
            <option value="">Todos</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.slug}>{c.nombre}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-2 text-sm font-semibold text-texto">
          Nivel
          <select name="nivel" defaultValue={nivel} className="ct-select font-normal">
            <option value="">Todos</option>
            {Object.entries(NIVELES).map(([k, t]) => (
              <option key={k} value={k}>{t}</option>
            ))}
          </select>
        </label>
        <button type="submit" className="ct-boton ct-boton--primario">
          Aplicar filtros
        </button>
      </form>

      {error ? (
        <div role="alert" className="flex flex-col gap-3 rounded-sm border-2 border-error bg-error-suave p-4">
          <p className="text-base text-error">{error}</p>
          <Link href="/torneos" className="inline-flex min-h-12 w-fit items-center text-base font-semibold text-texto underline underline-offset-4">Reintentar</Link>
        </div>
      ) : torneos.length === 0 ? (
        <div className="flex flex-col gap-2 rounded-sm border-2 border-dashed border-control-borde p-6">
          <p className="text-base font-semibold text-texto">
            {categoriaSlug || nivel ? 'Ningún torneo coincide con esos filtros.' : 'Todavía no hay torneos publicados.'}
          </p>
          {categoriaSlug || nivel ? <Link href="/torneos" className="text-base underline underline-offset-4">Quitar filtros</Link> : null}
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {torneos.map((t) => (
            <li key={t.id} className="flex flex-col gap-4 rounded-sm border-2 border-linea bg-superficie p-5">
              <div className="flex flex-col gap-1">
                <Link href={`/torneos/${t.id}`} className="inline-flex min-h-12 items-center text-2xl font-bold text-marca underline-offset-4 hover:underline">{t.nombre}</Link>
                <p className="text-sm text-texto-2">{t.complejo} · {t.deporte} · {NIVELES[t.nivel] ?? t.nivel}</p>
              </div>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div><dt className="text-texto-2">Inicio</dt><dd className="font-semibold text-texto">{fechaHoraLocal(t.inicio, t.zona)}</dd></div>
                <div>
                  <dt className="text-texto-2">Cupos</dt>
                  <dd className="font-semibold text-texto">
                    {t.cuposLibres > 0 ? <span className="tabular-nums">{t.cuposLibres} de {t.cupos} libres</span> : 'Completo'}
                  </dd>
                </div>
                <div>
                  <dt className="text-texto-2">Inscripción</dt>
                  <dd className="font-semibold text-texto tabular-nums">{t.precioCentavos === null || t.precioCentavos === 0 ? 'Sin costo' : importe(t.precioCentavos, t.moneda)}</dd>
                </div>
                <div><dt className="text-texto-2">Estado</dt><dd className="font-semibold text-texto">{t.estado === 'inscripciones_abiertas' ? 'Inscripciones abiertas' : t.estado === 'cerrado' ? 'Inscripciones cerradas' : t.estado === 'en_curso' ? 'En curso' : 'Publicado'}</dd></div>
              </dl>
              <Link href={`/torneos/${t.id}`} className="ct-boton ct-boton--secundario w-fit">
                Ver bases<span className="sr-only"> de {t.nombre}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      </div>
    </main>
  );
}
