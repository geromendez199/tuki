'use client';

import { useState, type FormEvent } from 'react';
import { CabeceraVista } from './CabeceraVista';
import { Interruptor } from './Controles';
import { usePanel } from './PanelProvider';
import type { Ajustes } from '@/types/panel';
import { ErrorPanel } from '@/types/panel';
import { EstadoError } from '@/components/ui/EstadoError';

const CAMPO = 'h-11 w-full rounded-xl border border-control-borde bg-superficie px-3 text-base text-texto';
const BOTON = 'inline-flex min-h-12 items-center rounded-full bg-marca px-6 text-base font-semibold text-sobre-marca transition-[transform,background-color] duration-300 hover:bg-marca/90 active:scale-[0.98] disabled:cursor-wait disabled:opacity-60';

type Clave = 'reservaMismoDia' | 'avisoConfirmacion' | 'avisoWhatsapp';

export function PanelAjustes() {
  const { ajustes, carga, reintentar } = usePanel();

  const cabecera = <CabeceraVista titulo="Ajustes" contexto="Datos de ejemplo. Los cambios se conectan a la base en la siguiente etapa." />;

  if (carga === 'error') {
    return (
      <div className="flex flex-col gap-8">
        {cabecera}
        <EstadoError mensaje="No pudimos traer los ajustes." onReintentar={reintentar} />
      </div>
    );
  }
  if (!ajustes) {
    return (
      <div className="flex flex-col gap-8" aria-busy="true">
        {cabecera}
        <div className="h-48 animate-pulse rounded-2xl bg-superficie-hundida motion-reduce:animate-none" />
        <div className="h-40 animate-pulse rounded-2xl bg-superficie-hundida motion-reduce:animate-none" />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-8">
      {cabecera}
      <AjustesListos ajustes={ajustes} />
    </div>
  );
}

// Se monta solo con los ajustes cargados: el estado local del formulario parte de ese valor.
function AjustesListos({ ajustes }: { ajustes: Ajustes }) {
  const { cambiarAjustes, avisar } = usePanel();
  const [nombre, setNombre] = useState(ajustes.nombreLocal);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [ocupado, setOcupado] = useState<Clave | null>(null);

  const guardarNombre = async (e: FormEvent) => {
    e.preventDefault();
    if (guardando) return;
    if (nombre.trim().length < 3) {
      setError('El nombre necesita al menos 3 letras.');
      return;
    }
    setError(null);
    setGuardando(true);
    try {
      await cambiarAjustes({ nombreLocal: nombre });
      avisar('Datos del local guardados');
    } catch (err) {
      if (err instanceof ErrorPanel && err.codigo === 'validacion') setError(err.message);
      else avisar('No pudimos guardar. Probá de nuevo.', 'error');
    } finally {
      setGuardando(false);
    }
  };

  const alternar = (clave: Clave, etiqueta: string) => async (valor: boolean) => {
    setOcupado(clave);
    try {
      await cambiarAjustes({ [clave]: valor });
      avisar(`${etiqueta}: ${valor ? 'activado' : 'desactivado'}`);
    } catch {
      avisar('No pudimos cambiar el ajuste. Probá de nuevo.', 'error');
    } finally {
      setOcupado(null);
    }
  };

  return (
    <>
      <section aria-labelledby="ajustes-local" className="flex flex-col gap-3">
        <h2 id="ajustes-local" className="px-1 text-sm font-semibold text-texto-2">Local</h2>
        <form onSubmit={guardarNombre} noValidate aria-busy={guardando} className="flex flex-col gap-4 rounded-2xl border border-linea bg-superficie p-4">
          <div className="flex flex-col gap-2">
            <label htmlFor="ajustes-nombre" className="text-base font-medium text-texto">Nombre del local</label>
            <input
              id="ajustes-nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'ajustes-nombre-error' : undefined}
              className={CAMPO}
            />
            {error ? <p id="ajustes-nombre-error" role="alert" className="text-sm text-error">{error}</p> : null}
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={guardando} className={BOTON}>{guardando ? 'Guardando…' : 'Guardar'}</button>
          </div>
        </form>
      </section>

      <section aria-labelledby="ajustes-reservas" className="flex flex-col gap-3">
        <h2 id="ajustes-reservas" className="px-1 text-sm font-semibold text-texto-2">Reservas</h2>
        <div className="divide-y divide-linea rounded-2xl border border-linea bg-superficie">
          <Interruptor
            etiqueta="Permitir reservas para el mismo día"
            descripcion="Los clientes pueden reservar un turno de hoy."
            activo={ajustes.reservaMismoDia}
            ocupado={ocupado === 'reservaMismoDia'}
            onCambio={alternar('reservaMismoDia', 'Reservas para el mismo día')}
          />
        </div>
      </section>

      <section aria-labelledby="ajustes-avisos" className="flex flex-col gap-3">
        <h2 id="ajustes-avisos" className="px-1 text-sm font-semibold text-texto-2">Avisos</h2>
        <div className="divide-y divide-linea rounded-2xl border border-linea bg-superficie">
          <Interruptor
            etiqueta="Avisar al cliente al confirmar"
            activo={ajustes.avisoConfirmacion}
            ocupado={ocupado === 'avisoConfirmacion'}
            onCambio={alternar('avisoConfirmacion', 'Aviso al confirmar')}
          />
          <Interruptor
            etiqueta="Avisos por WhatsApp"
            descripcion="Todavía no conectado. Hoy el aviso lo enviás vos desde el enlace de WhatsApp."
            activo={ajustes.avisoWhatsapp}
            ocupado={ocupado === 'avisoWhatsapp'}
            onCambio={alternar('avisoWhatsapp', 'Avisos por WhatsApp')}
          />
        </div>
      </section>
    </>
  );
}
