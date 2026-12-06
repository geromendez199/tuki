'use client';

import { useRouter } from 'next/navigation';
import { useRef, useTransition, type ReactNode } from 'react';

// Formulario GET que se aplica en vivo: cada cambio reescribe la URL y el servidor vuelve a renderizar la lista
// sin recargar la página. Sin JavaScript, el envío normal del formulario sigue funcionando.
export function FormularioVivo({ children, ariaLabel }: { children: ReactNode; ariaLabel: string }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pendiente, transicion] = useTransition();

  function aplicar() {
    const f = formRef.current;
    if (!f) return;
    const pares: [string, string][] = [];
    new FormData(f).forEach((v, k) => {
      if (typeof v === 'string' && v !== '') pares.push([k, v]);
    });
    const q = new URLSearchParams(pares).toString();
    transicion(() => router.replace(`/explorar${q ? `?${q}` : ''}`, { scroll: false }));
  }

  return (
    <form
      ref={formRef}
      method="get"
      action="/explorar"
      aria-label={ariaLabel}
      onChange={aplicar}
      onSubmit={(e) => {
        e.preventDefault();
        aplicar();
      }}
      className="flex flex-col gap-6"
    >
      {children}
      <span role="status" className="text-sm text-texto-2">{pendiente ? 'Actualizando resultados…' : ''}</span>
    </form>
  );
}
