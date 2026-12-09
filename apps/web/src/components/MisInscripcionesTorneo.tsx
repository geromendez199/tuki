'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@tuki/core/src/backend/cliente';

type Inscripcion = { id: string; equipo: string; estado: 'pendiente' | 'confirmada' };

const MENSAJES: Record<string, string> = {
  inscripcion_no_cancelable: 'Esa inscripción ya estaba cancelada.',
  torneo_iniciado: 'El torneo ya empezó: para cancelar escribile al local.',
  torneo_no_cancelable: 'El torneo ya terminó.',
  permiso_denegado: 'No podés cancelar esa inscripción.',
  no_autenticado: 'Tu sesión venció. Iniciá sesión de nuevo.',
};

function mensaje(error: unknown): string {
  const texto = typeof error === 'object' && error && 'message' in error ? String((error as { message: unknown }).message) : '';
  const clave = Object.keys(MENSAJES).find((k) => texto.includes(k));
  return clave ? MENSAJES[clave]! : 'No pudimos cancelar la inscripción. Probá de nuevo.';
}

/**
 * Los equipos que esta persona tiene inscriptos en el torneo, con la opción de cancelar (doble toque).
 * Cancelar libera el cupo: lo hace el servidor. Sin sesión no muestra nada.
 */
export function MisInscripcionesTorneo({ torneoId }: { torneoId: string }) {
  const router = useRouter();
  const [lista, setLista] = useState<Inscripcion[]>([]);
  const [armada, setArmada] = useState<string | null>(null);
  const [cancelando, setCancelando] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  const cargar = useCallback(async () => {
    const { data: sesion } = await supabase.auth.getSession();
    if (!sesion.session) {
      setLista([]);
      return;
    }
    const { data, error } = await supabase.rpc('mis_inscripciones_torneo', { p_torneo_id: torneoId });
    if (error) return;
    setLista((data ?? []).map((i) => ({ id: i.id, equipo: i.equipo_nombre, estado: i.estado as Inscripcion['estado'] })));
  }, [torneoId]);

  useEffect(() => {
    // Primera carga y recarga cuando esta misma página inscribe un equipo (evento de InscribirEquipo).
    const alCargar = () => {
      cargar().catch(() => undefined);
    };
    const t = window.setTimeout(alCargar, 0);
    window.addEventListener('tuki:inscripcion', alCargar);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('tuki:inscripcion', alCargar);
    };
  }, [cargar]);

  async function cancelar(i: Inscripcion) {
    setCancelando(i.id);
    setAviso(null);
    const { error } = await supabase.rpc('cancelar_inscripcion', { p_inscripcion_id: i.id });
    setCancelando(null);
    setArmada(null);
    if (error) {
      setAviso({ tipo: 'error', texto: mensaje(error) });
      await cargar();
      return;
    }
    setAviso({ tipo: 'ok', texto: `Cancelaste la inscripción de ${i.equipo}. El cupo quedó libre.` });
    await cargar();
    router.refresh();
  }

  if (lista.length === 0 && !aviso) return null;

  return (
    <div className="flex flex-col gap-3 border-t border-linea pt-4">
      {lista.length > 0 ? <h3 className="text-lg font-semibold text-texto">Tus equipos inscriptos</h3> : null}
      <ul className="flex flex-col divide-y divide-linea">
        {lista.map((i) => (
          <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <p className="text-base text-texto">
              <span className="font-semibold">{i.equipo}</span>
              <span className="text-texto-2"> · {i.estado === 'confirmada' ? 'Confirmada por el local' : 'Pendiente de confirmación'}</span>
            </p>
            {armada === i.id ? (
              <button type="button" disabled={cancelando !== null} onClick={() => cancelar(i)} className="inline-flex min-h-12 items-center justify-center rounded-full bg-error px-6 text-base font-semibold text-fondo disabled:opacity-60">
                {cancelando === i.id ? 'Cancelando…' : 'Tocá de nuevo para cancelar'}<span className="sr-only"> la inscripción de {i.equipo}. Libera el cupo y no se puede deshacer.</span>
              </button>
            ) : (
              <button type="button" disabled={cancelando !== null} onClick={() => setArmada(i.id)} className="inline-flex min-h-12 items-center justify-center rounded-full border border-control-borde px-6 text-base font-semibold text-texto disabled:opacity-60">
                Cancelar inscripción<span className="sr-only"> de {i.equipo}</span>
              </button>
            )}
          </li>
        ))}
      </ul>
      {aviso ? <p role={aviso.tipo === 'error' ? 'alert' : 'status'} className={`text-base ${aviso.tipo === 'error' ? 'text-error' : 'text-texto'}`}>{aviso.texto}</p> : null}
    </div>
  );
}
