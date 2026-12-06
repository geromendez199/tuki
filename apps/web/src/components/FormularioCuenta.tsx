'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useState, type FormEvent } from 'react';
import { supabase } from '@tuki/core/src/backend/cliente';

type Modo = 'ingresar' | 'registrarse';
type Respuesta = { sesion?: { access_token: string; refresh_token: string }; mensaje?: string; error?: string; minutos?: number; intentos_restantes?: number };

const CAMPO = 'mt-2 block min-h-12 w-full rounded-sm border border-control-borde bg-superficie px-3 text-base text-texto placeholder:text-texto-2 focus:border-marca focus:outline-none focus-visible:ring-2 focus-visible:ring-marca disabled:opacity-60';

export function FormularioCuenta({ modo }: { modo: Modo }) {
  const router = useRouter();
  const id = useId();
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const datos = Object.fromEntries(new FormData(evento.currentTarget).entries());
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch(modo === 'ingresar' ? '/api/cuenta/ingresar' : '/api/cuenta/registrarse', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(datos),
      });
      const cuerpo = (await res.json().catch(() => ({}))) as Respuesta;
      if (!res.ok || !cuerpo.sesion) {
        setError(cuerpo.mensaje ?? 'No pudimos completar la operación. Probá de nuevo.');
        setEnviando(false);
        return;
      }
      const { error: errorSesion } = await supabase.auth.setSession({
        access_token: cuerpo.sesion.access_token,
        refresh_token: cuerpo.sesion.refresh_token,
      });
      if (errorSesion) {
        setError('No pudimos guardar tu sesión en este navegador. Probá de nuevo.');
        setEnviando(false);
        return;
      }
      router.replace('/');
      router.refresh();
    } catch {
      setError('Sin conexión. Revisá tu red y probá de nuevo.');
      setEnviando(false);
    }
  }

  const titulo = modo === 'ingresar' ? 'Ingresar con tu DNI' : 'Crear cuenta';
  const boton = modo === 'ingresar' ? 'Ingresar' : 'Crear cuenta';
  const cargando = modo === 'ingresar' ? 'Ingresando…' : 'Creando cuenta…';

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-8 px-4 py-12 sm:px-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-texto">{titulo}</h1>
        <p className="text-base text-texto-2">
          {modo === 'ingresar'
            ? 'Usá el DNI y la clave de 6 dígitos que elegiste.'
            : 'Necesitamos tu nombre y tu DNI para confirmar tus turnos. La clave de 6 dígitos es sólo para tu cuenta.'}
        </p>
      </header>

      <form onSubmit={enviar} noValidate className="flex flex-col gap-6" aria-describedby={error ? `${id}-error` : undefined}>
        {modo === 'registrarse' ? (
          <>
            <div>
              <label htmlFor={`${id}-nombre`} className="text-base font-semibold text-texto">Nombre</label>
              <input id={`${id}-nombre`} name="nombre" required autoComplete="given-name" maxLength={60} disabled={enviando} className={CAMPO} />
            </div>
            <div>
              <label htmlFor={`${id}-apellido`} className="text-base font-semibold text-texto">Apellido</label>
              <input id={`${id}-apellido`} name="apellido" required autoComplete="family-name" maxLength={60} disabled={enviando} className={CAMPO} />
            </div>
          </>
        ) : null}
        <div>
          <label htmlFor={`${id}-dni`} className="text-base font-semibold text-texto">DNI</label>
          <input id={`${id}-dni`} name="dni" required inputMode="numeric" autoComplete="username" maxLength={10} disabled={enviando} className={CAMPO} />
        </div>
        <div>
          <label htmlFor={`${id}-clave`} className="text-base font-semibold text-texto">Clave de 6 dígitos</label>
          <input
            id={`${id}-clave`}
            name="clave"
            required
            type="password"
            inputMode="numeric"
            autoComplete={modo === 'ingresar' ? 'current-password' : 'new-password'}
            pattern="[0-9]{6}"
            maxLength={6}
            disabled={enviando}
            className={CAMPO}
          />
        </div>

        {error ? (
          <p id={`${id}-error`} role="alert" className="rounded-sm border border-error p-4 text-base text-error">{error}</p>
        ) : null}

        <button
          type="submit"
          disabled={enviando}
          aria-busy={enviando}
          className="inline-flex min-h-12 items-center justify-center rounded-sm bg-acento px-6 text-base font-semibold text-sobre-acento hover:bg-acento/90 active:bg-acento/80 disabled:opacity-60"
        >
          {enviando ? cargando : boton}
        </button>
      </form>

      <p className="text-base text-texto-2">
        {modo === 'ingresar' ? (
          <>¿No tenés cuenta? <Link href="/registro" className="font-semibold text-texto underline underline-offset-4">Crear cuenta</Link></>
        ) : (
          <>¿Ya tenés cuenta? <Link href="/ingresar" className="font-semibold text-texto underline underline-offset-4">Ingresar</Link></>
        )}
      </p>
    </main>
  );
}
