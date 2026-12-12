'use client';

import { useState } from 'react';
import { Icono } from '@/components/Icon';
import { clasesBoton } from '@/components/cartel/Boton';

export function CopiarTexto({ texto, etiqueta, confirmacion }: { texto: string; etiqueta: string; confirmacion: string }) {
  const [estado, setEstado] = useState<'idle' | 'ok' | 'error'>('idle');
  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setEstado('ok');
    } catch {
      setEstado('error');
    }
  }
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={copiar}
        className={clasesBoton({ variante: 'secundario', className: 'w-fit' })}
      >
        <Icono nombre={estado === 'ok' ? 'ok' : 'copiar'} className="size-5" />
        {etiqueta}
      </button>
      <p role="status" className="text-sm text-texto-2">
        {estado === 'ok' ? confirmacion : estado === 'error' ? 'No se pudo copiar. Seleccionalo a mano del cuadro de arriba.' : ''}
      </p>
    </div>
  );
}
