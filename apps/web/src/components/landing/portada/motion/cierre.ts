// cierre: el comprobante "se imprime" (clip-path de arriba hacia abajo), la cancha gira levemente y el
// wordmark sube letra por letra con el scroll.
import type { Contexto, Limpieza } from './tipos';

export function iniciarCierre({ raiz, gsap }: Contexto): Limpieza {
  const seccion = raiz.querySelector<HTMLElement>('[data-cierre]');
  if (!seccion) return () => {};
  const comprobante = seccion.querySelector('[data-cierre-comprobante]');
  if (comprobante) {
    gsap.fromTo(
      comprobante,
      { clipPath: 'inset(0% 0% 100% 0%)', y: -24 },
      { clipPath: 'inset(0% 0% 0% 0%)', y: 0, duration: 1.1, ease: 'steps(12)', scrollTrigger: { trigger: comprobante, start: 'top 75%', once: true } },
    );
  }
  gsap.fromTo(
    seccion.querySelector('[data-cierre-plano]'),
    { rotation: -6 },
    { rotation: 10, ease: 'none', scrollTrigger: { trigger: seccion, start: 'top bottom', end: 'bottom bottom', scrub: true } },
  );
  gsap.from(seccion.querySelectorAll('[data-cierre-palabra] [data-letra]'), {
    yPercent: 100,
    ease: 'none',
    stagger: 0.1,
    scrollTrigger: { trigger: seccion.querySelector('[data-cierre-palabra]'), start: 'top bottom', end: 'bottom bottom', scrub: true },
  });
  return () => {};
}
