'use client';

import { useState } from 'react';

export function CopiarTexto({ texto }: { texto: string }) {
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
      <button type="button" onClick={copiar} className="min-h-12 rounded-md border border-marca px-5 text-base font-semibold text-marca">
        Copiar mensaje para WhatsApp
      </button>
      <p role="status" className="text-sm text-texto-2">
        {estado === 'ok' ? 'Mensaje copiado.' : estado === 'error' ? 'No se pudo copiar. Seleccionalo a mano del cuadro de arriba.' : ''}
      </p>
    </div>
  );
}
