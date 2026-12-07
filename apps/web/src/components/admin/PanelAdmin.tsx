'use client';

import Link from 'next/link';
import { notFound, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { cerrarSesion } from '@/lib/api/panel';
import { soyAdmin } from '@/lib/api/admin';
import { Ajustes, type AjusteId } from './Ajustes';
import { Cargando, ErrorCarga } from './comun';
import { Clubes, type FiltroClubes } from './Clubes';
import { Inicio } from './Inicio';
import { Usuarios } from './Usuarios';

export type Seccion = 'inicio' | 'clubes' | 'usuarios' | 'ajustes';

/** Destino de navegación. `n` cambia en cada salto para volver a montar la sección con los filtros pedidos. */
export type Destino = { seccion: Seccion; filtroClubes?: FiltroClubes; ajuste?: AjusteId; n: number };

const SECCIONES: { id: Seccion; etiqueta: string; ayuda: string }[] = [
  { id: 'inicio', etiqueta: 'Inicio', ayuda: 'Números y accesos rápidos' },
  { id: 'clubes', etiqueta: 'Clubes', ayuda: 'Aprobar, editar y suspender' },
  { id: 'usuarios', etiqueta: 'Usuarios', ayuda: 'Buscar personas y claves' },
  { id: 'ajustes', etiqueta: 'Ajustes', ayuda: 'Ciudades, reportes y más' },
];

/**
 * Panel General Tuki. La sesión vive en el navegador: esta pantalla pregunta a la base
 * (admin_soy_admin_general) y, si la cuenta no es admin_general, responde 404.
 * La protección real son las RPC: cada una valida privado.es_super_admin() antes de leer o escribir.
 */
export function PanelAdmin() {
  const [estado, setEstado] = useState<'verificando' | 'admin' | 'sin_acceso' | 'error'>('verificando');
  const [reintentos, setReintentos] = useState(0);
  const [destino, setDestino] = useState<Destino>({ seccion: 'inicio', n: 0 });
  const botones = useRef<Partial<Record<Seccion, HTMLButtonElement | null>>>({});
  const router = useRouter();
  const [saliendo, setSaliendo] = useState(false);

  const salir = async () => {
    setSaliendo(true);
    try {
      await cerrarSesion();
      router.push('/');
    } catch {
      setSaliendo(false);
    }
  };

  useEffect(() => {
    let vigente = true;
    soyAdmin()
      .then((ok) => {
        if (vigente) setEstado(ok ? 'admin' : 'sin_acceso');
      })
      .catch(() => {
        if (vigente) setEstado('error');
      });
    return () => {
      vigente = false;
    };
  }, [reintentos]);

  if (estado === 'sin_acceso') notFound();
  if (estado === 'verificando') return <Cargando texto="Verificando tu acceso…" />;
  if (estado === 'error') {
    return (
      <ErrorCarga
        mensaje="No pudimos verificar tu acceso. Revisá la conexión."
        onReintentar={() => {
          setEstado('verificando');
          setReintentos((n) => n + 1);
        }}
      />
    );
  }

  const ir = (d: Omit<Destino, 'n'>) => setDestino((previo) => ({ ...d, n: previo.n + 1 }));
  const indice = SECCIONES.findIndex((s) => s.id === destino.seccion);

  const teclado = (e: KeyboardEvent<HTMLButtonElement>) => {
    const paso = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!paso) return;
    e.preventDefault();
    const siguiente = SECCIONES[(indice + paso + SECCIONES.length) % SECCIONES.length];
    if (!siguiente) return;
    ir({ seccion: siguiente.id });
    botones.current[siguiente.id]?.focus();
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3 border-b border-linea pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold tracking-tight text-texto">Panel General Tuki</h1>
          <p className="text-base text-texto-2">Administración de la plataforma: clubes, personas y configuración.</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
          <Link
            href="/"
            className="inline-flex min-h-12 w-full items-center justify-center rounded-full border border-control-borde px-5 text-base font-medium text-texto hover:bg-marca-suave sm:w-auto"
          >
            Volver a la web
          </Link>
          <button
            type="button"
            onClick={salir}
            disabled={saliendo}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-full border border-control-borde px-5 text-base font-medium text-texto hover:bg-marca-suave disabled:opacity-60 sm:w-auto"
          >
            {saliendo ? 'Cerrando sesión…' : 'Cerrar sesión'}
          </button>
        </div>
      </header>

      <nav aria-label="Secciones del panel">
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {SECCIONES.map((s) => {
            const activa = s.id === destino.seccion;
            return (
              <li key={s.id}>
                <button
                  ref={(el) => {
                    botones.current[s.id] = el;
                  }}
                  type="button"
                  aria-current={activa ? 'page' : undefined}
                  onKeyDown={teclado}
                  onClick={() => ir({ seccion: s.id })}
                  className={`flex min-h-20 w-full flex-col items-start justify-center gap-1 rounded-2xl border px-4 py-3 text-left transition-colors duration-300 ${
                    activa
                      ? 'border-marca bg-marca text-sobre-marca'
                      : 'border-linea bg-superficie text-texto hover:bg-marca-suave'
                  }`}
                >
                  <span className="text-lg font-semibold">{s.etiqueta}</span>
                  <span className={`text-sm ${activa ? 'text-sobre-marca' : 'text-texto-2'}`}>{s.ayuda}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="min-w-0" aria-live="polite">
        {destino.seccion === 'inicio' ? <Inicio key={`inicio-${destino.n}`} onIr={ir} /> : null}
        {destino.seccion === 'clubes' ? <Clubes key={`clubes-${destino.n}`} filtroInicial={destino.filtroClubes ?? 'todos'} /> : null}
        {destino.seccion === 'usuarios' ? <Usuarios key={`usuarios-${destino.n}`} /> : null}
        {destino.seccion === 'ajustes' ? <Ajustes key={`ajustes-${destino.n}`} ajusteInicial={destino.ajuste ?? null} /> : null}
      </div>
    </div>
  );
}
