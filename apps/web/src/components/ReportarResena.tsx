'use client';

import { useEffect, useId, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@tuki/core/src/backend/cliente';

const MOTIVOS = [
  'Insultos o contenido ofensivo',
  'Datos personales de alguien',
  'Publicidad o spam',
  'Dice algo falso: no jugó en este local',
  'Otro motivo',
];

const MENSAJES: Record<string, string> = {
  ya_reportado: 'Ya reportaste esta reseña.',
  resena_propia: 'No podés reportar tu propia reseña.',
  no_encontrado: 'Esta reseña ya no está disponible.',
  limite_reportes_diarios: 'Llegaste al límite de reportes de hoy. Probá mañana.',
  no_autenticado: 'Tu sesión venció. Ingresá de nuevo para reportar.',
};

function mensaje(error: unknown): string {
  const texto = typeof error === 'object' && error && 'message' in error ? String((error as { message: unknown }).message) : '';
  const clave = Object.keys(MENSAJES).find((k) => texto.includes(k));
  return clave ? MENSAJES[clave]! : 'No pudimos enviar el reporte. Probá de nuevo.';
}

/**
 * Reportar una reseña. Requiere sesión; con doble toque: el primero abre el motivo y arma el envío, el segundo lo manda.
 * El servidor valida (una vez por persona, no la propia, límite diario) y la plataforma revisa la cola.
 */
export function ReportarResena({ resenaId, volver }: { resenaId: string; volver: string }) {
  const idMotivo = useId();
  const [sesion, setSesion] = useState<boolean | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState(MOTIVOS[0]!);
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSesion(Boolean(data.session)));
  }, []);

  if (resultado?.tipo === 'ok') return <p role="status" className="text-sm text-texto-2">{resultado.texto}</p>;

  if (sesion === false) {
    return (
      <Link href={`/ingresar?volver=${encodeURIComponent(volver)}`} className="inline-flex min-h-12 w-fit items-center text-sm text-texto-2 underline underline-offset-4">
        Ingresá para reportar<span className="sr-only"> esta reseña</span>
      </Link>
    );
  }

  async function enviar() {
    setEnviando(true);
    setResultado(null);
    const { error } = await supabase.rpc('reportar', { p_tipo: 'resena', p_objeto_id: resenaId, p_motivo: motivo });
    setEnviando(false);
    if (error) {
      setResultado({ tipo: 'error', texto: mensaje(error) });
      setAbierto(false);
      return;
    }
    setResultado({ tipo: 'ok', texto: 'Recibimos tu reporte. La plataforma lo revisa y, si corresponde, oculta la reseña.' });
  }

  return (
    <div className="flex flex-col gap-2">
      {abierto ? (
        <label htmlFor={idMotivo} className="flex max-w-sm flex-col gap-1 text-sm font-semibold text-texto">
          Motivo del reporte
          <select id={idMotivo} value={motivo} onChange={(e) => setMotivo(e.target.value)} className="min-h-12 w-full rounded-sm border border-control-borde bg-superficie px-3 text-base font-normal text-texto">
            {MOTIVOS.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </label>
      ) : null}
      <button
        type="button"
        disabled={enviando || sesion === null}
        onClick={() => (abierto ? enviar() : setAbierto(true))}
        className={`inline-flex min-h-12 w-fit items-center rounded-full px-4 text-sm font-medium disabled:opacity-60 ${abierto ? 'bg-error text-fondo' : 'text-texto-2 underline underline-offset-4'}`}
      >
        {enviando ? 'Enviando…' : abierto ? 'Tocá de nuevo para reportar' : 'Reportar'}
        <span className="sr-only"> esta reseña</span>
      </button>
      {resultado?.tipo === 'error' ? <p role="alert" className="text-sm text-error">{resultado.texto}</p> : null}
    </div>
  );
}
