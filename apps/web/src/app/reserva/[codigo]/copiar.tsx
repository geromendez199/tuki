'use client';

import { useState } from 'react';
import { Icono } from '@/components/Icon';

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
        className="inline-flex min-h-12 w-fit items-center gap-2 rounded-sm border border-marca px-5 text-base font-semibold text-marca hover:bg-marca-suave active:bg-marca-suave"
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
