'use client';

import { useState, type FormEvent } from 'react';
import { BOTON_PRIMARIO, CAMPO, ETIQUETA } from '@/components/panel/datos';
import { useConsulta } from '@/components/panel/useConsulta';
import {
  buscarPersonaPorEmail,
  cambiarEstadoLocal,
  editarLocal,
  listarCiudades,
  listarLocales,
  mensajeAdmin,
  reasignarTitular,
  type EstadoLocalAdmin,
  type FilaLocal,
  type FilaPersonaEmail,
} from '@/lib/api/admin';
import { Aviso, BOTON_ACCION, Cargando, ErrorCarga, SECCION, TITULO_SECCION, Vacio } from './comun';

export type FiltroClubes = 'todos' | 'pendiente' | 'activo' | 'suspendido';

const FILTROS: { id: FiltroClubes; etiqueta: string }[] = [
  { id: 'todos', etiqueta: 'Todos' },
  { id: 'pendiente', etiqueta: 'Pendientes' },
  { id: 'activo', etiqueta: 'Activos' },
  { id: 'suspendido', etiqueta: 'Suspendidos' },
];

const ETIQUETA_ESTADO: Record<string, string> = {
  pendiente: 'Pendiente (oculto)',
  activo: 'Activo (publicado)',
  suspendido: 'Suspendido',
  archivado: 'Archivado',
};

type Mensaje = { tipo: 'ok' | 'error'; texto: string } | null;

export function Clubes({ filtroInicial }: { filtroInicial: FiltroClubes }) {
  const [version, setVersion] = useState(0);
  const [textoBusqueda, setTextoBusqueda] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState<FiltroClubes>(filtroInicial);
  const [ciudadId, setCiudadId] = useState('');
  const [abiertoId, setAbiertoId] = useState<string | null>(null);
  const [aviso, setAviso] = useState<Mensaje>(null);
  const [enviandoId, setEnviandoId] = useState<string | null>(null);

  const ciudades = useConsulta(() => listarCiudades(), 'ciudades');
  const clubes = useConsulta(
    () => listarLocales({ busqueda, estado: filtro === 'todos' ? null : filtro, ciudadId: ciudadId || null }),
    JSON.stringify([busqueda, filtro, ciudadId, version]),
  );
  const lista = clubes.datos ?? [];

  const buscar = (e: FormEvent) => {
    e.preventDefault();
    setBusqueda(textoBusqueda.trim());
  };

  const activar = async (club: FilaLocal) => {
    setEnviandoId(club.id);
    setAviso(null);
    try {
      await cambiarEstadoLocal(club.id, 'activo');
      setAviso({ tipo: 'ok', texto: `${club.nombre} quedó activo y visible para la gente.` });
      setVersion((v) => v + 1);
    } catch (err) {
      setAviso({ tipo: 'error', texto: mensajeAdmin(err) });
    } finally {
      setEnviandoId(null);
    }
  };

  return (
    <div className={SECCION}>
      <h2 className={TITULO_SECCION}>Clubes</h2>

      <form onSubmit={buscar} role="search" className="flex flex-col gap-2">
        <label htmlFor="clubes-busqueda" className={ETIQUETA}>Buscar por nombre</label>
        <div className="flex gap-2">
          <input id="clubes-busqueda" type="search" value={textoBusqueda} onChange={(e) => setTextoBusqueda(e.target.value)} className={CAMPO} />
          <button type="submit" className={BOTON_ACCION}>Buscar</button>
        </div>
      </form>

      <div role="group" aria-label="Filtrar por estado" className="flex flex-wrap gap-2">
        {FILTROS.map((f) => {
          const activo = filtro === f.id;
          return (
            <button
              key={f.id}
              type="button"
              aria-pressed={activo}
              onClick={() => setFiltro(f.id)}
              className={`min-h-12 rounded-full border px-4 text-base font-medium transition-colors duration-300 ${
                activo ? 'border-marca bg-marca text-sobre-marca' : 'border-control-borde text-texto hover:bg-marca-suave'
              }`}
            >
              {f.etiqueta}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-2 sm:max-w-xs">
        <label htmlFor="clubes-ciudad" className={ETIQUETA}>Ciudad</label>
        <select id="clubes-ciudad" value={ciudadId} onChange={(e) => setCiudadId(e.target.value)} className={CAMPO}>
          <option value="">Todas las ciudades</option>
          {(ciudades.datos ?? []).map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
      </div>

      {aviso ? <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso> : null}

      {clubes.cargando ? <Cargando texto="Buscando clubes…" /> : null}
      {!clubes.cargando && (clubes.error || !clubes.datos) ? (
        <ErrorCarga mensaje={clubes.error ?? 'No pudimos cargar los clubes.'} onReintentar={() => setVersion((v) => v + 1)} />
      ) : null}
      {!clubes.cargando && clubes.datos && lista.length === 0 ? <Vacio>No hay clubes con estos filtros.</Vacio> : null}

      <ul className="flex flex-col gap-3">
        {lista.map((club) => {
          const abierto = abiertoId === club.id;
          return (
            <li key={club.id}>
              <article aria-labelledby={`club-${club.id}`} className="flex flex-col gap-4 rounded-2xl border border-linea bg-superficie p-4">
                <div className="flex flex-col gap-1">
                  <h3 id={`club-${club.id}`} className="text-lg font-semibold text-texto">{club.nombre}</h3>
                  <p className="text-sm text-texto-2">
                    {club.ciudad} · {ETIQUETA_ESTADO[club.estado] ?? club.estado} · {club.canchas} {club.canchas === 1 ? 'cancha' : 'canchas'} · {club.titulares} {club.titulares === 1 ? 'titular' : 'titulares'}
                  </p>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                  {club.estado === 'activo' ? null : (
                    <button type="button" disabled={enviandoId === club.id || club.estado === 'archivado'} onClick={() => activar(club)} className={BOTON_PRIMARIO}>
                      Activar
                    </button>
                  )}
                  {club.estado === 'archivado' ? null : (
                    <button type="button" aria-expanded={abierto} onClick={() => setAbiertoId(abierto ? null : club.id)} className={BOTON_ACCION}>
                      {club.estado === 'activo' ? 'Suspender o editar' : 'Editar'}
                    </button>
                  )}
                  <a href={`/panel?local=${club.id}`} className={BOTON_ACCION}>Abrir panel del club</a>
                </div>
                {abierto ? (
                  <DetalleLocal
                    key={club.id}
                    local={club}
                    ciudades={ciudades.datos ?? []}
                    onCambio={() => setVersion((v) => v + 1)}
                  />
                ) : null}
              </article>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function DetalleLocal({
  local,
  ciudades,
  onCambio,
}: {
  local: FilaLocal;
  ciudades: { id: string | null; nombre: string }[];
  onCambio: () => void;
}) {
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [suspendiendo, setSuspendiendo] = useState(false);
  const [nombre, setNombre] = useState(local.nombre);
  const [slug, setSlug] = useState(local.slug);
  const [ciudad, setCiudad] = useState(local.ciudad_id);
  const [sena, setSena] = useState('');
  const [emailTitular, setEmailTitular] = useState('');
  const [encontrados, setEncontrados] = useState<FilaPersonaEmail[] | null>(null);

  const correr = async (accion: () => Promise<void>, okTexto: string) => {
    setEnviando(true);
    setAviso(null);
    try {
      await accion();
      setAviso({ tipo: 'ok', texto: okTexto });
      onCambio();
    } catch (e) {
      setAviso({ tipo: 'error', texto: mensajeAdmin(e) });
    } finally {
      setEnviando(false);
    }
  };

  const cambiar = (estado: EstadoLocalAdmin) => {
    if (estado === 'suspendido') {
      if (!suspendiendo) return setSuspendiendo(true);
      if (motivo.trim().length < 5) return setAviso({ tipo: 'error', texto: 'Escribí el motivo (mínimo 5 caracteres).' });
      return correr(() => cambiarEstadoLocal(local.id, 'suspendido', motivo.trim()), 'Local suspendido. El motivo quedó registrado.');
    }
    setSuspendiendo(false);
    return correr(() => cambiarEstadoLocal(local.id, estado), `Estado cambiado a ${ETIQUETA_ESTADO[estado].toLowerCase()}.`);
  };

  const guardarDatos = (e: FormEvent) => {
    e.preventDefault();
    const senaNumero = Number(sena);
    if (sena.trim() === '' || !Number.isInteger(senaNumero) || senaNumero < 0 || senaNumero > 100) {
      return setAviso({ tipo: 'error', texto: 'La seña tiene que ser un número entero entre 0 y 100.' });
    }
    return correr(() => editarLocal(local.id, { nombre, slug, ciudadId: ciudad, senaPorcentaje: senaNumero }), 'Datos del local guardados.');
  };

  const buscarTitular = async (e: FormEvent) => {
    e.preventDefault();
    setAviso(null);
    try {
      setEncontrados(await buscarPersonaPorEmail(emailTitular.trim()));
    } catch (err) {
      setAviso({ tipo: 'error', texto: mensajeAdmin(err) });
    }
  };

  const asignar = (persona: FilaPersonaEmail) =>
    correr(() => reasignarTitular(local.id, persona.id), `${persona.nombre} ${persona.apellido} es ahora la titular del local. Las titulares anteriores pasaron a encargado.`);

  return (
    <section aria-labelledby="detalle-local" className="flex flex-col gap-6 border-t border-linea pt-6">
      <div className="flex flex-col gap-1">
        <h3 id="detalle-local" className="text-lg font-semibold text-texto">{local.nombre}</h3>
        <p className="text-sm text-texto-2">
          Estado actual: {ETIQUETA_ESTADO[local.estado] ?? local.estado}. Ficha pública:{' '}
          <a href={`/v/${local.slug}`} className="text-marca underline underline-offset-4">/v/{local.slug}</a>
        </p>
        <p className="text-sm text-texto-2">
          <a href={`/panel?local=${local.id}`} className="text-marca underline underline-offset-4">Abrir el panel de este local (modo soporte)</a>
          {' '}· Entrás como administración de Tuki: los cambios que hagas quedan a tu nombre.
        </p>
      </div>

      {aviso ? <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso> : null}

      <div className="flex flex-col gap-3">
        <h4 className="text-base font-semibold text-texto">Estado</h4>
        {local.estado === 'archivado' ? (
          <p className="text-base text-texto-2">Un local archivado lo administra Tuki fuera de este panel.</p>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              {(['activo', 'pendiente', 'suspendido'] as const).map((s) => (
                <button key={s} type="button" disabled={enviando || local.estado === s} onClick={() => cambiar(s)} className={BOTON_ACCION}>
                  {s === 'activo' ? 'Activar' : s === 'pendiente' ? 'Dejar pendiente' : 'Suspender'}
                </button>
              ))}
            </div>
            {suspendiendo ? (
              <div className="flex flex-col gap-2">
                <label htmlFor="admin-motivo" className={ETIQUETA}>Motivo de la suspensión</label>
                <textarea id="admin-motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} rows={3} className="w-full rounded-xl border border-control-borde bg-superficie p-3 text-base text-texto" />
                <div className="flex gap-2">
                  <button type="button" disabled={enviando} onClick={() => cambiar('suspendido')} className={BOTON_PRIMARIO}>Confirmar suspensión</button>
                  <button type="button" onClick={() => setSuspendiendo(false)} className={BOTON_ACCION}>Cancelar</button>
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>

      <form onSubmit={guardarDatos} className="flex flex-col gap-4" aria-label="Datos del local">
        <h4 className="text-base font-semibold text-texto">Datos</h4>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label htmlFor="admin-nombre" className={ETIQUETA}>Nombre</label>
            <input id="admin-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} className={CAMPO} />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="admin-slug" className={ETIQUETA}>Slug (dirección pública)</label>
            <input id="admin-slug" value={slug} onChange={(e) => setSlug(e.target.value)} className={CAMPO} />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="admin-ciudad-local" className={ETIQUETA}>Ciudad</label>
            <select id="admin-ciudad-local" value={ciudad} onChange={(e) => setCiudad(e.target.value)} className={CAMPO}>
              {ciudades.map((c) => <option key={c.id ?? ''} value={c.id ?? ''}>{c.nombre}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="admin-sena" className={ETIQUETA}>Seña (%)</label>
            <input id="admin-sena" inputMode="numeric" value={sena} onChange={(e) => setSena(e.target.value)} placeholder="0 a 100" className={CAMPO} />
            <p className="text-sm text-texto-2">Escribí el porcentaje que querés dejar. El panel no muestra el actual.</p>
          </div>
        </div>
        <div>
          <button type="submit" disabled={enviando} className={BOTON_PRIMARIO}>Guardar datos</button>
        </div>
      </form>

      <div className="flex flex-col gap-3">
        <h4 className="text-base font-semibold text-texto">Titular</h4>
        <form onSubmit={buscarTitular} role="search" className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex flex-1 flex-col gap-2">
            <label htmlFor="admin-email-titular" className={ETIQUETA}>Email de la persona</label>
            <input id="admin-email-titular" type="email" name="email" value={emailTitular} onChange={(e) => setEmailTitular(e.target.value)} autoComplete="off" spellCheck={false} className={CAMPO} />
          </div>
          <button type="submit" className={BOTON_ACCION}>Buscar</button>
        </form>
        {encontrados ? (
          encontrados.length === 0 ? (
            <Vacio>No encontramos una cuenta con ese email. La persona tiene que registrarse primero.</Vacio>
          ) : (
            <ul className="flex flex-col gap-2">
              {encontrados.map((p) => (
                <li key={p.id} className="flex flex-col gap-2 border-b border-linea pb-3 sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-base text-texto">{p.nombre} {p.apellido} · DNI {p.dni}</span>
                  <button type="button" disabled={enviando} onClick={() => asignar(p)} className={BOTON_ACCION}>Asignar como titular</button>
                </li>
              ))}
            </ul>
          )
        ) : null}
      </div>
    </section>
  );
}
