'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@tuki/core/src/backend/cliente';

type Miembro = { user_id: string; rol: string; creado_en: string };

const TITULO = 'text-2xl font-bold text-texto';

/**
 * Equipo del local, sólo para el titular. Lista los accesos reales de venue_members.
 * Agregar o quitar personas todavía no existe: falta la RPC y la migración de permisos (ver docs/ESTADO.md).
 */
export function EquipoLocal({ venueId }: { venueId: string }) {
  const [miembros, setMiembros] = useState<Miembro[] | null>(null);
  const [yo, setYo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    Promise.all([
      supabase.auth.getUser(),
      supabase.from('venue_members').select('user_id, rol, creado_en').eq('venue_id', venueId).order('creado_en'),
    ]).then(([usuario, lista]) => {
      if (!vivo) return;
      setYo(usuario.data.user?.id ?? null);
      if (lista.error) setError('No pudimos cargar el equipo. Probá de nuevo.');
      else setMiembros((lista.data ?? []) as Miembro[]);
    });
    return () => {
      vivo = false;
    };
  }, [venueId]);

  return (
    <section aria-labelledby="equipo-titulo" className="flex flex-col gap-6">
      <h2 id="equipo-titulo" className={TITULO}>Equipo</h2>

      <div className="flex flex-col gap-3 rounded-sm border border-linea bg-superficie p-5">
        <p className="text-base text-texto">Personas con acceso a este local.</p>
        {error ? (
          <p role="alert" className="text-sm text-error">{error}</p>
        ) : miembros === null ? (
          <p role="status" className="text-sm text-texto-2">Cargando equipo…</p>
        ) : (
          <ul className="flex flex-col divide-y divide-linea">
            {miembros.map((m) => (
              <li key={m.user_id} className="flex min-h-12 flex-wrap items-center justify-between gap-2 py-3">
                <span className="text-base text-texto">
                  {m.rol === 'owner' ? 'Titular' : 'Encargado'}
                  {m.user_id === yo ? <span className="text-texto-2"> · vos</span> : null}
                </span>
                <span className="text-sm text-texto-2 tabular-nums">
                  Desde {new Date(m.creado_en).toLocaleDateString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-col gap-3 text-sm text-texto-2">
        <p>Esta pantalla muestra el rol de cada persona, no su nombre. Agregar o quitar encargados todavía no está disponible.</p>
        <p>
          Hoy la base aplica a los encargados los mismos permisos de administración que al titular: la regla «encargado sólo agenda y caja» aún no está
          en el servidor. Hasta corregirlo, dales acceso sólo a personas de confianza.
        </p>
      </div>
    </section>
  );
}
