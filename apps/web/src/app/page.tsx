import Image from 'next/image';

export default function Inicio() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-(--tuki-ancho-lectura) flex-col gap-8 px-4 py-10 sm:px-6">
      <header className="flex items-center gap-4">
        <Image src="/tuki-logo.svg" alt="Tuki" width={96} height={96} priority className="h-auto w-24" />
      </header>
      <section className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight text-marca">Turnos en Rafaela</h1>
        <p className="max-w-prose text-base text-texto-2">
          Todavía no hay turnos para reservar. Estamos sumando los primeros locales de la ciudad.
        </p>
      </section>
    </main>
  );
}
