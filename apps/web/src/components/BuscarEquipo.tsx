'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@tuki/core/src/backend/cliente';

type Sesion = 'cargando' | 'sin_sesion' | 'con_sesion';
const RUTA = '/buscar-equipo';
const ingresar = `/ingresar?volver=${encodeURIComponent(RUTA)}`;

const MENSAJES: Record<string, string> = {
  busqueda_no_disponible: 'Esa publicación ya no está disponible.',
  es_tu_busqueda: 'No podés sumarte a tu propia publicación.',
  limite_intereses_por_hora: 'Llegaste al límite de intereses por hora. Probá más tarde.',
  limite_busquedas_activas: 'Ya tenés 3 búsquedas activas. Esperá a que venza una.',
  limite_publicaciones_diarias: 'Podés publicar hasta 5 búsquedas por día.',
  fecha_invalida: 'Elegí una fecha dentro de los próximos 30 días.',
  categoria_invalida: 'Ese deporte no está disponible.',
  no_autenticado: 'Tu sesión venció. Iniciá sesión de nuevo.',
  permiso_denegado: 'No tenés permiso para esa acción.',
  interes_no_aceptado: 'Todavía no aceptaste ese interés.',
  sin_telefono: 'La otra persona no cargó un teléfono. Escribile por otro medio.',
};

export function mensajeBusqueda(error: unknown): string {
  const texto = typeof error === 'object' && error && 'message' in error ? String((error as { message: unknown }).message) : String(error ?? '');
  const clave = Object.keys(MENSAJES).find((k) => texto.includes(k));
  return clave ? MENSAJES[clave] : 'No pudimos completar la acción. Probá de nuevo.';
}

/** Estado de la sesión del navegador (la misma que guarda el ingreso por DNI). */
function useSesion(): { estado: Sesion; uid: string | null } {
  const [estado, setEstado] = useState<Sesion>('cargando');
  const [uid, setUid] = useState<string | null>(null);
  useEffect(() => {
    let vivo = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!vivo) return;
      setUid(data.session?.user.id ?? null);
      setEstado(data.session ? 'con_sesion' : 'sin_sesion');
    });
    const { data: suscripcion } = supabase.auth.onAuthStateChange((_evento, sesion) => {
      setUid(sesion?.user.id ?? null);
      setEstado(sesion ? 'con_sesion' : 'sin_sesion');
    });
    return () => {
      vivo = false;
      suscripcion.subscription.unsubscribe();
    };
  }, []);
  return { estado, uid };
}

const boton = 'inline-flex min-h-12 items-center justify-center rounded-sm px-5 text-base font-semibold disabled:opacity-60';
const campo = 'min-h-12 w-full rounded-sm border border-control-borde bg-superficie px-3 text-base text-texto';
const etiqueta = 'flex flex-col gap-2 text-sm font-semibold text-texto';

/** Botón "Me interesa" de una publicación. Llama a manifestar_interes con la sesión del navegador. */
export function InteresBoton({ busquedaId }: { busquedaId: string }) {
  const { estado } = useSesion();
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(false);

  if (estado === 'cargando') return <p role="status" className="text-sm text-texto-2">Revisando tu sesión…</p>;
  if (estado === 'sin_sesion') {
    return (
      <Link href={ingresar} className={`${boton} w-fit border border-control-borde text-texto hover:bg-marca-suave`}>
        Iniciá sesión para sumarte
      </Link>
    );
  }

  async function sumarme() {
    setEnviando(true);
    setError(null);
    const { error: fallo } = await supabase.rpc('manifestar_interes', { p_busqueda_id: busquedaId });
    setEnviando(false);
    if (fallo) setError(mensajeBusqueda(fallo));
    else setEnviado(true);
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={sumarme}
        disabled={enviando || enviado}
        className={`${boton} w-fit bg-marca text-sobre-marca hover:bg-marca/90 active:bg-marca/80`}
      >
        {enviando ? 'Enviando…' : enviado ? 'Interés enviado' : 'Me interesa'}
      </button>
      {enviado ? (
        <p role="status" className="text-sm text-texto-2">Quien publicó ve tu interés. Si lo acepta, se habilita el contacto por WhatsApp.</p>
      ) : null}
      {error ? <p role="alert" className="text-sm text-error">{error}</p> : null}
    </div>
  );
}

/** Formulario para publicar una búsqueda de equipo o rival. Requiere sesión. */
export function PublicarBusqueda({
  categorias,
  ciudadId,
  hoy,
  hasta,
}: {
  categorias: Array<{ id: string; nombre: string }>;
  ciudadId: string;
  hoy: string;
  hasta: string;
}) {
  const { estado } = useSesion();
  const router = useRouter();
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [publicado, setPublicado] = useState(false);

  if (estado === 'cargando') return <p role="status" className="text-base text-texto-2">Revisando tu sesión…</p>;
  if (estado === 'sin_sesion') {
    return (
      <div className="flex flex-col gap-3 rounded-sm border border-linea bg-marca-suave p-5">
        <p className="text-base font-semibold text-texto">Publicar una búsqueda</p>
        <p className="text-base text-texto-2">Para publicar necesitás iniciar sesión con tu DNI.</p>
        <Link href={ingresar} className={`${boton} w-fit bg-marca text-sobre-marca hover:bg-marca/90 active:bg-marca/80`}>Iniciar sesión</Link>
      </div>
    );
  }

  async function publicar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    const texto = String(d.get('texto') ?? '').trim();
    setEnviando(true);
    setError(null);
    setPublicado(false);
    const { error: fallo } = await supabase.rpc('crear_busqueda', {
      p_tipo: String(d.get('tipo')),
      p_category_id: String(d.get('categoria')),
      p_fecha: String(d.get('fecha')),
      p_franja: String(d.get('franja')),
      p_nivel: String(d.get('nivel')),
      p_cupos: Number(d.get('cupos')),
      p_texto: texto || undefined,
      p_ciudad_id: ciudadId,
    });
    setEnviando(false);
    if (fallo) {
      setError(mensajeBusqueda(fallo));
      return;
    }
    form.reset();
    setPublicado(true);
    router.refresh();
  }

  return (
    <form onSubmit={publicar} aria-label="Publicar una búsqueda" className="flex flex-col gap-4 rounded-sm border border-linea bg-superficie p-5">
      <p className="text-lg font-bold text-texto">Publicar una búsqueda</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={etiqueta}>
          Busco
          <select name="tipo" required className={campo} defaultValue="completar_equipo">
            <option value="completar_equipo">Completar equipo</option>
            <option value="buscar_rival">Buscar rival</option>
          </select>
        </label>
        <label className={etiqueta}>
          Deporte
          <select name="categoria" required className={campo} defaultValue={categorias[0]?.id}>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>{c.nombre}</option>
            ))}
          </select>
        </label>
        <label className={etiqueta}>
          Día
          <input name="fecha" type="date" required min={hoy} max={hasta} defaultValue={hoy} className={campo} />
        </label>
        <label className={etiqueta}>
          Franja
          <select name="franja" required className={campo} defaultValue="noche">
            <option value="manana">Mañana</option>
            <option value="tarde">Tarde</option>
            <option value="noche">Noche</option>
          </select>
        </label>
        <label className={etiqueta}>
          Nivel
          <select name="nivel" required className={campo} defaultValue="intermedio">
            <option value="principiante">Principiante</option>
            <option value="intermedio">Intermedio</option>
            <option value="avanzado">Avanzado</option>
            <option value="libre">Libre</option>
          </select>
        </label>
        <label className={etiqueta}>
          Lugares
          <input name="cupos" type="number" required min={1} max={10} defaultValue={1} className={campo} />
        </label>
      </div>
      <label className={etiqueta}>
        Detalle (opcional)
        <textarea name="texto" maxLength={200} rows={3} className="w-full rounded-sm border border-control-borde bg-superficie px-3 py-2 text-base text-texto" />
      </label>
      <button type="submit" disabled={enviando} className={`${boton} w-fit bg-marca text-sobre-marca hover:bg-marca/90 active:bg-marca/80`}>
        {enviando ? 'Publicando…' : 'Publicar'}
      </button>
      {publicado ? <p role="status" className="text-base text-texto">Publicado. Queda visible hasta el final del día elegido.</p> : null}
      {error ? <p role="alert" className="text-base text-error">{error}</p> : null}
    </form>
  );
}

type MiBusqueda = { id: string; tipo: string; fecha: string; franja: string; estado: string; cupos: number };
type Interes = { id: string; busqueda_id: string; estado: string; creado_en: string };

/** Mis búsquedas: intereses recibidos (aceptar o rechazar) y mis intereses. El contacto sale sólo cuando está aceptado. */
export function MisBusquedas() {
  const { estado, uid } = useSesion();
  const router = useRouter();
  const [busquedas, setBusquedas] = useState<MiBusqueda[] | null>(null);
  const [intereses, setIntereses] = useState<Interes[]>([]);
  const [misIntereses, setMisIntereses] = useState<Interes[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [contactos, setContactos] = useState<Record<string, string>>({});
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (estado !== 'con_sesion' || !uid) return;
    let vivo = true;
    (async () => {
      const { data: mias, error: e1 } = await supabase
        .from('busquedas')
        .select('id, tipo, fecha, franja, estado, cupos')
        .eq('usuario_id', uid)
        .eq('estado', 'activa')
        .order('fecha');
      const { data: recibidos, error: e2 } = await supabase
        .from('busqueda_interes')
        .select('id, busqueda_id, estado, creado_en')
        .order('creado_en', { ascending: false });
      const { data: enviados, error: e3 } = await supabase
        .from('busqueda_interes')
        .select('id, busqueda_id, estado, creado_en')
        .eq('usuario_id', uid)
        .order('creado_en', { ascending: false });
      if (!vivo) return;
      if (e1 || e2 || e3) {
        setError('No pudimos cargar tus búsquedas. Probá de nuevo.');
        return;
      }
      setBusquedas(mias ?? []);
      setIntereses(recibidos ?? []);
      setMisIntereses(enviados ?? []);
    })();
    return () => {
      vivo = false;
    };
  }, [estado, uid, version]);

  if (estado !== 'con_sesion') return null;

  async function responder(interesId: string, aceptar: boolean) {
    const { error: fallo } = await supabase.rpc('responder_interes', { p_interes_id: interesId, p_aceptar: aceptar });
    if (fallo) setError(mensajeBusqueda(fallo));
    else setVersion((v) => v + 1);
  }

  async function abrirContacto(interesId: string) {
    const { data, error: fallo } = await supabase.rpc('contacto_interes', { p_interes_id: interesId });
    if (fallo || !data) {
      setError(mensajeBusqueda(fallo));
      return;
    }
    setContactos((c) => ({ ...c, [interesId]: data }));
  }

  const pendientesRecibidos = intereses.filter((i) => i.estado === 'pendiente');
  const etiquetaEstado: Record<string, string> = { pendiente: 'Pendiente', aceptado: 'Aceptado', rechazado: 'Rechazado' };

  return (
    <section aria-labelledby="mis-busquedas" className="flex flex-col gap-4">
      <h2 id="mis-busquedas" className="text-2xl font-bold text-texto">Mis búsquedas</h2>
      {error ? <p role="alert" className="text-base text-error">{error}</p> : null}
      {busquedas === null ? (
        <p role="status" className="text-base text-texto-2">Cargando…</p>
      ) : busquedas.length === 0 ? (
        <p className="text-base text-texto-2">No tenés búsquedas activas.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {busquedas.map((b) => {
            const de = intereses.filter((i) => i.busqueda_id === b.id);
            return (
              <li key={b.id} className="flex flex-col gap-3 rounded-sm border border-linea bg-superficie p-5">
                <p className="text-base font-semibold text-texto">
                  {b.tipo === 'buscar_rival' ? 'Buscar rival' : 'Completar equipo'} · {b.fecha} · {b.franja} · {b.cupos} {b.cupos === 1 ? 'lugar' : 'lugares'}
                </p>
                {de.length === 0 ? <p className="text-sm text-texto-2">Todavía no hay interesados.</p> : null}
                <ul className="flex flex-col gap-3">
                  {de.map((i) => (
                    <li key={i.id} className="flex flex-col gap-2">
                      <p className="text-sm text-texto">Interesado · {etiquetaEstado[i.estado] ?? i.estado}</p>
                      {i.estado === 'pendiente' ? (
                        <div className="flex flex-wrap gap-2">
                          <button type="button" onClick={() => responder(i.id, true)} className={`${boton} bg-marca text-sobre-marca hover:bg-marca/90 active:bg-marca/80`}>Aceptar</button>
                          <button type="button" onClick={() => responder(i.id, false)} className={`${boton} border border-control-borde text-texto hover:bg-marca-suave`}>Rechazar</button>
                        </div>
                      ) : null}
                      {i.estado === 'aceptado' ? (
                        contactos[i.id] ? (
                          <a href={contactos[i.id]} target="_blank" rel="noopener noreferrer" className={`${boton} w-fit bg-marca text-sobre-marca`}>
                            Escribir por WhatsApp<span className="sr-only"> (se abre en otra pestaña)</span>
                          </a>
                        ) : (
                          <button type="button" onClick={() => abrirContacto(i.id)} className={`${boton} w-fit border border-control-borde text-texto hover:bg-marca-suave`}>Ver contacto</button>
                        )
                      ) : null}
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      )}

      <h3 className="text-lg font-bold text-texto">Mis intereses</h3>
      {misIntereses.length === 0 ? (
        <p className="text-base text-texto-2">Todavía no te sumaste a ninguna búsqueda.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {misIntereses.map((i) => (
            <li key={i.id} className="flex flex-col gap-2 rounded-sm border border-linea bg-superficie p-4">
              <p className="text-base text-texto">Interés enviado · {etiquetaEstado[i.estado] ?? i.estado}</p>
              {i.estado === 'aceptado' ? (
                contactos[i.id] ? (
                  <a href={contactos[i.id]} target="_blank" rel="noopener noreferrer" className={`${boton} w-fit bg-marca text-sobre-marca`}>
                    Escribir por WhatsApp<span className="sr-only"> (se abre en otra pestaña)</span>
                  </a>
                ) : (
                  <button type="button" onClick={() => abrirContacto(i.id)} className={`${boton} w-fit border border-control-borde text-texto hover:bg-marca-suave`}>Ver contacto</button>
                )
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {pendientesRecibidos.length > 0 ? <p className="text-sm text-texto-2">Tenés {pendientesRecibidos.length} interés(es) pendiente(s).</p> : null}
      <button type="button" onClick={() => router.refresh()} className={`${boton} w-fit border border-control-borde text-texto hover:bg-marca-suave`}>Actualizar</button>
    </section>
  );
}
