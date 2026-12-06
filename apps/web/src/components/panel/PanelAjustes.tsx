'use client';

import { useState } from 'react';
import { CabeceraVista } from './CabeceraVista';
import { Interruptor } from './Controles';
import { usePanel } from './PanelProvider';

const CAMPO = 'h-11 w-full rounded-xl border border-control-borde bg-superficie px-3 text-base text-texto';

export function PanelAjustes() {
  const { ajustes, cambiarAjustes, avisar } = usePanel();
  const [nombre, setNombre] = useState(ajustes.nombreLocal);
  const [error, setError] = useState<string | null>(null);

  const alternar = (clave: 'reservaMismoDia' | 'avisoConfirmacion' | 'avisoWhatsapp', etiqueta: string) => (valor: boolean) => {
    cambiarAjustes({ [clave]: valor });
    avisar(`${etiqueta}: ${valor ? 'activado' : 'desactivado'} (ejemplo)`);
  };

  const guardarNombre = (e: React.FormEvent) => {
    e.preventDefault();
    if (nombre.trim().length < 3) {
      setError('El nombre necesita al menos 3 letras.');
      return;
    }
    setError(null);
    cambiarAjustes({ nombreLocal: nombre.trim() });
    avisar('Datos del local guardados en esta vista de ejemplo');
  };

  return (
    <div className="flex flex-col gap-8">
      <CabeceraVista titulo="Ajustes" contexto="Datos de ejemplo. Los cambios se conectan a la base en la siguiente etapa." />

      <section aria-labelledby="ajustes-local" className="flex flex-col gap-3">
        <h2 id="ajustes-local" className="px-1 text-sm font-semibold text-texto-2">Local</h2>
        <form onSubmit={guardarNombre} noValidate className="flex flex-col gap-4 rounded-2xl border border-linea bg-superficie p-4">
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
            <button type="submit" className="inline-flex min-h-12 items-center rounded-full bg-marca px-6 text-base font-semibold text-sobre-marca transition-[transform,background-color] duration-300 hover:bg-marca/90 active:scale-[0.98]">
              Guardar
            </button>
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
            onCambio={alternar('avisoConfirmacion', 'Aviso al confirmar')}
          />
          <Interruptor
            etiqueta="Avisos por WhatsApp"
            descripcion="Todavía no conectado. Hoy el aviso lo enviás vos desde el enlace de WhatsApp."
            activo={ajustes.avisoWhatsapp}
            onCambio={alternar('avisoWhatsapp', 'Avisos por WhatsApp')}
          />
        </div>
      </section>
    </div>
  );
}
