'use client';

import { useEffect } from 'react';
import { COOKIE_APERTURA } from './cookie';

// Monta el movimiento de la portada como mejora progresiva. GSAP y Lenis se cargan con import() dinámico
// solo acá, así no pesan en el resto de la app. Si el import falla, la página sigue completa y quieta.
export function MotorPortada({ conApertura }: { conApertura: boolean }) {
  useEffect(() => {
    document.cookie = `${COOKIE_APERTURA}=1; path=/; SameSite=Lax`;
    const raiz = document.querySelector<HTMLElement>('[data-portada]');
    if (!raiz) return;
    // Con movimiento reducido no se descarga nada: la portada queda quieta con los tamaños del CSS.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      raiz.querySelector<HTMLElement>('[data-apertura]')?.style.setProperty('display', 'none');
      return;
    }
    let cancelado = false;
    let limpiar: (() => void) | undefined;
    import('./motion/iniciar')
      .then(({ iniciarPortada }) => {
        if (!cancelado) limpiar = iniciarPortada(raiz, { conApertura });
      })
      .catch(() => {
        raiz.querySelector<HTMLElement>('[data-apertura]')?.style.setProperty('display', 'none');
      });
    return () => {
      cancelado = true;
      limpiar?.();
    };
  }, [conApertura]);
  return null;
}
