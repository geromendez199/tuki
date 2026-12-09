'use client';

import { useState, type FormEvent } from 'react';
import { useConsulta } from '@/components/panel/useConsulta';
import {
  ajustesModeracion,
  guardarAjustesModeracion,
  fotosPendientes,
  logosPendientes,
  mensajeAdmin,
  moderarFoto,
  listarReportes,
  listarResenasReportadas,
  moderarResenaAdmin,
  moderarLogo,
  resolverReporte,
  type AjustesModeracion,
} from '@/lib/api/admin';
import { Aviso, BOTON_ACCION, Cargando, ErrorCarga, SECCION, Vacio, fechaCorta } from './comun';

export function Moderacion() {
  return (
    <div className={SECCION}>
      <Ajustes />
      <ColaFotos />
      <ColaLogos />
      <ColaResenas />
      <ColaReportes />
    </div>
  );
}

function Ajustes() {
  const [version, setVersion] = useState(0);
  const consulta = useConsulta(() => ajustesModeracion(), String(version));
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [borrador, setBorrador] = useState<AjustesModeracion | null>(null);

  if (consulta.cargando) return <Cargando texto="Cargando ajustes…" />;
  if (consulta.error || !consulta.datos) {
    return <ErrorCarga mensaje={consulta.error ?? 'No pudimos cargar los ajustes.'} onReintentar={() => setVersion((v) => v + 1)} />;
  }

  const actual = borrador ?? consulta.datos;

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setAviso(null);
    try {
      await guardarAjustesModeracion(actual);
      setBorrador(null);
      setAviso({ tipo: 'ok', texto: 'Ajustes guardados.' });
      setVersion((v) => v + 1);
    } catch (err) {
      setAviso({ tipo: 'error', texto: mensajeAdmin(err) });
    } finally {
      setEnviando(false);
    }
  };

  const opciones: { campo: keyof AjustesModeracion; etiqueta: string; ayuda: string }[] = [
    { campo: 'moderar_fotos', etiqueta: 'Moderar fotos de los locales', ayuda: 'Las fotos nuevas quedan pendientes hasta que las aprobás.' },
    { campo: 'moderar_logos', etiqueta: 'Moderar logos', ayuda: 'Los logos nuevos no se muestran hasta que los aprobás.' },
    { campo: 'moderar_torneos', etiqueta: 'Moderar torneos', ayuda: 'Los torneos pasan por revisión antes de publicarse.' },
  ];

  return (
    <form onSubmit={guardar} className="flex flex-col gap-4" aria-label="Ajustes de moderación">
      <h3 className="text-base font-semibold text-texto">Ajustes</h3>
      {opciones.map((o) => (
        <label key={o.campo} className="flex min-h-12 items-start gap-3 text-base text-texto">
          <input
            type="checkbox"
            checked={actual[o.campo]}
            onChange={(e) => setBorrador({ ...actual, [o.campo]: e.target.checked })}
            className="mt-1 size-5 shrink-0 accent-marca"
          />
          <span>
            {o.etiqueta}
            <span className="block text-sm text-texto-2">{o.ayuda}</span>
          </span>
        </label>
      ))}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <button type="submit" disabled={enviando || !borrador} className={BOTON_ACCION}>
          Guardar ajustes
        </button>
        {borrador ? <p className="text-sm text-texto-2">Hay cambios sin guardar.</p> : null}
      </div>
      {aviso ? <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso> : null}
    </form>
  );
}

function ColaFotos() {
  const [version, setVersion] = useState(0);
  const consulta = useConsulta(() => fotosPendientes(), String(version));
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  const [enviando, setEnviando] = useState(false);

  const decidir = async (id: string, estado: 'aprobada' | 'oculta') => {
    setEnviando(true);
    setAviso(null);
    try {
      await moderarFoto(id, estado);
      setAviso({ tipo: 'ok', texto: estado === 'aprobada' ? 'Foto aprobada.' : 'Foto ocultada.' });
      setVersion((v) => v + 1);
    } catch (err) {
      setAviso({ tipo: 'error', texto: mensajeAdmin(err) });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section aria-labelledby="cola-fotos" className="flex flex-col gap-3">
      <h3 id="cola-fotos" className="text-base font-semibold text-texto">Fotos pendientes</h3>
      {consulta.cargando ? <Cargando texto="Cargando fotos…" /> : null}
      {!consulta.cargando && (consulta.error || !consulta.datos) ? (
        <ErrorCarga mensaje={consulta.error ?? 'No pudimos cargar las fotos.'} onReintentar={() => setVersion((v) => v + 1)} />
      ) : null}
      {!consulta.cargando && consulta.datos && consulta.datos.length === 0 ? <Vacio>No hay fotos esperando revisión.</Vacio> : null}
      {consulta.datos && consulta.datos.length > 0 ? (
        <ul className="flex flex-col divide-y divide-linea border-y border-linea">
          {consulta.datos.map((f) => (
            <li key={f.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-base text-texto">
                {(f.venues as { nombre: string } | null)?.nombre ?? 'Local sin nombre'} · posición {f.orden} · subida {fechaCorta(f.creado_en)}
              </span>
              <div className="flex gap-2">
                <button type="button" disabled={enviando} onClick={() => decidir(f.id, 'aprobada')} className={BOTON_ACCION}>Aprobar</button>
                <button type="button" disabled={enviando} onClick={() => decidir(f.id, 'oculta')} className={BOTON_ACCION}>Ocultar</button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {aviso ? <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso> : null}
    </section>
  );
}

function ColaLogos() {
  const [version, setVersion] = useState(0);
  const consulta = useConsulta(() => logosPendientes(), String(version));
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  const [enviando, setEnviando] = useState(false);

  const decidir = async (venueId: string, estado: 'aprobado' | 'oculto') => {
    setEnviando(true);
    setAviso(null);
    try {
      await moderarLogo(venueId, estado);
      setAviso({ tipo: 'ok', texto: estado === 'aprobado' ? 'Logo aprobado.' : 'Logo ocultado.' });
      setVersion((v) => v + 1);
    } catch (err) {
      setAviso({ tipo: 'error', texto: mensajeAdmin(err) });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section aria-labelledby="cola-logos" className="flex flex-col gap-3">
      <h3 id="cola-logos" className="text-base font-semibold text-texto">Logos pendientes</h3>
      {consulta.cargando ? <Cargando texto="Cargando logos…" /> : null}
      {!consulta.cargando && (consulta.error || !consulta.datos) ? (
        <ErrorCarga mensaje={consulta.error ?? 'No pudimos cargar los logos.'} onReintentar={() => setVersion((v) => v + 1)} />
      ) : null}
      {!consulta.cargando && consulta.datos && consulta.datos.length === 0 ? <Vacio>No hay logos esperando revisión.</Vacio> : null}
      {consulta.datos && consulta.datos.length > 0 ? (
        <ul className="flex flex-col divide-y divide-linea border-y border-linea">
          {consulta.datos.map((l) => (
            <li key={l.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-base text-texto">{l.nombre} <span className="text-sm text-texto-2">/{l.slug}</span></span>
              <div className="flex gap-2">
                <button type="button" disabled={enviando} onClick={() => decidir(l.id, 'aprobado')} className={BOTON_ACCION}>Aprobar</button>
                <button type="button" disabled={enviando} onClick={() => decidir(l.id, 'oculto')} className={BOTON_ACCION}>Ocultar</button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {aviso ? <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso> : null}
    </section>
  );
}

function ColaReportes() {
  const [version, setVersion] = useState(0);
  const consulta = useConsulta(async () => (await listarReportes('abierto')).filter((r) => r.tipo !== 'resena'), String(version));
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  const [enviando, setEnviando] = useState(false);

  const decidir = async (id: string, estado: 'resuelto' | 'descartado') => {
    setEnviando(true);
    setAviso(null);
    try {
      await resolverReporte(id, estado);
      setAviso({ tipo: 'ok', texto: estado === 'resuelto' ? 'Reporte marcado como resuelto.' : 'Reporte descartado.' });
      setVersion((v) => v + 1);
    } catch (err) {
      setAviso({ tipo: 'error', texto: mensajeAdmin(err) });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section aria-labelledby="cola-reportes" className="flex flex-col gap-3">
      <h3 id="cola-reportes" className="text-base font-semibold text-texto">Reportes abiertos</h3>
      {consulta.cargando ? <Cargando texto="Cargando reportes…" /> : null}
      {!consulta.cargando && (consulta.error || !consulta.datos) ? (
        <ErrorCarga mensaje={consulta.error ?? 'No pudimos cargar los reportes.'} onReintentar={() => setVersion((v) => v + 1)} />
      ) : null}
      {!consulta.cargando && consulta.datos && consulta.datos.length === 0 ? <Vacio>No hay reportes abiertos.</Vacio> : null}
      {consulta.datos && consulta.datos.length > 0 ? (
        <ul className="flex flex-col divide-y divide-linea border-y border-linea">
          {consulta.datos.map((r) => (
            <li key={r.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-base text-texto">
                {r.tipo} · {r.motivo} <span className="text-sm text-texto-2">· {fechaCorta(r.creado_en)}</span>
              </span>
              <div className="flex gap-2">
                <button type="button" disabled={enviando} onClick={() => decidir(r.id, 'resuelto')} className={BOTON_ACCION}>Resolver</button>
                <button type="button" disabled={enviando} onClick={() => decidir(r.id, 'descartado')} className={BOTON_ACCION}>Descartar</button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {aviso ? <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso> : null}
    </section>
  );
}

type EstadoCola = 'abierto' | 'resuelto' | 'descartado';
const ETIQUETA_COLA: Record<EstadoCola, string> = { abierto: 'Abiertos', resuelto: 'Resueltos', descartado: 'Descartados' };

/** Reseñas reportadas: el contenido, el local y el motivo. Ocultar no borra; restaurar la vuelve a mostrar. */
function ColaResenas() {
  const [version, setVersion] = useState(0);
  const [estadoCola, setEstadoCola] = useState<EstadoCola>('abierto');
  const consulta = useConsulta(() => listarResenasReportadas(estadoCola), `${version}-${estadoCola}`);
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [armada, setArmada] = useState<string | null>(null);

  const ocultarORestaurar = async (resenaId: string, oculta: boolean) => {
    const clave = `${oculta ? 'ocultar' : 'restaurar'}-${resenaId}`;
    if (oculta && armada !== clave) {
      setArmada(clave);
      return;
    }
    setArmada(null);
    setEnviando(true);
    setAviso(null);
    try {
      await moderarResenaAdmin(resenaId, oculta);
      setAviso({ tipo: 'ok', texto: oculta ? 'Reseña oculta. Sus reportes quedaron resueltos.' : 'Reseña restaurada: vuelve a verse en la ficha.' });
      setVersion((v) => v + 1);
    } catch (err) {
      setAviso({ tipo: 'error', texto: mensajeAdmin(err) });
    } finally {
      setEnviando(false);
    }
  };

  const descartar = async (reporteId: string) => {
    setEnviando(true);
    setAviso(null);
    try {
      await resolverReporte(reporteId, 'descartado');
      setAviso({ tipo: 'ok', texto: 'Reporte descartado. La reseña sigue visible.' });
      setVersion((v) => v + 1);
    } catch (err) {
      setAviso({ tipo: 'error', texto: mensajeAdmin(err) });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section aria-labelledby="cola-resenas" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="cola-resenas" className="text-base font-semibold text-texto">Reseñas reportadas</h3>
        <label className="flex items-center gap-2 text-sm text-texto-2">
          Mostrar
          <select value={estadoCola} onChange={(e) => setEstadoCola(e.target.value as EstadoCola)} className="min-h-12 rounded-sm border border-control-borde bg-superficie px-3 text-base text-texto">
            {(Object.keys(ETIQUETA_COLA) as EstadoCola[]).map((e) => (
              <option key={e} value={e}>{ETIQUETA_COLA[e]}</option>
            ))}
          </select>
        </label>
      </div>
      {consulta.cargando ? <Cargando texto="Cargando reseñas reportadas…" /> : null}
      {!consulta.cargando && (consulta.error || !consulta.datos) ? (
        <ErrorCarga mensaje={consulta.error ?? 'No pudimos cargar las reseñas reportadas.'} onReintentar={() => setVersion((v) => v + 1)} />
      ) : null}
      {!consulta.cargando && consulta.datos && consulta.datos.length === 0 ? <Vacio>No hay reseñas reportadas en este estado.</Vacio> : null}
      {consulta.datos && consulta.datos.length > 0 ? (
        <ul className="flex flex-col divide-y divide-linea border-y border-linea">
          {consulta.datos.map((r) => (
            <li key={r.reporte_id} className="flex flex-col gap-3 py-4">
              <div className="flex flex-col gap-1">
                <p className="text-base text-texto">
                  <span className="font-semibold">{r.local}</span> · {r.puntaje} de 5 · {r.autor}
                  {r.oculta ? <span className="ml-2 rounded-sm bg-superficie-hundida px-2 py-1 text-sm font-semibold text-texto">Oculta</span> : null}
                </p>
                <p className="max-w-prose text-base text-texto">{r.comentario ?? 'Sin comentario.'}</p>
                <p className="text-sm text-texto-2">
                  Motivo del reporte: {r.motivo} · {fechaCorta(r.reportado_en)} · {r.total_reportes} {r.total_reportes === 1 ? 'reporte' : 'reportes'} en total
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {r.oculta ? (
                  <button type="button" disabled={enviando} onClick={() => ocultarORestaurar(r.resena_id, false)} className={BOTON_ACCION}>Restaurar reseña</button>
                ) : (
                  <button type="button" disabled={enviando} onClick={() => ocultarORestaurar(r.resena_id, true)} className={BOTON_ACCION}>
                    {armada === `ocultar-${r.resena_id}` ? 'Tocá de nuevo para ocultar' : 'Ocultar reseña'}
                  </button>
                )}
                {r.reporte_estado === 'abierto' ? (
                  <button type="button" disabled={enviando} onClick={() => descartar(r.reporte_id)} className={BOTON_ACCION}>Descartar reporte</button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {aviso ? <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso> : null}
    </section>
  );
}
