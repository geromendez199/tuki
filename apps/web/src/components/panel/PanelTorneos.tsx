'use client';

import { useState } from 'react';
import { CabeceraVista } from './CabeceraVista';
import { BOTON_PRIMARIO, BOTON_SECUNDARIO } from './datos';
import { FormularioTorneo } from './FormularioTorneo';
import { Hoja } from './Hoja';
import { InscriptosTorneo } from './InscriptosTorneo';
import { usePanel } from './PanelProvider';
import { useConsulta } from './useConsulta';
import {
  cambiarEstadoTorneo,
  ETIQUETA_ESTADO_TORNEO,
  listarDeportes,
  listarTorneosDelLocal,
  NIVELES_TORNEO,
  type DestinoTorneo,
  type EstadoTorneo,
  type TorneoPanel,
} from '@/lib/api/panel';
import { fechaHoraLocal, importe } from '@/lib/publico';
import { ErrorPanel } from '@/types/panel';
import { Icono } from '@/components/Icon';
import { EsqueletoFilas } from '@/components/ui/Esqueleto';
import { EstadoError } from '@/components/ui/EstadoError';
import { EstadoVacio } from '@/components/ui/EstadoVacio';

type Accion = { destino: DestinoTorneo; texto: string; primaria?: boolean; confirmar?: string };

// Las transiciones son las del servidor (privado.transicion_torneo_valida). "Despublicar" lo saca de la lista pública (estado pausado).
const ACCIONES: Record<EstadoTorneo, Accion[]> = {
  borrador: [{ destino: 'publicado', texto: 'Publicar', primaria: true }],
  en_revision: [],
  publicado: [
    { destino: 'inscripciones_abiertas', texto: 'Abrir inscripciones', primaria: true },
    { destino: 'pausado', texto: 'Despublicar', confirmar: 'Tocá de nuevo para despublicar' },
  ],
  inscripciones_abiertas: [
    { destino: 'cerrado', texto: 'Cerrar inscripciones', primaria: true },
    { destino: 'pausado', texto: 'Despublicar', confirmar: 'Tocá de nuevo para despublicar' },
  ],
  cerrado: [
    { destino: 'en_curso', texto: 'Empezar el torneo', primaria: true },
    { destino: 'pausado', texto: 'Despublicar', confirmar: 'Tocá de nuevo para despublicar' },
  ],
  en_curso: [{ destino: 'finalizado', texto: 'Finalizar el torneo', primaria: true, confirmar: 'Tocá de nuevo para finalizar' }],
  finalizado: [],
  pausado: [{ destino: 'publicado', texto: 'Volver a publicar', primaria: true }],
};

const EDITABLES: EstadoTorneo[] = ['borrador', 'publicado', 'en_revision'];

const CLASE_ESTADO: Record<EstadoTorneo, string> = {
  borrador: 'bg-superficie-hundida text-texto-2',
  en_revision: 'bg-alerta-suave text-alerta',
  publicado: 'bg-marca-suave text-marca',
  inscripciones_abiertas: 'bg-ok-suave text-ok',
  cerrado: 'bg-superficie-hundida text-texto',
  en_curso: 'bg-marca-suave text-marca',
  finalizado: 'bg-superficie-hundida text-texto-2',
  pausado: 'bg-alerta-suave text-alerta',
};

/** Torneos del local: crear y editar, publicar o despublicar, y atender a los equipos inscriptos. Titular y encargado. */
export function PanelTorneos() {
  const { ficha, hoy, carga, reintentar, avisar } = usePanel();
  const [version, setVersion] = useState(0);
  const [editando, setEditando] = useState<TorneoPanel | 'nuevo' | null>(null);
  const [inscriptos, setInscriptos] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [armado, setArmado] = useState<string | null>(null);

  const consulta = useConsulta(
    async () => {
      if (!ficha) return { torneos: [] as TorneoPanel[], deportes: [] as Array<{ id: string; nombre: string }> };
      const [torneos, deportes] = await Promise.all([listarTorneosDelLocal(ficha), listarDeportes()]);
      return { torneos, deportes };
    },
    JSON.stringify([ficha?.id ?? null, version]),
  );

  if (carga === 'error') return <EstadoError mensaje="No pudimos cargar el panel." onReintentar={reintentar} />;
  if (!ficha) return <EsqueletoFilas />;

  const torneos = consulta.datos?.torneos ?? [];
  const deportes = consulta.datos?.deportes ?? [];
  const abierto = torneos.find((t) => t.id === inscriptos) ?? null;
  const refrescar = () => setVersion((v) => v + 1);

  const ejecutar = async (t: TorneoPanel, a: Accion) => {
    const clave = `${t.id}:${a.destino}`;
    if (a.confirmar && armado !== clave) {
      setArmado(clave);
      return;
    }
    if (ocupado) return;
    setOcupado(clave);
    try {
      const estado = await cambiarEstadoTorneo(t.id, a.destino);
      if (estado === 'en_revision') avisar('Quedó en revisión: Tuki lo aprueba antes de mostrarlo al público.', 'aviso');
      else avisar(`${t.nombre}: ${ETIQUETA_ESTADO_TORNEO[estado].toLowerCase()}.`);
      setArmado(null);
      refrescar();
    } catch (e) {
      avisar(e instanceof ErrorPanel ? e.message : 'No pudimos cambiar el estado. Probá de nuevo.', 'error');
      refrescar();
    } finally {
      setOcupado(null);
    }
  };

  const cerrarFormulario = () => setEditando(null);

  return (
    <div className="flex flex-col gap-6">
      <CabeceraVista
        titulo="Torneos"
        contexto={`${ficha.nombre} · armá torneos, publicalos y atendé las inscripciones`}
        acciones={
          <button type="button" onClick={() => setEditando('nuevo')} disabled={consulta.cargando || deportes.length === 0} className={BOTON_PRIMARIO}>
            <Icono nombre="mas" className="size-5" />
            Crear torneo
          </button>
        }
      />

      {consulta.cargando ? <EsqueletoFilas /> : null}
      {!consulta.cargando && consulta.error ? <EstadoError mensaje={consulta.error} onReintentar={refrescar} /> : null}
      {!consulta.cargando && !consulta.error && torneos.length === 0 ? (
        <EstadoVacio
          icono="torneo"
          titulo="Todavía no armaste ningún torneo"
          texto="Cargá los datos y las bases, publicalo y abrí las inscripciones. Los equipos se anotan desde la página del torneo y vos los confirmás."
          accion={{ texto: 'Crear el primer torneo', onClick: () => setEditando('nuevo') }}
        />
      ) : null}

      {!consulta.cargando && !consulta.error && torneos.length > 0 ? (
        <>
          <p aria-live="polite" className="text-sm text-texto-2">{torneos.length} {torneos.length === 1 ? 'torneo' : 'torneos'}</p>
          <ul className="flex flex-col divide-y divide-linea border-y border-linea">
            {torneos.map((t) => {
              const nivel = NIVELES_TORNEO.find((n) => n.valor === t.nivel)?.texto ?? t.nivel;
              const inscriptosTotal = t.pendientes + t.confirmadas;
              return (
                <li key={t.id} className="flex flex-col gap-4 py-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-col gap-1">
                      <h2 className="text-lg font-semibold tracking-tight text-texto">{t.nombre}</h2>
                      <p className="text-sm text-texto-2">{t.deporte} · {nivel} · {fechaHoraLocal(t.inicio, ficha.zonaHoraria)}</p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-sm font-medium ${CLASE_ESTADO[t.estado]}`}>{ETIQUETA_ESTADO_TORNEO[t.estado]}</span>
                  </div>
                  <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                    <div className="flex flex-col gap-1">
                      <dt className="text-texto-2">Equipos</dt>
                      <dd className="text-base font-semibold text-texto tabular-nums">{inscriptosTotal} de {t.cupos}</dd>
                    </div>
                    <div className="flex flex-col gap-1">
                      <dt className="text-texto-2">Por confirmar</dt>
                      <dd className="text-base font-semibold text-texto tabular-nums">{t.pendientes}</dd>
                    </div>
                    <div className="flex flex-col gap-1">
                      <dt className="text-texto-2">Inscripción</dt>
                      <dd className="text-base font-semibold text-texto tabular-nums">{t.precioCentavos ? importe(t.precioCentavos, ficha.moneda) : 'Sin costo'}</dd>
                    </div>
                    <div className="flex flex-col gap-1">
                      <dt className="text-texto-2">Cierre</dt>
                      <dd className="text-base text-texto">{fechaHoraLocal(t.cierreInscripcion, ficha.zonaHoraria)}</dd>
                    </div>
                  </dl>
                  {t.estado === 'en_revision' ? <p className="text-sm text-texto-2">Tuki revisa los torneos antes de mostrarlos. Te avisamos acá cuando se apruebe.</p> : null}
                  {t.estado === 'inscripciones_abiertas' || t.estado === 'cerrado' || t.estado === 'en_curso' ? (
                    <p className="text-sm text-texto-2">Para cambiar los datos, despublicalo primero. Los equipos ya inscriptos se conservan.</p>
                  ) : null}
                  <div className="flex flex-wrap gap-3">
                    {inscriptosTotal > 0 || t.estado === 'inscripciones_abiertas' ? (
                      <button type="button" onClick={() => setInscriptos(t.id)} className={BOTON_SECUNDARIO}>
                        Inscriptos ({inscriptosTotal})<span className="sr-only"> de {t.nombre}</span>
                      </button>
                    ) : null}
                    {EDITABLES.includes(t.estado) ? (
                      <button type="button" onClick={() => setEditando(t)} className={BOTON_SECUNDARIO}>
                        Editar<span className="sr-only"> {t.nombre}</span>
                      </button>
                    ) : null}
                    {ACCIONES[t.estado].map((a) => {
                      const clave = `${t.id}:${a.destino}`;
                      const pidiendo = armado === clave;
                      return (
                        <button
                          key={a.destino}
                          type="button"
                          disabled={ocupado !== null}
                          onClick={() => ejecutar(t, a)}
                          className={a.primaria && !pidiendo ? BOTON_PRIMARIO : pidiendo ? 'inline-flex min-h-12 items-center justify-center rounded-full bg-error px-6 text-base font-semibold text-fondo disabled:opacity-60' : BOTON_SECUNDARIO}
                        >
                          {ocupado === clave ? 'Guardando…' : pidiendo ? a.confirmar : a.texto}
                          <span className="sr-only"> {t.nombre}</span>
                        </button>
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      ) : null}

      <Hoja abierta={editando !== null} onCerrar={cerrarFormulario} titulo={editando && editando !== 'nuevo' ? 'Editar torneo' : 'Crear torneo'}>
        {editando !== null ? (
          <FormularioTorneo
            ficha={ficha}
            hoy={hoy}
            torneo={editando === 'nuevo' ? null : editando}
            deportes={deportes}
            onGuardado={() => {
              cerrarFormulario();
              refrescar();
            }}
            onCancelar={cerrarFormulario}
          />
        ) : null}
      </Hoja>

      <Hoja abierta={abierto !== null} onCerrar={() => setInscriptos(null)} titulo={abierto ? `Inscriptos · ${abierto.nombre}` : 'Inscriptos'}>
        {abierto ? <InscriptosTorneo ficha={ficha} torneo={abierto} onCambio={refrescar} /> : null}
      </Hoja>
    </div>
  );
}
