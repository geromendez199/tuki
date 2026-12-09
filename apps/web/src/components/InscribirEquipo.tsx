'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@tuki/core/src/backend/cliente';

const MENSAJES: Record<string, string> = {
  torneo_no_disponible: 'Este torneo ya no acepta inscripciones.',
  inscripciones_cerradas: 'Las inscripciones ya cerraron.',
  torneo_completo: 'No quedan cupos en este torneo.',
  equipo_repetido: 'Ya hay un equipo inscripto con ese nombre.',
  no_autenticado: 'Tu sesión venció. Iniciá sesión de nuevo.',
  whatsapp_invalido: 'El WhatsApp tiene que ser de Argentina (+54 9…) o de España (+34…), con código de área.',
  equipo_invalido: 'El nombre del equipo tiene entre 2 y 60 caracteres.',
};

function mensaje(error: unknown): string {
  const texto = typeof error === 'object' && error && 'message' in error ? String((error as { message: unknown }).message) : '';
  const clave = Object.keys(MENSAJES).find((k) => texto.includes(k));
  return clave ? MENSAJES[clave] : 'No pudimos inscribir el equipo. Probá de nuevo.';
}

/** Inscripción de un equipo a un torneo abierto. Requiere sesión; el servidor valida cupos, plazo y repetidos. */
export function InscribirEquipo({ torneoId }: { torneoId: string }) {
  const router = useRouter();
  const [estado, setEstado] = useState<'cargando' | 'sin_sesion' | 'con_sesion'>('cargando');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inscripto, setInscripto] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setEstado(data.session ? 'con_sesion' : 'sin_sesion'));
  }, []);

  if (estado === 'cargando') return <p role="status" className="text-base text-texto-2">Revisando tu sesión…</p>;
  if (estado === 'sin_sesion') {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-base text-texto-2">Para inscribir un equipo necesitás iniciar sesión con tu DNI.</p>
        <Link
          href={`/ingresar?volver=${encodeURIComponent(`/torneos/${torneoId}`)}`}
          className="inline-flex min-h-12 w-fit items-center justify-center rounded-sm bg-marca px-5 text-base font-semibold text-sobre-marca hover:bg-marca/90 active:bg-marca/80"
        >
          Iniciar sesión
        </Link>
      </div>
    );
  }

  async function inscribir(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    const equipo = String(d.get('equipo') ?? '').trim();
    const whatsapp = String(d.get('whatsapp') ?? '').trim();
    if (equipo.length < 2) {
      setError('Escribí el nombre del equipo.');
      return;
    }
    if (!/^\+?[0-9 ()-]{8,20}$/.test(whatsapp)) {
      setError('Escribí un WhatsApp válido, con código de área.');
      return;
    }
    setEnviando(true);
    setError(null);
    const { error: fallo } = await supabase.rpc('inscribir_equipo', { p_torneo_id: torneoId, p_equipo: equipo, p_whatsapp: whatsapp });
    setEnviando(false);
    if (fallo) {
      setError(mensaje(fallo));
      return;
    }
    form.reset();
    setInscripto(true);
    window.dispatchEvent(new Event('tuki:inscripcion'));
    router.refresh();
  }

  return (
    <form onSubmit={inscribir} aria-label="Inscribir un equipo" className="flex flex-col gap-4">
      <label className="flex flex-col gap-2 text-sm font-semibold text-texto">
        Nombre del equipo
        <input name="equipo" required minLength={2} maxLength={60} className="min-h-12 w-full rounded-sm border border-control-borde bg-superficie px-3 text-base font-normal text-texto" />
      </label>
      <label className="flex flex-col gap-2 text-sm font-semibold text-texto">
        WhatsApp de contacto
        <input name="whatsapp" type="tel" required autoComplete="tel" placeholder="+54 9 3492 …" className="min-h-12 w-full rounded-sm border border-control-borde bg-superficie px-3 text-base font-normal text-texto" />
      </label>
      <button type="submit" disabled={enviando} className="inline-flex min-h-12 w-fit items-center justify-center rounded-sm bg-marca px-5 text-base font-semibold text-sobre-marca hover:bg-marca/90 active:bg-marca/80 disabled:opacity-60">
        {enviando ? 'Inscribiendo…' : 'Inscribir equipo'}
      </button>
      {inscripto ? <p role="status" className="text-base text-texto">Equipo inscripto. El local confirma por WhatsApp.</p> : null}
      {error ? <p role="alert" className="text-base text-error">{error}</p> : null}
    </form>
  );
}
