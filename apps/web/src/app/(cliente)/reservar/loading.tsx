// Esqueleto con el mismo alto que la lista real, para que la pantalla no salte al cargar.
export default function Cargando() {
  return (
    <main className="mx-auto flex w-full max-w-(--tuki-ancho-escritorio) flex-col gap-6 px-4 pt-4 pb-24 sm:px-6 md:pb-12 lg:px-8" aria-busy="true" aria-label="Cargando locales">
      <div className="h-12 w-64 rounded-sm bg-linea" />
      <div className="flex gap-2">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-12 w-28 rounded-sm bg-linea" />)}
      </div>
      <ul className="grid gap-6 lg:grid-cols-2 2xl:grid-cols-3">
        {[0, 1].map((i) => (
          <li key={i} className="flex flex-col overflow-hidden rounded-sm border border-linea">
            <div className="aspect-[3/2] bg-marca-suave" />
            <div className="flex flex-col gap-3 p-5">
              <div className="h-7 w-3/4 rounded-sm bg-linea" />
              <div className="h-4 w-1/2 rounded-sm bg-linea" />
              <div className="h-12 w-1/3 rounded-sm bg-linea" />
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
