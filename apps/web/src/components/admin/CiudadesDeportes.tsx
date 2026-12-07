'use client';

import { useState, type FormEvent } from 'react';
import { BOTON_PRIMARIO, CAMPO, ETIQUETA } from '@/components/panel/datos';
import { useConsulta } from '@/components/panel/useConsulta';
import { categorias, guardarCategoria, guardarCiudad, listarCiudades, mensajeAdmin, type FilaCiudad } from '@/lib/api/admin';
import { Aviso, BOTON_ACCION, Cargando, ErrorCarga, SECCION, TITULO_SECCION, Vacio } from './comun';

type Mensaje = { tipo: 'ok' | 'error'; texto: string } | null;

export function CiudadesDeportes() {
  return (
    <div className={SECCION}>
      <h2 className={TITULO_SECCION}>Ciudades y deportes</h2>
      <Ciudades />
      <Deportes />
    </div>
  );
}

const ZONA_POR_PAIS: Record<string, { zona: string; moneda: string }> = {
  AR: { zona: 'America/Argentina/Buenos_Aires', moneda: 'ARS' },
  ES: { zona: 'Europe/Madrid', moneda: 'EUR' },
};

function Ciudades() {
  const [version, setVersion] = useState(0);
  const consulta = useConsulta(() => listarCiudades(), String(version));
  const [editando, setEditando] = useState<FilaCiudad | 'nueva' | null>(null);

  return (
    <section aria-labelledby="ciudades-titulo" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h3 id="ciudades-titulo" className="text-base font-semibold text-texto">Ciudades</h3>
        <button type="button" onClick={() => setEditando('nueva')} className={BOTON_ACCION}>Nueva ciudad</button>
      </div>
      {consulta.cargando ? <Cargando texto="Cargando ciudades…" /> : null}
      {!consulta.cargando && (consulta.error || !consulta.datos) ? (
        <ErrorCarga mensaje={consulta.error ?? 'No pudimos cargar las ciudades.'} onReintentar={() => setVersion((v) => v + 1)} />
      ) : null}
      {consulta.datos && consulta.datos.length === 0 ? <Vacio>Todavía no hay ciudades.</Vacio> : null}
      {consulta.datos && consulta.datos.length > 0 ? (
        <ul className="flex flex-col divide-y divide-linea border-y border-linea">
          {consulta.datos.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => setEditando(c)} className="flex w-full min-h-12 flex-col gap-1 py-3 text-left hover:bg-marca-suave sm:flex-row sm:items-center sm:justify-between">
                <span className="text-base font-medium text-texto">{c.nombre}, {c.provincia}</span>
                <span className="text-sm text-texto-2">
                  {c.pais} · {c.moneda} · {c.zona_horaria} · {c.activa ? 'Activa' : 'Inactiva'} · {c.locales} locales
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {editando ? (
        <FormularioCiudad
          key={editando === 'nueva' ? 'nueva' : editando.id}
          ciudad={editando === 'nueva' ? null : editando}
          onCerrar={() => setEditando(null)}
          onGuardado={() => setVersion((v) => v + 1)}
        />
      ) : null}
    </section>
  );
}

function FormularioCiudad({ ciudad, onCerrar, onGuardado }: { ciudad: FilaCiudad | null; onCerrar: () => void; onGuardado: () => void }) {
  const [slug, setSlug] = useState(ciudad?.slug ?? '');
  const [nombre, setNombre] = useState(ciudad?.nombre ?? '');
  const [provincia, setProvincia] = useState(ciudad?.provincia ?? '');
  const [pais, setPais] = useState(ciudad?.pais ?? 'AR');
  const [moneda, setMoneda] = useState(ciudad?.moneda ?? 'ARS');
  const [zona, setZona] = useState(ciudad?.zona_horaria ?? 'America/Argentina/Buenos_Aires');
  const [activa, setActiva] = useState(ciudad?.activa ?? true);
  const [aviso, setAviso] = useState<Mensaje>(null);
  const [enviando, setEnviando] = useState(false);

  const cambiarPais = (valor: string) => {
    setPais(valor);
    if (!ciudad && ZONA_POR_PAIS[valor]) {
      setMoneda(ZONA_POR_PAIS[valor].moneda);
      setZona(ZONA_POR_PAIS[valor].zona);
    }
  };

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setAviso(null);
    try {
      await guardarCiudad({ id: ciudad?.id ?? null, slug: slug.trim(), nombre, provincia, pais, moneda, zonaHoraria: zona.trim(), activa });
      setAviso({ tipo: 'ok', texto: 'Ciudad guardada.' });
      onGuardado();
    } catch (err) {
      setAviso({ tipo: 'error', texto: mensajeAdmin(err) });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={guardar} aria-label={ciudad ? `Editar ${ciudad.nombre}` : 'Nueva ciudad'} className="flex flex-col gap-4 border-t border-linea pt-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="ciudad-nombre" className={ETIQUETA}>Nombre</label>
          <input id="ciudad-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} className={CAMPO} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="ciudad-provincia" className={ETIQUETA}>Provincia o región</label>
          <input id="ciudad-provincia" value={provincia} onChange={(e) => setProvincia(e.target.value)} className={CAMPO} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="ciudad-slug" className={ETIQUETA}>Slug</label>
          <input id="ciudad-slug" value={slug} onChange={(e) => setSlug(e.target.value)} className={CAMPO} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="ciudad-pais" className={ETIQUETA}>País</label>
          <select id="ciudad-pais" value={pais} onChange={(e) => cambiarPais(e.target.value)} className={CAMPO}>
            <option value="AR">Argentina</option>
            <option value="ES">España</option>
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="ciudad-moneda" className={ETIQUETA}>Moneda</label>
          <select id="ciudad-moneda" value={moneda} onChange={(e) => setMoneda(e.target.value)} className={CAMPO}>
            <option value="ARS">ARS</option>
            <option value="EUR">EUR</option>
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="ciudad-zona" className={ETIQUETA}>Zona horaria (IANA)</label>
          <input id="ciudad-zona" value={zona} onChange={(e) => setZona(e.target.value)} autoCapitalize="none" className={CAMPO} />
        </div>
      </div>
      <label className="flex min-h-12 items-center gap-3 text-base text-texto">
        <input type="checkbox" checked={activa} onChange={(e) => setActiva(e.target.checked)} className="size-5 accent-marca" />
        Ciudad activa (visible para elegir)
      </label>
      {aviso ? <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso> : null}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCerrar} className={BOTON_ACCION}>Cerrar</button>
        <button type="submit" disabled={enviando} className={BOTON_PRIMARIO}>Guardar ciudad</button>
      </div>
    </form>
  );
}

function Deportes() {
  const [version, setVersion] = useState(0);
  const consulta = useConsulta(() => categorias(), String(version));
  const [editando, setEditando] = useState<string | null>(null);

  return (
    <section aria-labelledby="deportes-titulo" className="flex flex-col gap-4">
      <h3 id="deportes-titulo" className="text-base font-semibold text-texto">Deportes y categorías</h3>
      {consulta.cargando ? <Cargando texto="Cargando deportes…" /> : null}
      {!consulta.cargando && (consulta.error || !consulta.datos) ? (
        <ErrorCarga mensaje={consulta.error ?? 'No pudimos cargar los deportes.'} onReintentar={() => setVersion((v) => v + 1)} />
      ) : null}
      {consulta.datos && consulta.datos.length === 0 ? <Vacio>No hay deportes cargados.</Vacio> : null}
      {consulta.datos && consulta.datos.length > 0 ? (
        <ul className="flex flex-col divide-y divide-linea border-y border-linea">
          {consulta.datos.map((c) => (
            <li key={c.id} className="py-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-base text-texto">
                  {c.nombre} <span className="text-sm text-texto-2">· {c.activa ? 'Activa' : 'Inactiva'} · orden {c.orden}</span>
                </span>
                <button type="button" onClick={() => setEditando(editando === c.id ? null : c.id)} aria-expanded={editando === c.id} className={BOTON_ACCION}>
                  {editando === c.id ? 'Cerrar' : 'Editar'}
                </button>
              </div>
              {editando === c.id ? (
                <FormularioDeporte
                  key={c.id}
                  categoria={c}
                  onGuardado={() => {
                    setEditando(null);
                    setVersion((v) => v + 1);
                  }}
                />
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function FormularioDeporte({
  categoria,
  onGuardado,
}: {
  categoria: { id: string; slug: string; nombre: string; descripcion: string; icono: string; orden: number; activa: boolean };
  onGuardado: () => void;
}) {
  const [nombre, setNombre] = useState(categoria.nombre);
  const [descripcion, setDescripcion] = useState(categoria.descripcion);
  const [orden, setOrden] = useState(String(categoria.orden));
  const [activa, setActiva] = useState(categoria.activa);
  const [aviso, setAviso] = useState<Mensaje>(null);
  const [enviando, setEnviando] = useState(false);

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    const ordenNumero = Number(orden);
    if (!Number.isInteger(ordenNumero) || ordenNumero < 0 || ordenNumero > 999) {
      return setAviso({ tipo: 'error', texto: 'El orden tiene que ser un número entero de 0 a 999.' });
    }
    setEnviando(true);
    setAviso(null);
    try {
      await guardarCategoria({ id: categoria.id, slug: categoria.slug, nombre, descripcion, icono: categoria.icono, orden: ordenNumero, activa });
      onGuardado();
    } catch (err) {
      setAviso({ tipo: 'error', texto: mensajeAdmin(err) });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={guardar} aria-label={`Editar ${categoria.nombre}`} className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="flex flex-col gap-2">
        <label htmlFor={`dep-nombre-${categoria.id}`} className={ETIQUETA}>Nombre</label>
        <input id={`dep-nombre-${categoria.id}`} value={nombre} onChange={(e) => setNombre(e.target.value)} className={CAMPO} />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={`dep-orden-${categoria.id}`} className={ETIQUETA}>Orden</label>
        <input id={`dep-orden-${categoria.id}`} inputMode="numeric" value={orden} onChange={(e) => setOrden(e.target.value)} className={CAMPO} />
      </div>
      <div className="flex flex-col gap-2 sm:col-span-2">
        <label htmlFor={`dep-desc-${categoria.id}`} className={ETIQUETA}>Descripción</label>
        <input id={`dep-desc-${categoria.id}`} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} className={CAMPO} />
      </div>
      <label className="flex min-h-12 items-center gap-3 text-base text-texto sm:col-span-2">
        <input type="checkbox" checked={activa} onChange={(e) => setActiva(e.target.checked)} className="size-5 accent-marca" />
        Activa (los locales la pueden elegir)
      </label>
      {aviso ? <div className="sm:col-span-2"><Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso></div> : null}
      <div className="sm:col-span-2">
        <button type="submit" disabled={enviando} className={BOTON_PRIMARIO}>Guardar deporte</button>
      </div>
    </form>
  );
}
