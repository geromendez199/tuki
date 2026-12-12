'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BOTON_PRIMARIO, CAMPO, ETIQUETA } from './datos';
import { crearLocal, haySesion } from '@/lib/api/panel';
import { BuscadorDireccion, DIRECCION_VACIA, type ValorDireccion } from './BuscadorDireccion';
import { ErrorPanel } from '@/types/panel';
import { EsqueletoFilas } from '@/components/ui/Esqueleto';
import { EstadoError } from '@/components/ui/EstadoError';

const SECCION = 'flex flex-col gap-6';

/** Convierte un nombre en identificador de URL: sin acentos, minúsculas, guiones. */
export const aSlug = (texto: string): string =>
  texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

/** Alta de local: crea el local en pendiente con la persona como titular. Se publica después desde "Mi local". */
export function AltaLocal() {
  const router = useRouter();
  const [version, setVersion] = useState(0);
  const [sesion, setSesion] = useState<'comprobando' | 'si' | 'no' | 'error'>('comprobando');
  const [nombre, setNombre] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEditado, setSlugEditado] = useState(false);
  const [direccion, setDireccion] = useState<ValorDireccion>(DIRECCION_VACIA);
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    haySesion()
      .then((hay) => {
        if (vigente) setSesion(hay ? 'si' : 'no');
      })
      .catch(() => {
        if (vigente) setSesion('error');
      });
    return () => {
      vigente = false;
    };
  }, [version]);

  const slugFinal = slugEditado ? slug : aSlug(nombre);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    setAviso(null);
    if (!direccion.ciudad || !direccion.provincia) {
      setAviso('Elegí tu dirección de la lista de sugerencias. Si no aparece, tocá "cargarla a mano" y completá ciudad y provincia.');
      return;
    }
    setEnviando(true);
    try {
      await crearLocal({
        nombre,
        slug: slugFinal,
        direccion: direccion.direccion,
        ciudad: direccion.ciudad,
        provincia: direccion.provincia,
        latitud: direccion.latitud,
        longitud: direccion.longitud,
        whatsapp: String(d.get('whatsapp') ?? ''),
      });
      router.push('/panel/local');
    } catch (err) {
      setAviso(err instanceof ErrorPanel ? err.message : 'No pudimos crear el local. Probá de nuevo.');
      setEnviando(false);
    }
  }

  if (sesion === 'comprobando') {
    return (
      <div className={SECCION} aria-busy="true">
        <EsqueletoFilas filas={4} />
      </div>
    );
  }

  if (sesion === 'error') {
    return (
      <EstadoError
        mensaje="No pudimos verificar tu sesión."
        onReintentar={() => {
          setSesion('comprobando');
          setVersion((v) => v + 1);
        }}
      />
    );
  }

  if (sesion === 'no') {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-5 py-16 text-center">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-texto">Ingresá para registrar tu local.</h1>
          <p className="text-base text-texto-2">Así sabemos quién administra el local y a quién le mostramos el panel. Si es tu primera vez, creá tu cuenta de dueño con tu DNI y una clave de 6 dígitos.</p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Link
            href="/registro?volver=%2Fregistrar-local"
            className="inline-flex min-h-12 items-center justify-center rounded-full bg-marca px-6 text-base font-semibold text-sobre-marca transition-[transform,background-color] duration-300 hover:bg-marca/90 active:scale-[0.98]"
          >
            Crear cuenta de dueño
          </Link>
          <Link
            href="/ingresar?volver=%2Fregistrar-local"
            className="inline-flex min-h-12 items-center justify-center rounded-full border border-control-borde px-6 text-base font-semibold text-texto transition-colors duration-300 hover:bg-marca-suave"
          >
            Ya tengo cuenta, ingresar
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} aria-busy={enviando} aria-labelledby="alta-titulo" className={SECCION}>
      <div className="flex flex-col gap-2">
        <h1 id="alta-titulo" className="text-2xl font-semibold tracking-tight text-texto">Registrar mi local</h1>
        <p className="text-base text-texto-2">
          Lo creamos oculto. Después cargás las canchas y los horarios en Mi local, y lo publicás cuando esté listo.
        </p>
      </div>

      {aviso ? <p role="alert" className="rounded-2xl bg-error-suave px-4 py-3 text-base text-error">{aviso}</p> : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-2 sm:col-span-2">
          <label htmlFor="alta-nombre" className={ETIQUETA}>Nombre del local</label>
          <input
            id="alta-nombre"
            name="nombre"
            required
            minLength={2}
            maxLength={80}
            autoComplete="organization"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            className={CAMPO}
          />
        </div>

        <div className="flex flex-col gap-2 sm:col-span-2">
          <label htmlFor="alta-slug" className={ETIQUETA}>Dirección de tu página</label>
          <input
            id="alta-slug"
            name="slug"
            required
            minLength={3}
            maxLength={60}
            value={slugFinal}
            onChange={(e) => {
              setSlugEditado(true);
              setSlug(aSlug(e.target.value));
            }}
            aria-describedby="alta-slug-ayuda"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            className={CAMPO}
          />
          <span id="alta-slug-ayuda" className="text-sm text-texto-2">Solo letras sin acento, números y guiones. Se arma sola con el nombre.</span>
        </div>

        <BuscadorDireccion valor={direccion} onChange={setDireccion} />

        <div className="flex flex-col gap-2 sm:col-span-2">
          <label htmlFor="alta-whatsapp" className={ETIQUETA}>WhatsApp del local (opcional)</label>
          <input
            id="alta-whatsapp"
            name="whatsapp"
            type="tel"
            inputMode="tel"
            placeholder="+549 3492 123456"
            aria-describedby="alta-wa-ayuda"
            className={CAMPO}
          />
          <span id="alta-wa-ayuda" className="text-sm text-texto-2">Empieza con +549, seguido del código de área y el número.</span>
        </div>
      </div>

      <div className="flex justify-end">
        <button type="submit" disabled={enviando} className={BOTON_PRIMARIO}>{enviando ? 'Registrando…' : 'Registrar local'}</button>
      </div>
    </form>
  );
}
