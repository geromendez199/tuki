import { CabeceraBloque } from '@/components/cartel/CabeceraBloque';
import { EsqueletoFilas } from '@/components/ui/Esqueleto';

// Misma cabecera que la pantalla real, para que no salte al cargar.
export default function Cargando() {
  return (
    <main className="flex w-full flex-col pb-16" aria-busy="true" aria-label="Cargando tus turnos">
      <CabeceraBloque compacta ancho="lectura" titulo="Mis turnos" />
      <div className="mx-auto flex w-full max-w-(--tuki-ancho-lectura) flex-col gap-8 px-4 pt-8 sm:px-6">
        <EsqueletoFilas filas={4} />
      </div>
    </main>
  );
}
