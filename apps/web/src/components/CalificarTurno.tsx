'use client';

import { useEffect, useId, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { supabase } from '@tuki/core/src/backend/cliente';
import { Estrellas } from '@/components/Estrellas';

export type ResenaPropia = { puntaje: number; comentario: string | null };

type Props = {
  /** Estado de la reserva según el servidor. Solo un turno completado se puede calificar. */
  estado: string;
  /** id de la reserva, si la pantalla ya lo tiene (Mis turnos). Si no, se busca por código con la sesión de la persona. */
  bookingId?: string;
  codigo?: string;
  nombreLocal: string;
  /** Reseña ya conocida (Mis turnos la trae junto con la lista). null = todavía sin reseña. undefined = consultar acá. */
  resena?: ResenaPropia | null;
  onCalificada?: (r: ResenaPropia) => void;
};

const MENSAJES: Record<string, string> = {
  ya_calificada: 'Ya calificaste este turno.',
  turno_no_completado: 'Solo se pueden calificar los turnos completados.',
  sin_permiso: 'Solo quien reservó el turno puede calificarlo.',
  sesion_requerida: 'Tu sesión venció. Ingresá de nuevo para calificar.',
};

const campo = 'min-h-12 w-full rounded-sm border border-control-borde bg-superficie px-3 py-3 text-base text-texto';

/**
 * Calificación de un turno completado: de 1 a 5 y un comentario opcional, una sola vez.
 * Lo valida el servidor (calificar_reserva): solo la persona que reservó, solo si el turno se completó.
 */
export function CalificarTurno({ estado, bookingId, codigo, nombreLocal, resena, onCalificada }: Props) {
  const idBase = useId();
  const [fase, setFase] = useState<'cargando' | 'sin_sesion' | 'ajeno' | 'listo'>('cargando');
  const [id, setId] = useState<string | null>(bookingId ?? null);
  const [propia, setPropia] = useState<ResenaPropia | null | undefined>(resena);
  const [puntaje, setPuntaje] = useState(0);
  const [comentario, setComentario] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    let vivo = true;
    (async () => {
      const { data: sesion } = await supabase.auth.getSession();
      const uid = sesion.session?.user.id;
      if (!vivo) return;
      if (!uid) {
        setFase('sin_sesion');
        return;
      }
      let reservaId = bookingId ?? null;
      if (!reservaId && codigo) {
        // RLS: solo devuelve la reserva si es de la persona (o de un local que integra). Se exige que sea suya.
        const { data } = await supabase.from('bookings').select('id, customer_id').eq('codigo', codigo.toUpperCase()).maybeSingle();
        if (!vivo) return;
        if (!data || data.customer_id !== uid) {
          setFase('ajeno');
          return;
        }
        reservaId = data.id;
      }
      if (!reservaId) {
        setFase('ajeno');
        return;
      }
      setId(reservaId);
      if (resena === undefined) {
        const { data } = await supabase.from('reviews').select('puntaje, comentario').eq('booking_id', reservaId).eq('customer_id', uid).maybeSingle();
        if (!vivo) return;
        setPropia(data ? { puntaje: data.puntaje, comentario: data.comentario } : null);
      }
      setFase('listo');
    })().catch(() => {
      if (vivo) setFase('ajeno');
    });
    return () => {
      vivo = false;
    };
  }, [bookingId, codigo, resena]);

  if (fase === 'cargando' || fase === 'ajeno') return null;

  if (fase === 'sin_sesion') {
    if (estado !== 'completed' || !codigo) return null;
    return (
      <section aria-labelledby={`${idBase}-t`} className="flex flex-col gap-3 border-t border-linea pt-6">
        <h2 id={`${idBase}-t`} className="text-2xl font-bold text-texto">¿Cómo estuvo el turno?</h2>
        <p className="text-base text-texto-2">Si reservaste con tu cuenta, ingresá para dejar tu reseña de {nombreLocal}.</p>
        <Link href={`/ingresar?volver=${encodeURIComponent(`/reserva/${codigo}`)}`} className="inline-flex min-h-12 w-fit items-center rounded-sm border border-control-borde px-5 text-base font-semibold text-texto hover:bg-marca-suave">
          Ingresar con mi DNI
        </Link>
      </section>
    );
  }

  if (propia) {
    return (
      <section aria-labelledby={`${idBase}-t`} className="flex flex-col gap-2 border-t border-linea pt-6">
        <h2 id={`${idBase}-t`} className="text-xl font-bold text-texto">Tu reseña</h2>
        <p className="flex items-center gap-3 text-base text-texto">
          <Estrellas puntaje={propia.puntaje} />
          <span className="font-semibold">{propia.puntaje} de 5</span>
        </p>
        {propia.comentario ? <p className="max-w-prose text-base text-texto">{propia.comentario}</p> : null}
        <p className="text-sm text-texto-2">Ya la calificaste: se puede una sola vez por turno.</p>
      </section>
    );
  }

  if (estado !== 'completed' || !id) return null;

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (enviando) return;
    if (puntaje < 1) {
      setError('Elegí un puntaje de 1 a 5.');
      return;
    }
    if (comentario.length > 500) {
      setError('El comentario puede tener hasta 500 caracteres.');
      return;
    }
    setError(null);
    setEnviando(true);
    const { error: fallo } = await supabase.rpc('calificar_reserva', { p_booking_id: id, p_puntaje: puntaje, p_comentario: comentario.trim() || undefined });
    setEnviando(false);
    if (fallo) {
      const clave = Object.keys(MENSAJES).find((k) => (fallo.message ?? '').includes(k));
      if (clave === 'ya_calificada') setPropia({ puntaje, comentario: comentario.trim() || null });
      setError(clave ? MENSAJES[clave] : 'No pudimos guardar tu reseña. Probá de nuevo.');
      return;
    }
    const nueva = { puntaje, comentario: comentario.trim() || null };
    setPropia(nueva);
    onCalificada?.(nueva);
  };

  return (
    <section aria-labelledby={`${idBase}-t`} className="flex flex-col gap-4 border-t border-linea pt-6">
      <h2 id={`${idBase}-t`} className="text-xl font-bold text-texto">¿Cómo estuvo el turno en {nombreLocal}?</h2>
      <form onSubmit={enviar} noValidate aria-busy={enviando} className="flex flex-col gap-4">
        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-semibold text-texto">Tu puntaje</legend>
          <div className="flex flex-wrap gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className={`inline-flex min-h-12 min-w-12 cursor-pointer items-center justify-center gap-1 rounded-sm border px-3 text-base font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-marca ${puntaje === n ? 'border-marca bg-marca-suave text-marca' : 'border-control-borde text-texto'}`}>
                <input type="radio" name={`${idBase}-puntaje`} value={n} checked={puntaje === n} onChange={() => setPuntaje(n)} className="sr-only" />
                <span aria-hidden="true">{n}</span>
                <span className="sr-only">{n} de 5</span>
              </label>
            ))}
          </div>
          <p className="text-sm text-texto-2">1 es muy mala y 5 es excelente.</p>
        </fieldset>
        <div className="flex flex-col gap-2">
          <label htmlFor={`${idBase}-c`} className="text-sm font-semibold text-texto">Comentario (opcional)</label>
          <textarea id={`${idBase}-c`} value={comentario} onChange={(e) => setComentario(e.target.value)} rows={3} maxLength={500} className={campo} />
          <p className="text-sm text-texto-2">Lo ve cualquiera en la página del local, con tu nombre y la inicial del apellido. {comentario.length}/500</p>
        </div>
        {error ? <p role="alert" className="text-sm text-error">{error}</p> : null}
        <button type="submit" disabled={enviando} className="inline-flex min-h-12 w-fit items-center justify-center rounded-sm bg-marca px-6 text-base font-semibold text-sobre-marca hover:bg-marca/90 active:bg-marca/80 disabled:opacity-60">
          {enviando ? 'Enviando…' : 'Enviar reseña'}
        </button>
      </form>
    </section>
  );
}
