'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { supabase } from '@tuki/core/src/backend/cliente';
import { AMENITIES } from '@/lib/publico';

type Categoria = { id: string; nombre: string };
type Local = { venue_id: string; slug: string; nombre: string; estado: string; rol: string };
type Ficha = {
  id: string;
  nombre: string;
  direccion: string;
  barrio: string | null;
  referencia_acceso: string | null;
  whatsapp: string | null;
  pausado_whatsapp: boolean;
  latitud: number | null;
  longitud: number | null;
  descripcion: string | null;
  amenities: Record<string, boolean>;
  logo_path: string | null;
  logo_estado: string;
  cities: { moneda: string } | null;
};
type Foto = { id: string; path: string; orden: number; estado: string };
type Recurso = {
  id: string;
  nombre: string;
  category_id: string;
  precio_base_centavos: number | string;
  duracion_minutos: number;
  techada: boolean;
  superficie: string | null;
  activo: boolean;
};

const ESTADO_FOTO: Record<string, string> = { pendiente: 'Pendiente de revisión', aprobada: 'Publicada', oculta: 'Oculta' };
const ESTADO_LOGO: Record<string, string> = { pendiente: 'Pendiente de revisión', aprobado: 'Publicado', rechazado: 'Rechazado' };
const MENSAJES: Record<string, string> = {
  permiso_denegado: 'No tenés permiso para cambiar este local.',
  sin_permiso: 'No tenés permiso para cambiar este local.',
  whatsapp_invalido: 'El WhatsApp tiene que ser +549, código de área y número, sin el 15.',
  amenities_invalidas: 'Hay un servicio que no reconocemos. Recargá la página.',
  archivo_invalido: 'El archivo no es válido. Revisá el formato y el tamaño.',
  archivo_no_encontrado: 'No llegó el archivo. Probá de nuevo.',
  ruta_invalida: 'La carpeta del archivo no corresponde a este local.',
  recurso_no_encontrado: 'Esa cancha ya no existe.',
  no_autenticado: 'Tu sesión venció. Iniciá sesión de nuevo.',
};

function mensaje(error: unknown): string {
  const texto = typeof error === 'object' && error && 'message' in error ? String((error as { message: unknown }).message) : '';
  const clave = Object.keys(MENSAJES).find((k) => texto.includes(k));
  return clave ? MENSAJES[clave] : 'No pudimos guardar. Probá de nuevo.';
}

const boton = 'inline-flex min-h-12 items-center justify-center rounded-sm px-5 text-base font-semibold disabled:opacity-60';
const primario = `${boton} bg-marca text-sobre-marca hover:bg-marca/90 active:bg-marca/80`;
const secundario = `${boton} border border-control-borde text-texto hover:bg-marca-suave active:bg-marca-suave`;
const campo = 'min-h-12 w-full rounded-sm border border-control-borde bg-superficie px-3 text-base text-texto';
const etiqueta = 'flex flex-col gap-2 text-sm font-semibold text-texto';
const seccion = 'flex flex-col gap-4 rounded-sm border border-linea bg-superficie p-5';

function Aviso({ tipo, texto }: { tipo: 'ok' | 'error'; texto: string | null }) {
  if (!texto) return null;
  return tipo === 'ok' ? <p role="status" className="text-base text-texto">{texto}</p> : <p role="alert" className="text-base text-error">{texto}</p>;
}

export function PanelLocal({ categorias }: { categorias: Categoria[] }) {
  const [sesion, setSesion] = useState<'cargando' | 'sin_sesion' | 'con_sesion'>('cargando');
  const [locales, setLocales] = useState<Local[] | null>(null);
  const [venueId, setVenueId] = useState<string | null>(null);
  const [ficha, setFicha] = useState<Ficha | null>(null);
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [recursos, setRecursos] = useState<Recurso[]>([]);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!vivo) return;
      if (!data.session) return setSesion('sin_sesion');
      setSesion('con_sesion');
      const { data: mis, error: fallo } = await supabase.rpc('mis_locales');
      if (!vivo) return;
      if (fallo) return setError('No pudimos cargar tus locales. Probá de nuevo.');
      const lista = (mis ?? []) as Local[];
      setLocales(lista);
      if (lista.length === 1) setVenueId(lista[0].venue_id);
    });
    return () => {
      vivo = false;
    };
  }, []);

  useEffect(() => {
    if (!venueId) return;
    let vivo = true;
    (async () => {
      const [{ data: f, error: e1 }, { data: ph, error: e2 }, { data: rs, error: e3 }] = await Promise.all([
        supabase
          .from('venues')
          .select('id, nombre, direccion, barrio, referencia_acceso, whatsapp, pausado_whatsapp, latitud, longitud, descripcion, amenities, logo_path, logo_estado, cities(moneda)')
          .eq('id', venueId)
          .single(),
        supabase.from('venue_fotos').select('id, path, orden, estado').eq('venue_id', venueId).order('orden'),
        supabase.from('resources').select('id, nombre, category_id, precio_base_centavos, duracion_minutos, techada, superficie, activo').eq('venue_id', venueId).order('nombre'),
      ]);
      if (!vivo) return;
      if (e1 || e2 || e3) return setError('No pudimos cargar los datos del local.');
      setFicha(f as unknown as Ficha);
      setFotos((ph ?? []) as Foto[]);
      setRecursos((rs ?? []) as unknown as Recurso[]);
    })();
    return () => {
      vivo = false;
    };
  }, [venueId, version]);

  function avisar(texto: string) {
    setError(null);
    setOk(texto);
    setVersion((v) => v + 1);
  }
  function fallar(e: unknown) {
    setOk(null);
    setError(mensaje(e));
  }

  if (sesion === 'cargando') return <p role="status" className="text-base text-texto-2">Revisando tu sesión…</p>;
  if (sesion === 'sin_sesion') {
    return (
      <div className="flex flex-col gap-3 rounded-sm border border-linea bg-marca-suave p-5">
        <p className="text-base text-texto">Para entrar al equipo del local iniciá sesión con tu DNI.</p>
        <Link href={`/ingresar?volver=${encodeURIComponent('/local')}`} className={primario + ' w-fit'}>Iniciar sesión</Link>
      </div>
    );
  }
  if (locales === null) return <p role="status" className="text-base text-texto-2">Cargando tus locales…</p>;
  if (locales.length === 0) {
    return <p className="text-base text-texto-2">Tu cuenta no administra ningún local. Si sos del local, pedile a Tuki que te dé acceso.</p>;
  }

  return (
    <div className="flex flex-col gap-8">
      {locales.length > 1 ? (
        <label className={etiqueta}>
          Local
          <select className={campo} value={venueId ?? ''} onChange={(e) => setVenueId(e.target.value || null)}>
            <option value="">Elegí un local</option>
            {locales.map((l) => (
              <option key={l.venue_id} value={l.venue_id}>{l.nombre}</option>
            ))}
          </select>
        </label>
      ) : null}

      <Aviso tipo="error" texto={error} />
      <Aviso tipo="ok" texto={ok} />

      {!venueId || !ficha ? (
        venueId ? <p role="status" className="text-base text-texto-2">Cargando el local…</p> : <p className="text-base text-texto-2">Elegí un local para editarlo.</p>
      ) : (
        <>
          <FichaForm key={`ficha-${version}`} ficha={ficha} onOk={avisar} onError={fallar} />
          <FotosLogo ficha={ficha} fotos={fotos} onOk={avisar} onError={fallar} />
          <CanchasForm key={`canchas-${version}`} venueId={venueId} recursos={recursos} categorias={categorias} moneda={ficha.cities?.moneda ?? 'ARS'} onOk={avisar} onError={fallar} />
        </>
      )}
    </div>
  );
}

function FichaForm({ ficha, onOk, onError }: { ficha: Ficha; onOk: (t: string) => void; onError: (e: unknown) => void }) {
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const wa = String(d.get('whatsapp') ?? '').replace(/[\s()-]/g, '');
    if (wa && !/^\+549\d{10,11}$/.test(wa)) {
      setAviso('El WhatsApp tiene que ser +549, código de área y número, sin el 15. Ejemplo: +5493492123456.');
      return;
    }
    const lat = String(d.get('latitud') ?? '').trim();
    const lng = String(d.get('longitud') ?? '').trim();
    const amenities: Record<string, boolean> = {};
    for (const k of Object.keys(AMENITIES)) amenities[k] = d.get(`amenity_${k}`) === 'on';
    setEnviando(true);
    setAviso(null);
    const { error } = await supabase.rpc('guardar_ficha_local', {
      p_venue_id: ficha.id,
      p_barrio: String(d.get('barrio') ?? ''),
      p_direccion: String(d.get('direccion') ?? ''),
      p_referencia: String(d.get('referencia') ?? ''),
      p_whatsapp: wa,
      p_pausado_whatsapp: d.get('pausado') === 'on',
      // La función acepta null (sin dato). Los tipos generados no lo reflejan, por eso el cast.
      p_latitud: lat ? Number(lat) : (null as unknown as number),
      p_longitud: lng ? Number(lng) : (null as unknown as number),
      p_amenities: amenities,
      p_descripcion: String(d.get('descripcion') ?? ''),
    });
    setEnviando(false);
    if (error) return onError(error);
    onOk('Datos del local guardados.');
  }

  return (
    <form onSubmit={guardar} aria-labelledby="datos-local" className={seccion}>
      <h2 id="datos-local" className="text-xl font-bold text-texto">Datos y ubicación</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={etiqueta}>
          Dirección
          <input name="direccion" required defaultValue={ficha.direccion} className={campo} />
        </label>
        <label className={etiqueta}>
          Barrio
          <input name="barrio" defaultValue={ficha.barrio ?? ''} className={campo} />
        </label>
        <label className={etiqueta}>
          Cómo llegar o entrar (opcional)
          <input name="referencia" defaultValue={ficha.referencia_acceso ?? ''} className={campo} />
        </label>
        <label className={etiqueta}>
          WhatsApp del local
          <input name="whatsapp" type="tel" defaultValue={ficha.whatsapp ?? ''} placeholder="+549 3492 123456" aria-describedby="wa-ayuda" className={campo} />
          <span id="wa-ayuda" className="text-sm font-normal text-texto-2">+549, código de área y número, sin el 15.</span>
        </label>
        <label className="flex min-h-12 items-center gap-3 text-base text-texto">
          <input name="pausado" type="checkbox" defaultChecked={ficha.pausado_whatsapp} className="size-5 accent-marca" />
          Pausar el botón de WhatsApp
        </label>
        <label className={etiqueta}>
          Latitud (opcional)
          <input name="latitud" inputMode="decimal" defaultValue={ficha.latitud ?? ''} className={campo} />
        </label>
        <label className={etiqueta}>
          Longitud (opcional)
          <input name="longitud" inputMode="decimal" defaultValue={ficha.longitud ?? ''} className={campo} />
        </label>
      </div>
      <label className={etiqueta}>
        Descripción
        <textarea name="descripcion" rows={3} maxLength={600} defaultValue={ficha.descripcion ?? ''} className="w-full rounded-sm border border-control-borde bg-superficie px-3 py-2 text-base text-texto" />
      </label>

      <fieldset className="flex flex-col gap-3">
        <legend className="text-sm font-semibold text-texto">Servicios</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {Object.entries(AMENITIES).map(([k, etiquetaTexto]) => (
            <label key={k} className="flex min-h-12 items-center gap-3 text-base text-texto">
              <input name={`amenity_${k}`} type="checkbox" defaultChecked={!!ficha.amenities?.[k]} className="size-5 accent-marca" />
              {etiquetaTexto}
            </label>
          ))}
        </div>
      </fieldset>

      <button type="submit" disabled={enviando} className={primario + ' w-fit'}>{enviando ? 'Guardando…' : 'Guardar datos'}</button>
      <Aviso tipo="error" texto={aviso} />
    </form>
  );
}

function FotosLogo({ ficha, fotos, onOk, onError }: { ficha: Ficha; fotos: Foto[]; onOk: (t: string) => void; onError: (e: unknown) => void }) {
  const [subiendo, setSubiendo] = useState<'foto' | 'logo' | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const activas = fotos.filter((f) => f.estado !== 'oculta');

  async function subir(tipo: 'foto' | 'logo', archivo: File) {
    const bucket = tipo === 'foto' ? 'locales-fotos' : 'locales-logos';
    const maximo = tipo === 'foto' ? 5 * 1024 * 1024 : 1024 * 1024;
    const tipos = tipo === 'foto' ? ['image/jpeg', 'image/png', 'image/webp'] : ['image/png', 'image/webp'];
    if (!tipos.includes(archivo.type)) return setAviso(tipo === 'foto' ? 'La foto tiene que ser JPG, PNG o WebP.' : 'El logo tiene que ser PNG o WebP.');
    if (archivo.size > maximo) return setAviso(tipo === 'foto' ? 'La foto pesa más de 5 MB.' : 'El logo pesa más de 1 MB.');
    setSubiendo(tipo);
    setAviso(null);
    const extension = archivo.type === 'image/jpeg' ? 'jpg' : archivo.type === 'image/png' ? 'png' : 'webp';
    const ruta = `${ficha.id}/${crypto.randomUUID()}.${extension}`;
    const { error: errSubida } = await supabase.storage.from(bucket).upload(ruta, archivo, { contentType: archivo.type, upsert: false });
    if (errSubida) {
      setSubiendo(null);
      return setAviso('No pudimos subir el archivo. Probá de nuevo.');
    }
    const { error } = await supabase.rpc(tipo === 'foto' ? 'registrar_foto_local' : 'registrar_logo_local', { p_venue_id: ficha.id, p_path: ruta });
    setSubiendo(null);
    if (error) return onError(error);
    onOk(tipo === 'foto' ? 'Foto subida. Queda visible cuando Tuki la revisa.' : 'Logo subido. Queda visible cuando Tuki lo revisa.');
  }

  async function quitar(id: string) {
    const { error } = await supabase.rpc('quitar_foto_local', { p_foto_id: id });
    if (error) return onError(error);
    onOk('Foto quitada.');
  }

  return (
    <section aria-labelledby="fotos-logo" className={seccion}>
      <h2 id="fotos-logo" className="text-xl font-bold text-texto">Fotos y logo</h2>

      <div className="flex flex-col gap-3">
        <p className="text-base font-semibold text-texto">Fotos del lugar ({activas.length} de 6)</p>
        {activas.length === 0 ? <p className="text-base text-texto-2">Todavía no subiste fotos.</p> : null}
        <ul className="flex flex-col gap-2">
          {activas.map((f) => (
            <li key={f.id} className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-linea p-3">
              <span className="text-base text-texto">Foto {f.orden + 1} · {ESTADO_FOTO[f.estado] ?? f.estado}</span>
              <button type="button" onClick={() => quitar(f.id)} className={secundario}>Quitar<span className="sr-only"> foto {f.orden + 1}</span></button>
            </li>
          ))}
        </ul>
        <label className={etiqueta}>
          Subir foto (JPG, PNG o WebP, hasta 5 MB)
          <input type="file" accept="image/jpeg,image/png,image/webp" disabled={subiendo !== null || activas.length >= 6} onChange={(e) => { const a = e.target.files?.[0]; if (a) subir('foto', a); e.target.value = ''; }} className="min-h-12 text-base text-texto file:mr-4 file:min-h-12 file:rounded-sm file:border-0 file:bg-marca-suave file:px-4 file:font-semibold" />
          {subiendo === 'foto' ? <span role="status" className="text-sm font-normal text-texto-2">Subiendo…</span> : null}
        </label>
      </div>

      <div className="flex flex-col gap-3">
        <p className="text-base font-semibold text-texto">Logo {ficha.logo_path ? `· ${ESTADO_LOGO[ficha.logo_estado] ?? ficha.logo_estado}` : ''}</p>
        <label className={etiqueta}>
          Subir logo (PNG o WebP, hasta 1 MB)
          <input type="file" accept="image/png,image/webp" disabled={subiendo !== null} onChange={(e) => { const a = e.target.files?.[0]; if (a) subir('logo', a); e.target.value = ''; }} className="min-h-12 text-base text-texto file:mr-4 file:min-h-12 file:rounded-sm file:border-0 file:bg-marca-suave file:px-4 file:font-semibold" />
          {subiendo === 'logo' ? <span role="status" className="text-sm font-normal text-texto-2">Subiendo…</span> : null}
        </label>
      </div>
      <Aviso tipo="error" texto={aviso} />
    </section>
  );
}

function CanchasForm({ venueId, recursos, categorias, moneda, onOk, onError }: {
  venueId: string;
  recursos: Recurso[];
  categorias: Categoria[];
  moneda: string;
  onOk: (t: string) => void;
  onError: (e: unknown) => void;
}) {
  const [editando, setEditando] = useState<Recurso | 'nueva' | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const simbolo = moneda === 'EUR' ? 'euros' : 'pesos';

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const precio = Number(String(d.get('precio') ?? '').replace(',', '.'));
    if (!Number.isFinite(precio) || precio < 0) return setAviso(`El precio tiene que ser un número en ${simbolo}, 0 o más.`);
    const nombre = String(d.get('nombre') ?? '').trim();
    if (nombre.length < 2) return setAviso('Escribí el nombre de la cancha.');
    setEnviando(true);
    setAviso(null);
    const { error } = await supabase.rpc('guardar_recurso', {
      p_venue_id: venueId,
      // null crea una cancha nueva; el tipo generado no lo admite, por eso el cast.
      p_id: (editando && editando !== 'nueva' ? editando.id : null) as unknown as string,
      p_category_id: String(d.get('categoria')),
      p_nombre: nombre,
      p_precio_base_centavos: Math.round(precio * 100),
      p_duracion_minutos: Number(d.get('duracion')),
      p_techada: d.get('techada') === 'on',
      p_superficie: String(d.get('superficie') ?? '').trim() || undefined,
      p_activo: d.get('activo') === 'on',
    });
    setEnviando(false);
    if (error) return onError(error);
    setEditando(null);
    onOk('Cancha guardada.');
  }

  const en = editando && editando !== 'nueva' ? editando : null;

  return (
    <section aria-labelledby="canchas" className={seccion}>
      <h2 id="canchas" className="text-xl font-bold text-texto">Canchas y precios</h2>
      {recursos.length === 0 ? <p className="text-base text-texto-2">Todavía no cargaste canchas.</p> : null}
      <ul className="flex flex-col gap-2">
        {recursos.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-linea p-3">
            <span className="text-base text-texto">
              {r.nombre} · {Number(r.precio_base_centavos) / 100} {simbolo} · {r.duracion_minutos} min{r.techada ? ' · techada' : ''}{r.activo ? '' : ' · inactiva'}
            </span>
            <button type="button" onClick={() => setEditando(r)} className={secundario}>Editar<span className="sr-only"> {r.nombre}</span></button>
          </li>
        ))}
      </ul>
      {editando === null ? (
        <button type="button" onClick={() => setEditando('nueva')} className={secundario + ' w-fit'}>Agregar cancha</button>
      ) : (
        <form key={en?.id ?? 'nueva'} onSubmit={guardar} aria-label={en ? `Editar ${en.nombre}` : 'Nueva cancha'} className="flex flex-col gap-4 rounded-sm border border-control-borde p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={etiqueta}>
              Deporte
              <select name="categoria" required defaultValue={en?.category_id ?? categorias[0]?.id} className={campo}>
                {categorias.map((c) => (
                  <option key={c.id} value={c.id}>{c.nombre}</option>
                ))}
              </select>
            </label>
            <label className={etiqueta}>
              Nombre
              <input name="nombre" required minLength={2} defaultValue={en?.nombre ?? ''} className={campo} />
            </label>
            <label className={etiqueta}>
              Precio por turno ({simbolo})
              <input name="precio" type="number" min={0} step="1" required defaultValue={en ? Number(en.precio_base_centavos) / 100 : ''} className={campo} />
            </label>
            <label className={etiqueta}>
              Duración del turno
              <select name="duracion" defaultValue={en?.duracion_minutos ?? 60} className={campo}>
                <option value={60}>60 minutos</option>
                <option value={90}>90 minutos</option>
                <option value={120}>120 minutos</option>
              </select>
            </label>
            <label className={etiqueta}>
              Superficie (opcional)
              <input name="superficie" defaultValue={en?.superficie ?? ''} className={campo} />
            </label>
          </div>
          <div className="flex flex-wrap gap-6">
            <label className="flex min-h-12 items-center gap-3 text-base text-texto">
              <input name="techada" type="checkbox" defaultChecked={en?.techada ?? false} className="size-5 accent-marca" /> Techada
            </label>
            <label className="flex min-h-12 items-center gap-3 text-base text-texto">
              <input name="activo" type="checkbox" defaultChecked={en?.activo ?? true} className="size-5 accent-marca" /> Activa
            </label>
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={enviando} className={primario}>{enviando ? 'Guardando…' : 'Guardar cancha'}</button>
            <button type="button" onClick={() => setEditando(null)} className={secundario}>Cancelar</button>
          </div>
          <Aviso tipo="error" texto={aviso} />
        </form>
      )}
    </section>
  );
}
