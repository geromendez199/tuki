import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { Pie } from '@/components/Pie';
import { fechaCorta, listarBusquedas } from '@/lib/publico';
import { ciudadOIr } from '@/lib/ciudad-servidor';

export const metadata: Metadata = { title: 'Buscar equipo o rival · Tuki', description: 'Publicaciones de jugadores que buscan equipo o rival en tu ciudad.' };

const TIPOS: Record<string, string> = { completar_equipo: 'Completar equipo', buscar_rival: 'Buscar rival' };
const FRANJAS: Record<string, string> = { manana: 'Mañana', tarde: 'Tarde', noche: 'Noche' };
const NIVELES: Record<string, string> = { principiante: 'Principiante', intermedio: 'Intermedio', avanzado: 'Avanzado', libre: 'Libre' };
const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function BuscarEquipo({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const f = await searchParams;
  const tipo = uno(f.tipo) ?? '';
  const franja = uno(f.franja) ?? '';
  const ciudad = await ciudadOIr();
  const { busquedas, error } = await listarBusquedas({ tipo, franja, ciudad: ciudad.slug });
  const filtrado = tipo || franja;

  return (
    <main className="mx-auto flex w-full max-w-(--tuki-ancho-escritorio) flex-col gap-8 px-4 pt-4 pb-16 sm:px-6 lg:px-8">
      <Logo />
      <nav aria-label="Volver">
        <Link href="/" className="inline-flex min-h-12 items-center text-base text-texto-2 underline underline-offset-4">Volver al inicio</Link>
      </nav>

      <header className="flex flex-col gap-3">
        <h1 className="text-[2.5rem] leading-[1.1] font-extrabold tracking-tight text-marca sm:text-5xl">Buscar equipo o rival</h1>
        <p className="max-w-prose text-base text-texto-2">Publicaciones de jugadores de {ciudad.nombre}. Los teléfonos no se muestran: el contacto se habilita sólo cuando el interés es aceptado.</p>
      </header>

      <aside aria-label="Publicar" className="flex flex-col gap-2 rounded-sm border border-linea bg-marca-suave p-5">
        <p className="text-base font-semibold text-texto">Publicar una búsqueda</p>
        <p role="status" className="text-base text-texto-2">Para publicar necesitás iniciar sesión (en configuración). Esta función todavía no está activa.</p>
      </aside>

      <form method="get" aria-label="Filtrar publicaciones" className="flex flex-wrap items-end gap-4">
        <label className="flex flex-col gap-2 text-sm font-semibold text-texto">
          Busco
          <select name="tipo" defaultValue={tipo} className="min-h-12 rounded-sm border border-control-borde bg-superficie px-3 text-base font-normal text-texto">
            <option value="">Todo</option>
            <option value="completar_equipo">Completar equipo</option>
            <option value="buscar_rival">Buscar rival</option>
          </select>
        </label>
        <label className="flex flex-col gap-2 text-sm font-semibold text-texto">
          Franja
          <select name="franja" defaultValue={franja} className="min-h-12 rounded-sm border border-control-borde bg-superficie px-3 text-base font-normal text-texto">
            <option value="">Todas</option>
            {Object.entries(FRANJAS).map(([k, t]) => (
              <option key={k} value={k}>{t}</option>
            ))}
          </select>
        </label>
        <button type="submit" className="inline-flex min-h-12 items-center rounded-sm bg-marca px-6 text-base font-semibold text-sobre-marca hover:bg-marca/90 active:bg-marca/80">
          Aplicar filtros
        </button>
      </form>

      {error ? (
        <div role="alert" className="flex flex-col gap-3 rounded-sm border border-error p-4">
          <p className="text-base text-error">{error}</p>
          <Link href="/buscar-equipo" className="inline-flex min-h-12 w-fit items-center text-base font-semibold text-texto underline underline-offset-4">Reintentar</Link>
        </div>
      ) : busquedas.length === 0 ? (
        <div className="flex flex-col gap-2 rounded-sm border border-dashed border-control-borde p-6">
          <p className="text-base font-semibold text-texto">{filtrado ? 'No hay publicaciones con esos filtros.' : 'Todavía no hay publicaciones activas.'}</p>
          {filtrado ? <Link href="/buscar-equipo" className="text-base underline underline-offset-4">Quitar filtros</Link> : null}
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {busquedas.map((b) => (
            <li key={b.id} className="flex flex-col gap-3 rounded-sm border border-linea bg-superficie p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-lg font-bold text-texto">{TIPOS[b.tipo]}</p>
                <p className="text-sm text-texto-2">{b.deporte}</p>
              </div>
              <p className="text-base text-texto">
                {fechaCorta(b.fecha)} · {FRANJAS[b.franja] ?? b.franja} · Nivel {NIVELES[b.nivel] ?? b.nivel}
              </p>
              <p className="text-sm text-texto-2">
                {b.cupos} {b.cupos === 1 ? 'lugar' : 'lugares'}
                {b.complejo ? ` · ${b.complejo}` : ''} · Publicó {b.autor}
              </p>
              {b.texto ? <p className="text-base leading-6 text-texto">{b.texto}</p> : null}
              <p className="text-sm text-texto-2">Para sumarte necesitás iniciar sesión (en configuración). Esta función todavía no está activa.</p>
            </li>
          ))}
        </ul>
      )}
      <Pie />
    </main>
  );
}
