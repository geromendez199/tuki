'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '@tuki/core/src/backend/cliente';
import { BOTON_PRIMARIO, CAMPO, ETIQUETA } from '@/components/panel/datos';
import { buscarPersonaPorEmail, buscarPersonas, localesDePersona, mensajeAdmin, type FilaLocalDePersona, type FilaPersona } from '@/lib/api/admin';
import { generarClaveTemporal } from '@/lib/admin-clave';
import { Aviso, BOTON_ACCION, SECCION, TITULO_SECCION, Vacio } from './comun';

type Persona = Pick<FilaPersona, 'id' | 'nombre' | 'apellido' | 'dni'> & { rol?: string };
type Mensaje = { tipo: 'ok' | 'error'; texto: string } | null;

export function Usuarios() {
  const [seleccion, setSeleccion] = useState<Persona | null>(null);

  return (
    <div className={SECCION}>
      <h2 className={TITULO_SECCION}>Usuarios y soporte</h2>
      <BuscarPorDni onElegir={setSeleccion} seleccionId={seleccion?.id ?? null} />
      <BuscarPorEmail onElegir={setSeleccion} seleccionId={seleccion?.id ?? null} />
      {seleccion ? <FichaPersona key={seleccion.id} persona={seleccion} /> : null}
    </div>
  );
}

function BuscarPorDni({ onElegir, seleccionId }: { onElegir: (p: Persona) => void; seleccionId: string | null }) {
  const [texto, setTexto] = useState('');
  const [resultados, setResultados] = useState<Persona[] | null>(null);
  const [aviso, setAviso] = useState<Mensaje>(null);
  const [buscando, setBuscando] = useState(false);

  const buscar = async (e: FormEvent) => {
    e.preventDefault();
    setBuscando(true);
    setAviso(null);
    try {
      const filas = await buscarPersonas(texto.trim());
      setResultados(filas);
    } catch (err) {
      setAviso({ tipo: 'error', texto: mensajeAdmin(err) });
    } finally {
      setBuscando(false);
    }
  };

  return (
    <section aria-labelledby="buscar-dni" className="flex flex-col gap-3">
      <h3 id="buscar-dni" className="text-base font-semibold text-texto">Buscar por DNI o NIE, nombre o apellido</h3>
      <form onSubmit={buscar} role="search" className="flex gap-2">
        <label htmlFor="buscar-persona" className="sr-only">DNI, nombre o apellido</label>
        <input id="buscar-persona" type="search" value={texto} onChange={(e) => setTexto(e.target.value)} className={CAMPO} />
        <button type="submit" disabled={buscando} className={BOTON_ACCION}>Buscar</button>
      </form>
      {aviso ? <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso> : null}
      {resultados && resultados.length === 0 ? <Vacio>No encontramos personas con esos datos.</Vacio> : null}
      {resultados && resultados.length > 0 ? (
        <ul className="flex flex-col divide-y divide-linea border-y border-linea">
          {resultados.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => onElegir(p)}
                aria-current={seleccionId === p.id ? 'true' : undefined}
                className="flex w-full min-h-12 items-center justify-between py-3 text-left hover:bg-marca-suave"
              >
                <span className="text-base text-texto">{p.nombre} {p.apellido}</span>
                <span className="text-sm text-texto-2">DNI {p.dni}{p.rol && p.rol !== 'cliente' ? ` · ${p.rol}` : ''}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function BuscarPorEmail({ onElegir, seleccionId }: { onElegir: (p: Persona) => void; seleccionId: string | null }) {
  const [email, setEmail] = useState('');
  const [resultados, setResultados] = useState<Persona[] | null>(null);
  const [aviso, setAviso] = useState<Mensaje>(null);

  const buscar = async (e: FormEvent) => {
    e.preventDefault();
    setAviso(null);
    try {
      setResultados(await buscarPersonaPorEmail(email.trim()));
    } catch (err) {
      setAviso({ tipo: 'error', texto: mensajeAdmin(err) });
    }
  };

  return (
    <section aria-labelledby="buscar-email" className="flex flex-col gap-3">
      <h3 id="buscar-email" className="text-base font-semibold text-texto">Buscar por email</h3>
      <form onSubmit={buscar} role="search" className="flex gap-2">
        <label htmlFor="buscar-email-input" className={`${ETIQUETA} sr-only`}>Email</label>
        <input id="buscar-email-input" type="email" name="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" spellCheck={false} className={CAMPO} />
        <button type="submit" className={BOTON_ACCION}>Buscar</button>
      </form>
      {aviso ? <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso> : null}
      {resultados && resultados.length === 0 ? <Vacio>No hay una cuenta con ese email.</Vacio> : null}
      {resultados && resultados.length > 0 ? (
        <ul className="flex flex-col divide-y divide-linea border-y border-linea">
          {resultados.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => onElegir(p)}
                aria-current={seleccionId === p.id ? 'true' : undefined}
                className="flex w-full min-h-12 items-center justify-between py-3 text-left hover:bg-marca-suave"
              >
                <span className="text-base text-texto">{p.nombre} {p.apellido}</span>
                <span className="text-sm text-texto-2">DNI {p.dni}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function FichaPersona({ persona }: { persona: Persona }) {
  const [locales, setLocales] = useState<FilaLocalDePersona[] | null>(null);
  const [cargandoLocales, setCargandoLocales] = useState(true);
  const [errorLocales, setErrorLocales] = useState<string | null>(null);
  const [aviso, setAviso] = useState<Mensaje>(null);
  const [clave, setClave] = useState<string | null>(null);
  const [generando, setGenerando] = useState(false);

  // Carga los locales al abrir la ficha. La ficha se recrea con key al elegir otra persona.
  useEffect(() => {
    let vigente = true;
    localesDePersona(persona.id)
      .then((filas) => {
        if (vigente) setLocales(filas);
      })
      .catch((e: unknown) => {
        if (vigente) setErrorLocales(mensajeAdmin(e));
      })
      .finally(() => {
        if (vigente) setCargandoLocales(false);
      });
    return () => {
      vigente = false;
    };
  }, [persona.id]);

  const generar = async () => {
    setGenerando(true);
    setAviso(null);
    setClave(null);
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) {
        setAviso({ tipo: 'error', texto: 'Tu sesión venció. Ingresá de nuevo.' });
        return;
      }
      const resultado = await generarClaveTemporal(token, persona.id);
      if (resultado.ok) {
        setClave(resultado.clave);
        setAviso({ tipo: 'ok', texto: 'Clave temporal generada. Quedó registrada en la auditoría.' });
      } else {
        setAviso({ tipo: 'error', texto: resultado.mensaje });
      }
    } catch (err) {
      setAviso({ tipo: 'error', texto: mensajeAdmin(err) });
    } finally {
      setGenerando(false);
    }
  };

  return (
    <section aria-labelledby="ficha-persona" className="flex flex-col gap-5 border-t border-linea pt-6">
      <div className="flex flex-col gap-1">
        <h3 id="ficha-persona" className="text-base font-semibold text-texto">{persona.nombre} {persona.apellido}</h3>
        <p className="text-sm text-texto-2">DNI {persona.dni}</p>
      </div>

      <div className="flex flex-col gap-2">
        <h4 className="text-base font-semibold text-texto">Locales que administra</h4>
        {cargandoLocales ? <p role="status" className="text-base text-texto-2">Cargando locales…</p> : null}
        {errorLocales ? <p role="alert" className="text-base text-error">{errorLocales}</p> : null}
        {locales && locales.length === 0 ? <Vacio>Esta persona no administra ningún local.</Vacio> : null}
        {locales && locales.length > 0 ? (
          <ul className="flex flex-col divide-y divide-linea border-y border-linea">
            {locales.map((l) => (
              <li key={l.venue_id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-base text-texto">{l.nombre}</span>
                <span className="text-sm text-texto-2">
                  {l.rol === 'owner' ? 'Titular' : 'Encargado'} · {l.estado} ·{' '}
                  <a href={`/v/${l.slug}`} className="text-marca underline underline-offset-4">Ver ficha pública</a>
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="flex flex-col gap-3">
        <h4 className="text-base font-semibold text-texto">Blanquear clave (6 dígitos)</h4>
        <p className="text-sm text-texto-2">
          Sirve cuando la persona olvidó su clave. Le generamos una clave temporal de 6 dígitos para que entre con su DNI.
          Se muestra una sola vez: anotala o entregala en persona. Si la perdés, generá otra. Todavía no la obliga a cambiarla al ingresar.
        </p>
        <div>
          <button type="button" onClick={generar} disabled={generando} className={BOTON_PRIMARIO}>
            {generando ? 'Generando…' : 'Generar clave temporal (6 dígitos)'}
          </button>
        </div>
        {clave ? (
          <div className="flex flex-col gap-2 rounded-sm border border-linea p-4">
            <p className="text-sm text-texto-2">Clave temporal (entregála en persona; no vuelve a mostrarse)</p>
            <p className="font-mono text-2xl font-semibold tracking-[0.3em] text-texto" aria-label={`Clave temporal: ${clave.split('').join(' ')}`}>
              {clave}
            </p>
          </div>
        ) : null}
        {aviso ? <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso> : null}
      </div>
    </section>
  );
}
