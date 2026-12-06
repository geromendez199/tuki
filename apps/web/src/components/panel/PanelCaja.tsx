'use client';

import { useCallback, useMemo, useState } from 'react';
import { CabeceraVista } from './CabeceraVista';
import { Segmentado } from './Controles';
import { FormularioCobro } from './FormularioCobro';
import { Hoja } from './Hoja';
import { MEDIO_ETIQUETA, formatearPesos } from './datos';
import { usePanel } from './PanelProvider';
import type { MedioCobro } from '@/types/panel';
import { Icono } from '@/components/Icon';
import { EsqueletoFilas, EsqueletoMetricas } from '@/components/ui/Esqueleto';
import { EstadoError } from '@/components/ui/EstadoError';
import { EstadoVacio } from '@/components/ui/EstadoVacio';

type Filtro = 'todos' | MedioCobro;

const METRICA = 'flex flex-col gap-2 rounded-2xl border border-linea bg-superficie p-5';
const FILTROS: { valor: Filtro; texto: string }[] = [
  { valor: 'todos', texto: 'Todos' },
  { valor: 'efectivo', texto: 'Efectivo' },
  { valor: 'transferencia', texto: 'Transferencia' },
  { valor: 'mercadopago', texto: 'Mercado Pago' },
];

export function PanelCaja() {
  const { transacciones, carga, reintentar } = usePanel();
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [nuevo, setNuevo] = useState(false);
  const cerrar = useCallback(() => setNuevo(false), []);

  const total = useMemo(() => transacciones.reduce((s, t) => s + t.montoCentavos, 0), [transacciones]);
  const porMedio = useMemo(() => {
    const acumulado: Record<MedioCobro, number> = { efectivo: 0, transferencia: 0, mercadopago: 0 };
    for (const t of transacciones) acumulado[t.medio] += t.montoCentavos;
    return acumulado;
  }, [transacciones]);
  const visibles = transacciones.filter((t) => filtro === 'todos' || t.medio === filtro);

  const cabecera = (
    <CabeceraVista
      titulo="Caja"
      contexto="Cobros registrados a mano. Datos de ejemplo."
      acciones={
        <button type="button" onClick={() => setNuevo(true)} disabled={carga !== 'listo'} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-marca px-5 text-base font-semibold text-sobre-marca transition-[transform,background-color] duration-300 hover:bg-marca/90 active:scale-[0.98] disabled:opacity-60">
          <Icono nombre="mas" className="size-5" />
          Registrar cobro
        </button>
      }
    />
  );

  if (carga === 'error') {
    return (
      <div className="flex flex-col gap-8">
        {cabecera}
        <EstadoError mensaje="No pudimos traer los cobros." onReintentar={reintentar} />
      </div>
    );
  }

  if (carga === 'cargando') {
    return (
      <div className="flex flex-col gap-8">
        {cabecera}
        <EsqueletoMetricas />
        <EsqueletoFilas filas={4} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {cabecera}

      <section aria-label="Resumen de caja" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className={METRICA}>
          <p className="text-sm text-texto-2">Total cobrado</p>
          <p className="text-3xl font-semibold tracking-tight tabular-nums text-texto">{formatearPesos(total)}</p>
        </div>
        {(Object.keys(porMedio) as MedioCobro[]).map((m) => (
          <div key={m} className={METRICA}>
            <p className="text-sm text-texto-2">{MEDIO_ETIQUETA[m]}</p>
            <p className="text-2xl font-semibold tracking-tight tabular-nums text-texto">{formatearPesos(porMedio[m])}</p>
          </div>
        ))}
      </section>

      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight text-texto">Movimientos</h2>
          <Segmentado etiqueta="Filtrar por medio" opciones={FILTROS} valor={filtro} onCambio={setFiltro} />
        </div>
        <p aria-live="polite" className="text-sm text-texto-2">
          {visibles.length} {visibles.length === 1 ? 'movimiento' : 'movimientos'}
        </p>

        {visibles.length === 0 ? (
          transacciones.length === 0 ? (
            <EstadoVacio icono="caja" titulo="Todavía no hay cobros." texto="Registrá la seña o el pago de un turno." accion={{ texto: 'Registrar el primer cobro', onClick: () => setNuevo(true) }} />
          ) : (
            <EstadoVacio icono="caja" titulo="No hay cobros con ese medio." accion={{ texto: 'Ver todos los medios', onClick: () => setFiltro('todos') }} />
          )
        ) : (
          <ul className="divide-y divide-linea overflow-hidden rounded-2xl border border-linea bg-superficie">
            {visibles.map((t) => (
              <li key={t.id} className="flex min-h-14 items-center gap-4 px-4 py-3.5">
                <span className="w-12 shrink-0 text-base font-semibold tabular-nums text-texto">{t.hora}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base text-texto">{t.cliente}</p>
                  <p className="text-sm text-texto-2">{t.concepto} · {MEDIO_ETIQUETA[t.medio]}</p>
                </div>
                <span className="shrink-0 text-base font-semibold tabular-nums text-texto">{formatearPesos(t.montoCentavos)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Hoja abierta={nuevo} onCerrar={cerrar} titulo="Registrar cobro">
        <FormularioCobro onGuardado={cerrar} onCancelar={cerrar} />
      </Hoja>
    </div>
  );
}
