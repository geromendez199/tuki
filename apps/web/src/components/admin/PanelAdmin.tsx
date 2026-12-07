'use client';

import { notFound } from 'next/navigation';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { soyAdmin } from '@/lib/api/admin';
import { Auditoria } from './Auditoria';
import { CiudadesDeportes } from './CiudadesDeportes';
import { Cargando, ErrorCarga } from './comun';
import { Locales } from './Locales';
import { Moderacion } from './Moderacion';
import { PlanesComisiones } from './PlanesComisiones';
import { Resumen } from './Resumen';
import { Usuarios } from './Usuarios';

const PESTANAS = [
  { id: 'resumen', etiqueta: 'Resumen', Vista: Resumen },
  { id: 'locales', etiqueta: 'Locales', Vista: Locales },
  { id: 'moderacion', etiqueta: 'Moderación y ajustes', Vista: Moderacion },
  { id: 'ciudades', etiqueta: 'Ciudades y deportes', Vista: CiudadesDeportes },
  { id: 'planes', etiqueta: 'Planes y comisiones', Vista: PlanesComisiones },
  { id: 'usuarios', etiqueta: 'Usuarios y soporte', Vista: Usuarios },
  { id: 'auditoria', etiqueta: 'Auditoría', Vista: Auditoria },
] as const;

type IdPestana = (typeof PESTANAS)[number]['id'];

/**
 * Panel /admin. La sesión vive en el navegador, así que el servidor no puede verificarla al pedir la página:
 * esta pantalla pregunta a la base (admin_soy_admin_general) y, si no es admin_general, responde 404.
 * La protección real son las RPC: cada una valida privado.es_super_admin() antes de leer o escribir.
 */
export function PanelAdmin() {
  const [estado, setEstado] = useState<'verificando' | 'admin' | 'sin_acceso' | 'error'>('verificando');
  const [reintentos, setReintentos] = useState(0);
  const [activa, setActiva] = useState<IdPestana>('resumen');
  const botones = useRef<Record<string, HTMLButtonElement | null>>({});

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

  const indice = PESTANAS.findIndex((p) => p.id === activa);
  const Vista = PESTANAS[indice]?.Vista ?? Resumen;

  const teclado = (e: KeyboardEvent<HTMLButtonElement>) => {
    const avance = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!avance) return;
    e.preventDefault();
    const siguiente = PESTANAS[(indice + avance + PESTANAS.length) % PESTANAS.length];
    if (!siguiente) return;
    setActiva(siguiente.id);
    botones.current[siguiente.id]?.focus();
  };

  return (
    <div className="flex flex-col gap-8">
      <div
        role="tablist"
        aria-label="Secciones de administración"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {PESTANAS.map((p) => {
          const seleccionada = p.id === activa;
          return (
            <button
              key={p.id}
              ref={(el) => {
                botones.current[p.id] = el;
              }}
              id={`tab-${p.id}`}
              type="button"
              role="tab"
              aria-selected={seleccionada}
              aria-controls={`panel-${p.id}`}
              tabIndex={seleccionada ? 0 : -1}
              onKeyDown={teclado}
              onClick={() => setActiva(p.id)}
              className={`min-h-12 shrink-0 rounded-full border px-4 text-base font-medium transition-colors duration-300 ${
                seleccionada ? 'border-marca bg-marca text-sobre-marca' : 'border-control-borde text-texto hover:bg-marca-suave'
              }`}
            >
              {p.etiqueta}
            </button>
          );
        })}
      </div>
      <div role="tabpanel" id={`panel-${activa}`} aria-labelledby={`tab-${activa}`} className="min-w-0">
        <Vista />
      </div>
    </div>
  );
}
