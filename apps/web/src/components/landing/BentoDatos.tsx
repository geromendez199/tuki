import Link from 'next/link';
import { FRANJAS, fechaHoraLocal, importe, type Franja, type BusquedaPublica, type TorneoPublico } from '@/lib/publico';

const LINK = 'group inline-flex min-h-12 items-center gap-1 text-base font-semibold text-marca';

/** Torneo real más próximo (de todas las ciudades) con su cupo libre tomado de la base. */
export function TorneoReal({ torneo }: { torneo: TorneoPublico | null }) {
  if (!torneo) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-base text-texto-2">Todavía no hay torneos publicados.</p>
      </div>
    );
  }
  const ocupados = torneo.cupos - torneo.cuposLibres;
  const porcentaje = torneo.cupos > 0 ? Math.round((ocupados / torneo.cupos) * 100) : 0;
  return (
    <div className="flex flex-col gap-4">
      <div role="progressbar" aria-label={`Cupos de ${torneo.nombre}`} aria-valuemin={0} aria-valuemax={torneo.cupos} aria-valuenow={ocupados} aria-valuetext={`${ocupados} de ${torneo.cupos} cupos ocupados`} className="h-2 w-full overflow-hidden rounded-full bg-superficie-hundida">
        <div className="h-full rounded-full bg-marca transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]" style={{ width: `${porcentaje}%` }} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-texto-2">
          <span className="font-semibold text-texto">{torneo.cuposLibres} {torneo.cuposLibres === 1 ? 'cupo libre' : 'cupos libres'}</span> de {torneo.cupos} · {torneo.nombre}
        </p>
        <Link href={`/torneos/${torneo.id}`} className={LINK}>
          Ver torneo
          <span aria-hidden="true" className="transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1">›</span>
        </Link>
      </div>
      <p className="text-sm text-texto-2">{fechaHoraLocal(torneo.inicio, torneo.zona)}{torneo.precioCentavos !== null ? ` · ${importe(torneo.precioCentavos, torneo.moneda)} por equipo` : ''}</p>
    </div>
  );
}

const TIPO = { completar_equipo: 'Busca jugadores', buscar_rival: 'Busca rival' } as const;

/** Búsquedas publicadas reales (todas las ciudades), con su franja y cupos. */
export function BusquedasReales({ busquedas }: { busquedas: BusquedaPublica[] }) {
  if (busquedas.length === 0) {
    return <p className="text-base text-texto-2">Todavía no hay búsquedas publicadas.</p>;
  }
  return (
    <div className="flex flex-col gap-4">
      <ul aria-label="Búsquedas publicadas" className="flex flex-col gap-2">
        {busquedas.map((b) => (
          <li key={b.id} className="flex flex-wrap items-center gap-2">
            <span className="inline-flex min-h-11 items-center rounded-full border border-linea px-4 text-sm font-medium text-texto">
              {TIPO[b.tipo]} · {b.deporte}
            </span>
            <span className="text-sm text-texto-2">
              {FRANJAS[b.franja as Franja]?.etiqueta ?? b.franja}
              {b.cupos > 0 ? ` · faltan ${b.cupos}` : ''}
            </span>
          </li>
        ))}
      </ul>
      <Link href="/buscar-equipo" className={LINK}>
        Ver todas las búsquedas
        <span aria-hidden="true" className="transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1">›</span>
      </Link>
    </div>
  );
}
