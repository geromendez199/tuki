'use client';

import { useState, type FormEvent } from 'react';
import { CabeceraVista } from './CabeceraVista';
import { Hoja } from './Hoja';
import { BOTON_PRIMARIO, BOTON_SECUNDARIO, CAMPO, ETIQUETA } from './datos';
import { usePanel } from './PanelProvider';
import { useConsulta } from './useConsulta';
import { CuentaLocal } from './CuentaLocal';
import { Segmentado } from './Controles';
import { HorariosLocal, PublicacionLocal } from './HorariosLocal';
import {
  guardarCancha,
  guardarFichaEditable,
  listarCanchasEditables,
  listarFotosLocal,
  obtenerFichaEditable,
  quitarFotoLocal,
  subirImagenLocal,
  type DatosFicha,
} from '@/lib/api/panel';
import { AMENITIES, importe } from '@/lib/publico';
import type { Moneda } from '@/lib/ciudad';
import { ErrorPanel, type CanchaEditable, type CategoriaOpcion, type FichaEditable, type FotoLocal } from '@/types/panel';
import { EsqueletoFilas } from '@/components/ui/Esqueleto';
import { EstadoError } from '@/components/ui/EstadoError';
import { EstadoVacio } from '@/components/ui/EstadoVacio';
import { Icono } from '@/components/Icon';
import { CobrosLocal } from './CobrosLocal';
import { TarifasLocal } from './TarifasLocal';
import { ExtrasLocal } from './ExtrasLocal';
import { EquipoLocal } from './EquipoLocal';
import { ResenasLocal } from './ResenasLocal';

const SECCION = 'flex flex-col gap-4 rounded-2xl border border-linea bg-superficie p-5';
const TITULO = 'text-lg font-semibold tracking-tight text-texto';
const CASILLA = 'flex min-h-12 items-center gap-3 text-base text-texto';
const ESTADO_FOTO: Record<string, string> = { pendiente: 'Pendiente de revisión', aprobada: 'Publicada', oculta: 'Oculta' };
const ESTADO_LOGO: Record<string, string> = { pendiente: 'Pendiente de revisión', aprobado: 'Publicado', rechazado: 'Rechazado' };
const MAX_FOTOS = 6;
type SeccionLocal = 'general' | 'canchas' | 'tarifas' | 'extras' | 'horarios' | 'fotos' | 'resenas' | 'equipo';
const SECCIONES: { valor: SeccionLocal; texto: string }[] = [
  { valor: 'general', texto: 'General' },
  { valor: 'canchas', texto: 'Canchas' },
  { valor: 'tarifas', texto: 'Tarifas' },
  { valor: 'extras', texto: 'Extras' },
  { valor: 'horarios', texto: 'Horarios' },
  { valor: 'fotos', texto: 'Fotos y logo' },
  { valor: 'resenas', texto: 'Reseñas' },
  { valor: 'equipo', texto: 'Equipo' },
];

type Estado = { mensaje: string; tono: 'ok' | 'error' } | null;

/** Edición de la ficha del local: datos, fotos, logo y canchas. Usa las mismas RPC que antes tenía /local. */
export function EdicionLocal() {
  const { ficha: fichaPanel, carga, reintentar, local } = usePanel();
  const puedeEditar = local?.rol === 'owner' || local?.rol === 'plataforma';
  const venueId = fichaPanel?.id ?? '';
  const moneda = fichaPanel?.moneda ?? 'ARS';
  const [version, setVersion] = useState(0);
  const [estado, setEstado] = useState<Estado>(null);
  const [seccion, setSeccion] = useState<SeccionLocal>('general');
  const datos = useConsulta(async () => {
    if (!venueId) throw new Error('Sin local');
    const [{ ficha, categorias }, fotos, canchas] = await Promise.all([
      obtenerFichaEditable(venueId),
      listarFotosLocal(venueId),
      listarCanchasEditables(venueId),
    ]);
    return { ficha, categorias, fotos, canchas };
  }, JSON.stringify([venueId, version, carga]));

  const avisar = (mensaje: string) => {
    setEstado({ mensaje, tono: 'ok' });
    setVersion((v) => v + 1);
  };
  const fallar = (e: unknown) => setEstado({ mensaje: e instanceof ErrorPanel ? e.message : 'No pudimos guardar. Probá de nuevo.', tono: 'error' });

  if (carga !== 'listo' || !venueId) {
    return (
      <div className="flex max-w-3xl flex-col gap-8">
        <CabeceraVista titulo="Editar local" />
        <EsqueletoFilas filas={4} />
      </div>
    );
  }

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <CabeceraVista titulo="Mi local" contexto="Los cambios se guardan al tocar cada botón." />

      {estado ? (
        <p role={estado.tono === 'error' ? 'alert' : 'status'} className={`rounded-2xl px-4 py-3 text-base ${estado.tono === 'error' ? 'bg-error-suave text-error' : 'bg-ok-suave text-ok'}`}>
          {estado.mensaje}
        </p>
      ) : null}

      {datos.cargando ? (
        <EsqueletoFilas filas={4} />
      ) : datos.error || !datos.datos ? (
        <EstadoError mensaje={datos.error ?? 'No pudimos cargar los datos del local.'} onReintentar={() => { setVersion((v) => v + 1); reintentar(); }} />
      ) : (
        <>
          <Segmentado etiqueta="Secciones de Mi local" opciones={local?.rol === 'owner' ? SECCIONES : SECCIONES.filter((s) => s.valor !== 'equipo')} valor={seccion} onCambio={setSeccion} />
          {seccion === 'general' ? (
            <>
              <PublicacionLocal venueId={venueId} canchasActivas={datos.datos.canchas.filter((c) => c.activo).length} onOk={avisar} />
              <FichaForm key={`ficha-${version}`} venueId={venueId} ficha={datos.datos.ficha} onOk={avisar} onError={fallar} />
              {fichaPanel ? (
                <CobrosLocal venueId={venueId} senaInicial={fichaPanel.senaPorcentaje} puedeEditar={puedeEditar} onOk={avisar} onError={fallar} />
              ) : null}
              <CuentaLocal />
            </>
          ) : null}
          {seccion === 'canchas' ? (
            <CanchasSeccion venueId={venueId} canchas={datos.datos.canchas} categorias={datos.datos.categorias} moneda={moneda} onOk={avisar} />
          ) : null}
          {seccion === 'tarifas' && fichaPanel ? (
            <TarifasLocal ficha={fichaPanel} canchas={datos.datos.canchas} puedeEditar={puedeEditar} onOk={avisar} onError={fallar} />
          ) : null}
          {seccion === 'extras' && fichaPanel ? (
            <ExtrasLocal ficha={fichaPanel} puedeEditar={puedeEditar} onOk={avisar} onError={fallar} />
          ) : null}
          {seccion === 'horarios' ? <HorariosLocal venueId={venueId} onOk={avisar} /> : null}
          {seccion === 'fotos' ? (
            <FotosLogo venueId={venueId} fotos={datos.datos.fotos} ficha={datos.datos.ficha} onOk={avisar} onError={fallar} />
          ) : null}
          {seccion === 'resenas' && fichaPanel ? (
            <ResenasLocal venueId={venueId} zonaHoraria={fichaPanel.zonaHoraria} puedeOcultar={puedeEditar} puedeRestaurar={local?.rol === 'plataforma'} onOk={avisar} onError={fallar} />
          ) : null}
          {seccion === 'equipo' && local?.rol === 'owner' ? <EquipoLocal venueId={venueId} /> : null}
        </>
      )}
    </div>
  );
}

function FichaForm({ venueId, ficha, onOk, onError }: { venueId: string; ficha: FichaEditable; onOk: (t: string) => void; onError: (e: unknown) => void }) {
  const [enviando, setEnviando] = useState(false);

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const datos: DatosFicha = {
      nombre: ficha.nombre,
      direccion: String(d.get('direccion') ?? ''),
      barrio: String(d.get('barrio') ?? ''),
      referencia: String(d.get('referencia') ?? ''),
      whatsapp: String(d.get('whatsapp') ?? ''),
      pausadoWhatsapp: d.get('pausado') === 'on',
      latitud: String(d.get('latitud') ?? ''),
      longitud: String(d.get('longitud') ?? ''),
      descripcion: String(d.get('descripcion') ?? ''),
      servicios: Object.fromEntries(Object.keys(AMENITIES).map((k) => [k, d.get(`amenity_${k}`) === 'on'])),
    };
    setEnviando(true);
    try {
      await guardarFichaEditable(venueId, datos);
      onOk('Datos del local guardados.');
    } catch (err) {
      onError(err);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={guardar} aria-labelledby="datos-local" className={SECCION} aria-busy={enviando}>
      <h2 id="datos-local" className={TITULO}>Datos y ubicación</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="ficha-direccion" className={ETIQUETA}>Dirección</label>
          <input id="ficha-direccion" name="direccion" autoComplete="off" required defaultValue={ficha.direccion} className={CAMPO} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="ficha-barrio" className={ETIQUETA}>Barrio</label>
          <input id="ficha-barrio" name="barrio" autoComplete="off" defaultValue={ficha.barrio} className={CAMPO} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="ficha-referencia" className={ETIQUETA}>Cómo llegar o entrar (opcional)</label>
          <input id="ficha-referencia" name="referencia" autoComplete="off" defaultValue={ficha.referencia} className={CAMPO} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="ficha-whatsapp" className={ETIQUETA}>WhatsApp del local</label>
          <input id="ficha-whatsapp" name="whatsapp" type="tel" inputMode="tel" autoComplete="off" defaultValue={ficha.whatsapp} placeholder="+549 3492 123456" aria-describedby="ficha-wa-ayuda" className={CAMPO} />
          <span id="ficha-wa-ayuda" className="text-sm text-texto-2">Empieza con +549, seguido del código de área y el número.</span>
        </div>
        <label className={CASILLA}>
          <input name="pausado" type="checkbox" defaultChecked={ficha.pausadoWhatsapp} className="size-5 accent-marca" />
          Pausar el botón de WhatsApp
        </label>
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-2">
            <label htmlFor="ficha-lat" className={ETIQUETA}>Latitud</label>
            <input id="ficha-lat" name="latitud" inputMode="decimal" defaultValue={ficha.latitud} className={CAMPO} />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="ficha-lng" className={ETIQUETA}>Longitud</label>
            <input id="ficha-lng" name="longitud" inputMode="decimal" defaultValue={ficha.longitud} className={CAMPO} />
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="ficha-descripcion" className={ETIQUETA}>Descripción</label>
        <textarea id="ficha-descripcion" name="descripcion" rows={3} maxLength={600} defaultValue={ficha.descripcion} className="w-full rounded-xl border border-control-borde bg-superficie px-3 py-2 text-base text-texto" />
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className={`${ETIQUETA} mb-2`}>Servicios</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {Object.entries(AMENITIES).map(([k, texto]) => (
            <label key={k} className={CASILLA}>
              <input name={`amenity_${k}`} type="checkbox" defaultChecked={!!ficha.servicios[k]} className="size-5 accent-marca" />
              {texto}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex justify-end">
        <button type="submit" disabled={enviando} className={BOTON_PRIMARIO}>{enviando ? 'Guardando…' : 'Guardar datos'}</button>
      </div>
    </form>
  );
}

function FotosLogo({ venueId, fotos, ficha, onOk, onError }: {
  venueId: string;
  fotos: FotoLocal[];
  ficha: FichaEditable;
  onOk: (t: string) => void;
  onError: (e: unknown) => void;
}) {
  const [subiendo, setSubiendo] = useState<'foto' | 'logo' | null>(null);
  const [quitando, setQuitando] = useState<string | null>(null);
  const activas = fotos.filter((f) => f.estado !== 'oculta');

  async function subir(tipo: 'foto' | 'logo', archivo: File) {
    setSubiendo(tipo);
    try {
      await subirImagenLocal(venueId, tipo, archivo);
      onOk(tipo === 'foto' ? 'Foto subida. Queda visible cuando Tuki la revisa.' : 'Logo subido. Queda visible cuando Tuki lo revisa.');
    } catch (err) {
      onError(err);
    } finally {
      setSubiendo(null);
    }
  }

  async function quitar(f: FotoLocal) {
    setQuitando(f.id);
    try {
      await quitarFotoLocal(f.id);
      onOk('Foto quitada.');
    } catch (err) {
      onError(err);
    } finally {
      setQuitando(null);
    }
  }

  return (
    <section aria-labelledby="fotos-logo" className={SECCION}>
      <h2 id="fotos-logo" className={TITULO}>Fotos y logo</h2>

      <div className="flex flex-col gap-3">
        <p className="text-base font-semibold text-texto">Fotos del lugar ({activas.length} de {MAX_FOTOS})</p>
        {activas.length === 0 ? (
          <EstadoVacio icono="fotos" titulo="Todavía no hay fotos." texto="Subí fotos para que la gente vea el lugar." />
        ) : (
          <ul className="flex flex-col gap-2">
            {activas.map((f) => (
              <li key={f.id} className="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-linea px-4 py-2">
                <span className="text-base text-texto">Foto {f.orden + 1} · {ESTADO_FOTO[f.estado] ?? f.estado}</span>
                <button type="button" onClick={() => quitar(f)} disabled={quitando !== null} className={BOTON_SECUNDARIO}>
                  {quitando === f.id ? 'Quitando…' : 'Quitar'}
                  <span className="sr-only"> foto {f.orden + 1}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-col gap-2">
          <label htmlFor="ficha-foto" className={ETIQUETA}>Subir foto (JPG, PNG o WebP, hasta 5 MB)</label>
          <input
            id="ficha-foto"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={subiendo !== null || activas.length >= MAX_FOTOS}
            onChange={(e) => {
              const a = e.target.files?.[0];
              if (a) void subir('foto', a);
              e.target.value = '';
            }}
            className="min-h-12 text-base text-texto file:mr-4 file:min-h-12 file:rounded-full file:border-0 file:bg-marca-suave file:px-4 file:font-semibold file:text-marca"
          />
          {subiendo === 'foto' ? <span role="status" className="text-sm text-texto-2">Subiendo…</span> : null}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <p className="text-base font-semibold text-texto">
          Logo{ficha.tieneLogo ? ` · ${ESTADO_LOGO[ficha.logoEstado] ?? ficha.logoEstado}` : ''}
        </p>
        <div className="flex flex-col gap-2">
          <label htmlFor="ficha-logo" className={ETIQUETA}>Subir logo (PNG o WebP, hasta 1 MB)</label>
          <input
            id="ficha-logo"
            type="file"
            accept="image/png,image/webp"
            disabled={subiendo !== null}
            onChange={(e) => {
              const a = e.target.files?.[0];
              if (a) void subir('logo', a);
              e.target.value = '';
            }}
            className="min-h-12 text-base text-texto file:mr-4 file:min-h-12 file:rounded-full file:border-0 file:bg-marca-suave file:px-4 file:font-semibold file:text-marca"
          />
          {subiendo === 'logo' ? <span role="status" className="text-sm text-texto-2">Subiendo…</span> : null}
        </div>
      </div>
    </section>
  );
}

type CanchasProps = {
  venueId: string;
  canchas: CanchaEditable[];
  categorias: CategoriaOpcion[];
  moneda: Moneda;
  onOk: (t: string) => void;
};

function CanchasSeccion({ venueId, canchas, categorias, moneda, onOk }: CanchasProps) {
  const [editando, setEditando] = useState<CanchaEditable | 'nueva' | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const en = editando && editando !== 'nueva' ? editando : null;

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const precio = Number(String(d.get('precio') ?? '').replace(',', '.'));
    if (!Number.isFinite(precio) || precio < 0) return setAviso('El precio tiene que ser un número igual o mayor a cero.');
    const duraciones = d.getAll('duracion').map(Number).filter((n) => Number.isInteger(n) && n > 0);
    if (duraciones.length === 0) return setAviso('Elegí al menos una duración del turno.');
    if (duraciones.length > 2) return setAviso('Elegí una duración, o dos como máximo.');
    setEnviando(true);
    setAviso(null);
    try {
      await guardarCancha(venueId, en?.id ?? null, {
        nombre: String(d.get('nombre') ?? ''),
        categoriaId: String(d.get('categoria')),
        precioCentavos: Math.round(precio * 100),
        duracionMinutos: Math.min(...duraciones),
        duracionesPermitidas: duraciones,
        techada: d.get('techada') === 'on',
        superficie: String(d.get('superficie') ?? ''),
        activo: d.get('activo') === 'on',
      });
      setEditando(null);
      onOk('Cancha guardada.');
    } catch (err) {
      setAviso(err instanceof ErrorPanel ? err.message : 'No pudimos guardar la cancha. Probá de nuevo.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section aria-labelledby="canchas" className={SECCION}>
      <h2 id="canchas" className={TITULO}>Canchas y precios</h2>
      {canchas.length === 0 ? (
        <EstadoVacio icono="agenda" titulo="Todavía no cargaste canchas." texto="Agregá la primera para empezar a recibir turnos." accion={{ texto: 'Agregar cancha', onClick: () => setEditando('nueva') }} />
      ) : (
        <ul className="flex flex-col gap-2">
          {canchas.map((c) => (
            <li key={c.id} className="flex min-h-14 flex-wrap items-center justify-between gap-3 rounded-xl border border-linea px-4 py-2">
              <span className="text-base text-texto">
                {c.nombre} · {importe(c.precioCentavos, moneda)} · {c.duracionesPermitidas.join(' o ')} min{c.techada ? ' · techada' : ''}{c.activo ? '' : ' · inactiva'}
              </span>
              <button type="button" onClick={() => setEditando(c)} className={BOTON_SECUNDARIO}>
                <Icono nombre="ajustes" className="size-5" />
                Editar<span className="sr-only"> {c.nombre}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {canchas.length > 0 ? (
        <div className="flex justify-start">
          <button type="button" onClick={() => setEditando('nueva')} className={BOTON_SECUNDARIO}>Agregar cancha</button>
        </div>
      ) : null}

      <Hoja abierta={editando !== null} onCerrar={() => setEditando(null)} titulo={en ? `Editar ${en.nombre}` : 'Nueva cancha'}>
        {editando !== null ? (
          <form key={en?.id ?? 'nueva'} onSubmit={guardar} aria-busy={enviando} className="flex flex-col gap-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label htmlFor="cancha-categoria" className={ETIQUETA}>Deporte</label>
                <select id="cancha-categoria" name="categoria" required defaultValue={en?.categoriaId ?? categorias[0]?.id} className={CAMPO}>
                  {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="cancha-nombre" className={ETIQUETA}>Nombre</label>
                <input id="cancha-nombre" name="nombre" required minLength={2} defaultValue={en?.nombre ?? ''} className={CAMPO} />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="cancha-precio" className={ETIQUETA}>Precio por turno</label>
                <input id="cancha-precio" name="precio" type="number" min={0} step="1" required defaultValue={en ? en.precioCentavos / 100 : ''} className={`${CAMPO} tabular-nums`} />
              </div>
              <fieldset className="flex flex-col gap-2 sm:col-span-2">
                <legend className={ETIQUETA}>Duración de los turnos (elegí una o dos)</legend>
                <p className="text-sm text-texto-2">Con dos opciones, el turno más corto es el mínimo que se puede reservar. El precio de 90 minutos sale proporcional al de la base.</p>
                <div className="flex flex-wrap gap-6">
                  {[60, 90].map((min) => (
                    <label key={min} className={CASILLA}>
                      <input
                        name="duracion"
                        type="checkbox"
                        value={min}
                        defaultChecked={en ? en.duracionesPermitidas.includes(min) : min === 60}
                        className="size-5 accent-marca"
                      />
                      {min} minutos
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="flex flex-col gap-2">
                <label htmlFor="cancha-superficie" className={ETIQUETA}>Superficie (opcional)</label>
                <input id="cancha-superficie" name="superficie" defaultValue={en?.superficie ?? ''} className={CAMPO} />
              </div>
            </div>
            <div className="flex flex-wrap gap-6">
              <label className={CASILLA}><input name="techada" type="checkbox" defaultChecked={en?.techada ?? false} className="size-5 accent-marca" /> Techada</label>
              <label className={CASILLA}><input name="activo" type="checkbox" defaultChecked={en?.activo ?? true} className="size-5 accent-marca" /> Activa</label>
            </div>
            {aviso ? <p role="alert" className="text-sm text-error">{aviso}</p> : null}
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setEditando(null)} className={BOTON_SECUNDARIO}>Volver</button>
              <button type="submit" disabled={enviando} className={BOTON_PRIMARIO}>{enviando ? 'Guardando…' : 'Guardar cancha'}</button>
            </div>
          </form>
        ) : null}
      </Hoja>
    </section>
  );
}
