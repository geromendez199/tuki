'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { supabase } from '@tuki/core/src/backend/cliente';

type Perfil = {
  dni: string | null;
  nombre: string;
  apellido: string;
  telefono: string | null;
  email_contacto: string | null;
};

type Aviso = { tipo: 'ok' | 'error'; texto: string } | null;
type Estado = 'cargando' | 'sin_sesion' | 'listo' | 'error';

const boton = 'inline-flex min-h-12 items-center justify-center rounded-sm bg-marca px-6 text-base font-semibold text-sobre-marca disabled:opacity-60';
const campo = 'min-h-12 w-full rounded-sm border border-control-borde bg-superficie px-3 text-base text-texto';
const etiqueta = 'text-sm font-medium text-texto-2';
const seccion = 'flex flex-col gap-5 border-t border-linea pt-8';

const SIN_CONEXION = 'Sin conexión. Revisá tu internet y probá de nuevo.';

/** Datos de la persona con sesión. El DNI es sólo lectura; la base valida y guarda nombre, apellido, WhatsApp y email. */
export function MiPerfil() {
  const [estado, setEstado] = useState<Estado>('cargando');
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let vivo = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!vivo) return;
      if (!data.session) {
        setEstado('sin_sesion');
        return;
      }
      const { data: fila, error } = await supabase.rpc('mi_perfil');
      if (!vivo) return;
      if (error || !fila) {
        setEstado('error');
        return;
      }
      setPerfil(fila);
      setEstado('listo');
    });
    return () => {
      vivo = false;
    };
  }, [version]);

  if (estado === 'cargando') return <p role="status" className="text-base text-texto-2">Cargando tu perfil…</p>;

  if (estado === 'sin_sesion') {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-base text-texto">Tenés que ingresar para ver tu perfil.</p>
        <Link href="/ingresar" className={`${boton} w-fit`}>Ingresar</Link>
      </div>
    );
  }

  if (estado === 'error' || !perfil) {
    return (
      <div className="flex flex-col gap-4">
        <p role="alert" className="text-base text-error">No pudimos cargar tu perfil. Revisá tu conexión.</p>
        <button type="button" onClick={() => setVersion((v) => v + 1)} className={`${boton} w-fit`}>Reintentar</button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-10">
      <DatosPersonales key={`${perfil.nombre}-${perfil.apellido}-${perfil.telefono}-${perfil.email_contacto}`} perfil={perfil} onGuardado={() => setVersion((v) => v + 1)} />
      <CambiarClave />
    </div>
  );
}

function DatosPersonales({ perfil, onGuardado }: { perfil: Perfil; onGuardado: () => void }) {
  const [nombre, setNombre] = useState(perfil.nombre);
  const [apellido, setApellido] = useState(perfil.apellido);
  const [telefono, setTelefono] = useState(perfil.telefono ?? '');
  const [email, setEmail] = useState(perfil.email_contacto ?? '');
  const [aviso, setAviso] = useState<Aviso>(null);
  const [enviando, setEnviando] = useState(false);

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    setAviso(null);
    const telefonoLimpio = telefono.replace(/[\s-]/g, '');
    if (!perfil.dni) return setAviso({ tipo: 'error', texto: 'Tu cuenta no tiene DNI cargado. Escribinos para corregirlo.' });
    if (nombre.trim().length < 2 || apellido.trim().length < 2) {
      return setAviso({ tipo: 'error', texto: 'Nombre y apellido tienen que tener al menos 2 letras.' });
    }
    if (!/^\+?[0-9]{8,15}$/.test(telefonoLimpio)) {
      return setAviso({ tipo: 'error', texto: 'El WhatsApp va con código de país y sólo números. Ejemplo: +5493492123456.' });
    }
    setEnviando(true);
    try {
      const { error } = await supabase.rpc('guardar_perfil', {
        p_nombre: nombre.trim(),
        p_apellido: apellido.trim(),
        p_dni: perfil.dni,
        p_telefono: telefonoLimpio,
        p_email_contacto: email.trim() || undefined,
      });
      if (error) {
        const mensaje = error.message === 'perfil_invalido'
          ? 'Revisá los datos: nombre, apellido, WhatsApp y email.'
          : error.code === '42501' || error.message === 'no_autenticado'
            ? 'Tu sesión venció. Ingresá de nuevo.'
            : SIN_CONEXION;
        setAviso({ tipo: 'error', texto: mensaje });
        return;
      }
      setAviso({ tipo: 'ok', texto: 'Datos guardados.' });
      onGuardado();
    } catch {
      setAviso({ tipo: 'error', texto: SIN_CONEXION });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section aria-labelledby="datos-personales" className="flex flex-col gap-5">
      <h2 id="datos-personales" className="text-2xl font-bold text-texto">Mis datos</h2>
      <div className="flex flex-col gap-1">
        <span className={etiqueta}>DNI o NIE</span>
        <p className="text-base font-semibold text-texto tabular-nums">{perfil.dni ?? 'Sin cargar'}</p>
        <p className="text-sm text-texto-2">Para cambiarlo, escribinos. Es la forma en que te reconocemos al ingresar.</p>
      </div>
      <form onSubmit={guardar} className="flex flex-col gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label htmlFor="perfil-nombre" className={etiqueta}>Nombre</label>
            <input id="perfil-nombre" name="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="given-name" maxLength={80} required className={campo} />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="perfil-apellido" className={etiqueta}>Apellido</label>
            <input id="perfil-apellido" name="apellido" value={apellido} onChange={(e) => setApellido(e.target.value)} autoComplete="family-name" maxLength={80} required className={campo} />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="perfil-telefono" className={etiqueta}>WhatsApp</label>
            <input id="perfil-telefono" name="telefono" type="tel" inputMode="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} autoComplete="tel" placeholder="+5493492123456" aria-describedby="perfil-telefono-ayuda" required className={campo} />
            <p id="perfil-telefono-ayuda" className="text-sm text-texto-2">Con código de país. Lo usa el local para avisarte del turno.</p>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="perfil-email" className={etiqueta}>Email de contacto (opcional)</label>
            <input id="perfil-email" name="email" type="email" inputMode="email" spellCheck={false} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={campo} />
          </div>
        </div>
        {aviso ? <p role={aviso.tipo === 'error' ? 'alert' : 'status'} className={`text-base ${aviso.tipo === 'error' ? 'text-error' : 'text-ok'}`}>{aviso.texto}</p> : null}
        <div>
          <button type="submit" disabled={enviando} className={boton}>{enviando ? 'Guardando…' : 'Guardar datos'}</button>
        </div>
      </form>
    </section>
  );
}

function CambiarClave() {
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [repetir, setRepetir] = useState('');
  const [aviso, setAviso] = useState<Aviso>(null);
  const [enviando, setEnviando] = useState(false);

  const cambiar = async (e: FormEvent) => {
    e.preventDefault();
    setAviso(null);
    if (!/^[0-9]{6}$/.test(actual) || !/^[0-9]{6}$/.test(nueva)) {
      return setAviso({ tipo: 'error', texto: 'Las dos claves tienen que tener 6 dígitos.' });
    }
    if (nueva !== repetir) return setAviso({ tipo: 'error', texto: 'La clave nueva y la repetición no coinciden.' });
    if (nueva === actual) return setAviso({ tipo: 'error', texto: 'La clave nueva tiene que ser distinta de la actual.' });

    setEnviando(true);
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) return setAviso({ tipo: 'error', texto: 'Tu sesión venció. Ingresá de nuevo.' });

      const res = await fetch('/api/cuenta/cambiar-clave', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
        body: JSON.stringify({ actual, nueva }),
      });
      const cuerpo = (await res.json().catch(() => ({}))) as { error?: string; mensaje?: string; intentos_restantes?: number };

      if (res.ok && cuerpo && 'ok' in cuerpo) {
        setActual('');
        setNueva('');
        setRepetir('');
        setAviso({ tipo: 'ok', texto: 'Clave cambiada. La nueva es la que vas a usar la próxima vez que ingreses.' });
        return;
      }
      const texto = res.status === 401 && cuerpo.error === 'incorrecta' && typeof cuerpo.intentos_restantes === 'number'
        ? `La clave actual no es correcta. Te quedan ${cuerpo.intentos_restantes} intentos.`
        : cuerpo.mensaje ?? 'No pudimos cambiar la clave. Probá de nuevo.';
      setAviso({ tipo: 'error', texto });
    } catch {
      setAviso({ tipo: 'error', texto: SIN_CONEXION });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section aria-labelledby="cambiar-clave" className={seccion}>
      <h2 id="cambiar-clave" className="text-2xl font-bold text-texto">Cambiar clave</h2>
      <p className="max-w-prose text-base text-texto-2">La clave son 6 dígitos. Para cambiarla necesitamos la actual. Después de 6 intentos fallidos se bloquea 20 minutos.</p>
      <form onSubmit={cambiar} className="flex flex-col gap-5 sm:max-w-md">
        <div className="flex flex-col gap-2">
          <label htmlFor="clave-actual" className={etiqueta}>Clave actual</label>
          <input id="clave-actual" type="password" inputMode="numeric" autoComplete="current-password" maxLength={6} value={actual} onChange={(e) => setActual(e.target.value)} className={`${campo} tracking-[0.3em]`} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="clave-nueva" className={etiqueta}>Clave nueva</label>
          <input id="clave-nueva" type="password" inputMode="numeric" autoComplete="new-password" maxLength={6} value={nueva} onChange={(e) => setNueva(e.target.value)} className={`${campo} tracking-[0.3em]`} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="clave-repetir" className={etiqueta}>Repetí la clave nueva</label>
          <input id="clave-repetir" type="password" inputMode="numeric" autoComplete="new-password" maxLength={6} value={repetir} onChange={(e) => setRepetir(e.target.value)} className={`${campo} tracking-[0.3em]`} />
        </div>
        {aviso ? <p role={aviso.tipo === 'error' ? 'alert' : 'status'} className={`text-base ${aviso.tipo === 'error' ? 'text-error' : 'text-ok'}`}>{aviso.texto}</p> : null}
        <div>
          <button type="submit" disabled={enviando} className={boton}>{enviando ? 'Cambiando…' : 'Cambiar clave'}</button>
        </div>
      </form>
    </section>
  );
}
