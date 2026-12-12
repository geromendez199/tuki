import { CabeceraBloque } from '@/components/cartel/CabeceraBloque';
import { EsqueletoFilas } from '@/components/ui/Esqueleto';

// Misma cabecera que la lista real, para que la pantalla no salte al cargar.
export default function Cargando() {
  return (
    <main className="flex w-full flex-col pb-16" aria-busy="true" aria-label="Cargando torneos">
      <CabeceraBloque compacta ancho="escritorio" titulo="Torneos" subtitulo="Torneos publicados por los locales. Los cupos libres se calculan en el servidor." planos={['futbol5', 'padel']} />
      <div className="mx-auto flex w-full max-w-(--tuki-ancho-escritorio) flex-col gap-6 px-4 pt-8 sm:px-6 lg:px-8">
        <EsqueletoFilas filas={4} />
      </div>
    </main>
  );
}
