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

const ESTADOS = ['pendiente', 'activo', 'suspendido', 'archivado'] as const;
const ETIQUETA_ESTADO: Record<string, string> = {
  pendiente: 'Pendiente (oculto)',
  activo: 'Activo (publicado)',
  suspendido: 'Suspendido',
  archivado: 'Archivado',
};

export function Locales() {
  const [version, setVersion] = useState(0);
  const [textoBusqueda, setTextoBusqueda] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [estado, setEstado] = useState('');
  const [ciudadId, setCiudadId] = useState('');
  const [seleccionadoId, setSeleccionadoId] = useState<string | null>(null);

  const ciudades = useConsulta(() => listarCiudades(), 'ciudades');
  const locales = useConsulta(
    () => listarLocales({ busqueda, estado: estado || null, ciudadId: ciudadId || null }),
    JSON.stringify([busqueda, estado, ciudadId, version]),
  );

  const lista = locales.datos ?? [];
  const seleccionado = lista.find((l) => l.id === seleccionadoId) ?? null;

  const buscar = (e: FormEvent) => {
    e.preventDefault();
    setBusqueda(textoBusqueda.trim());
  };

  return (
    <div className={SECCION}>
      <h2 className={TITULO_SECCION}>Locales</h2>

      <form onSubmit={buscar} role="search" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-2">
          <label htmlFor="admin-busqueda" className={ETIQUETA}>Nombre o slug</label>
          <div className="flex gap-2">
            <input id="admin-busqueda" type="search" value={textoBusqueda} onChange={(e) => setTextoBusqueda(e.target.value)} className={CAMPO} />
            <button type="submit" className={BOTON_ACCION}>Buscar</button>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="admin-estado" className={ETIQUETA}>Estado</label>
          <select id="admin-estado" value={estado} onChange={(e) => setEstado(e.target.value)} className={CAMPO}>
            <option value="">Todos</option>
            {ESTADOS.map((s) => <option key={s} value={s}>{ETIQUETA_ESTADO[s]}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="admin-ciudad" className={ETIQUETA}>Ciudad</label>
          <select id="admin-ciudad" value={ciudadId} onChange={(e) => setCiudadId(e.target.value)} className={CAMPO}>
            <option value="">Todas</option>
            {(ciudades.datos ?? []).map((c) => <option key={c.id} value={c.id ?? ''}>{c.nombre}</option>)}
          </select>
        </div>
      </form>

      {locales.cargando ? <Cargando texto="Buscando locales…" /> : null}
      {!locales.cargando && (locales.error || !locales.datos) ? (
        <ErrorCarga mensaje={locales.error ?? 'No pudimos cargar los locales.'} onReintentar={() => setVersion((v) => v + 1)} />
      ) : null}
      {!locales.cargando && locales.datos && lista.length === 0 ? <Vacio>No hay locales con esos filtros.</Vacio> : null}

      {!locales.cargando && lista.length > 0 ? (
        <ul className="flex flex-col divide-y divide-linea border-y border-linea">
          {lista.map((l) => (
            <li key={l.id}>
              <button
                type="button"
                onClick={() => setSeleccionadoId(l.id)}
                aria-current={seleccionadoId === l.id ? 'true' : undefined}
                className="flex w-full min-h-12 flex-col gap-1 py-3 text-left hover:bg-marca-suave sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="text-base font-medium text-texto">{l.nombre}</span>
                <span className="text-sm text-texto-2">
                  {l.ciudad} · {ETIQUETA_ESTADO[l.estado] ?? l.estado} · {l.canchas} canchas · {l.titulares} titulares
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {seleccionado ? (
        <DetalleLocal
          key={seleccionado.id}
          local={seleccionado}
          ciudades={ciudades.datos ?? []}
          onCambio={() => setVersion((v) => v + 1)}
        />
      ) : null}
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
            <input id="admin-email-titular" type="email" value={emailTitular} onChange={(e) => setEmailTitular(e.target.value)} autoComplete="off" className={CAMPO} />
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
