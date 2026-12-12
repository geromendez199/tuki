import type { ReactNode } from 'react';
import { PlanoCancha, type DeporteCancha } from './PlanoCancha';

// Cabecera de bloque de marca (niveles A y B): fondo `bloque` (marino; en oscuro, marino de noche, nunca amarillo),
// título y subtítulo, planos de cancha opcionales a la derecha (desde 640 px) y acciones. `compacta`: franja de 96–160 px.

export function CabeceraBloque({
  titulo,
  subtitulo,
  planos,
  compacta,
  ancho,
  acciones,
  antes,
  idTitulo,
  className,
}: {
  titulo: ReactNode;
  subtitulo?: ReactNode;
  planos?: DeporteCancha[];
  compacta?: boolean;
  /** Alinea el interior con la columna del contenido: lectura (un solo flujo) o escritorio (listados). */
  ancho?: 'lectura' | 'escritorio';
  acciones?: ReactNode;
  /** Contenido arriba del título (por ejemplo, "Volver" o el progreso). */
  antes?: ReactNode;
  idTitulo?: string;
  className?: string;
}) {
  const varios = (planos?.length ?? 0) > 1;
  return (
    <header className={['ct-cabecera', compacta && 'ct-cabecera--compacta', ancho && `ct-cabecera--${ancho}`, className].filter(Boolean).join(' ')}>
      <div className="ct-cabecera__interior">
        <div className="ct-cabecera__texto">
          {antes}
          <h1 id={idTitulo} className="ct-cabecera__titulo">{titulo}</h1>
          {subtitulo ? <div className="ct-cabecera__sub">{subtitulo}</div> : null}
          {acciones ? <div className="ct-cabecera__acciones">{acciones}</div> : null}
        </div>
        {planos?.length ? (
          <div className={`ct-cabecera__planos ${varios ? 'ct-cabecera__planos--varios' : ''}`} aria-hidden="true">
            {planos.map((d) => <PlanoCancha key={d} deporte={d} className="ct-cabecera__plano" />)}
          </div>
        ) : null}
      </div>
    </header>
  );
}
