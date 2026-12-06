'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Devuelve `visible = true` la primera vez que el elemento entra en pantalla (una sola vez).
 * Con movimiento reducido o sin IntersectionObserver, es visible de entrada.
 */
export function useVisible<T extends Element>() {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducido || !('IntersectionObserver' in window)) {
      const frame = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(frame);
    }
    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (entrada?.isIntersecting) {
          setVisible(true);
          observador.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
    );
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  return { ref, visible };
}
