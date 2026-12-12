import type { ReactNode } from 'react';
import { Logo } from '@/components/Logo';
import { Ilustracion, type TipoIlustracion } from './Ilustracion';

// Pantalla de estado de página entera (404 y errores de ruta), niveles A y B: bloque de marca con el mensaje,
// las acciones y una ilustración de línea. `conLogo` para las que se muestran fuera del cascarón con menú.
export function PantallaEstado({
  tipo,
  antetitulo,
  titulo,
  texto,
  acciones,
  pie,
  conLogo,
}: {
  tipo: TipoIlustracion;
  antetitulo: string;
  titulo: string;
  texto: string;
  acciones: ReactNode;
  pie?: ReactNode;
  conLogo?: boolean;
}) {
  return (
    <main className={`flex w-full flex-1 flex-col bg-bloque text-sobre-bloque ${conLogo ? 'min-h-dvh' : ''}`}>
      {conLogo ? (
        <div className="mx-auto w-full max-w-(--tuki-ancho-escritorio) px-4 pt-4 sm:px-6 lg:px-8">
          <Logo />
        </div>
      ) : null}
      <div className="mx-auto grid w-full max-w-(--tuki-ancho-escritorio) flex-1 content-center items-center gap-10 px-4 py-12 sm:px-6 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] lg:px-8 lg:py-20">
        <Ilustracion tipo={tipo} className="w-40 max-w-full text-sobre-bloque sm:w-56 md:order-2 md:w-full" />
        <div className="flex flex-col gap-4">
          <p className="text-sm font-semibold text-bloque-acento">{antetitulo}</p>
          <h1 className="text-2xl leading-tight font-extrabold tracking-tight text-balance sm:text-[2.5rem] sm:leading-[1.05]">{titulo}</h1>
          <p className="max-w-prose text-base text-sobre-bloque-2">{texto}</p>
          <div className="mt-2 flex flex-wrap gap-3">{acciones}</div>
          {pie ? <div className="mt-2">{pie}</div> : null}
        </div>
      </div>
    </main>
  );
}
