// panorama: en escritorio la sección queda fija y el dibujo 3:1 se desplaza en horizontal con el scroll.
// Las etiquetas aparecen al entrar su cancha (containerAnimation). En pantallas chicas es una pista que se
// desliza con el dedo y una lista de enlaces.
import type { Contexto, Limpieza } from './tipos';

export function iniciarPanorama({ raiz, gsap }: Contexto): Limpieza {
  const pin = raiz.querySelector<HTMLElement>('[data-panorama-pin]');
  const lienzo = raiz.querySelector<HTMLElement>('[data-panorama-lienzo]');
  if (!pin || !lienzo) return () => {};
  const distancia = () => Math.max(0, lienzo.scrollWidth - pin.clientWidth);

  const recorrido = gsap.to(lienzo, {
    x: () => -distancia(),
    ease: 'none',
    scrollTrigger: {
      trigger: pin,
      start: 'top top',
      end: () => `+=${distancia()}`,
      pin: true,
      scrub: 0.6,
      anticipatePin: 1,
      invalidateOnRefresh: true,
    },
  });

  lienzo.querySelectorAll<HTMLElement>('[data-etiqueta]').forEach((et) => {
    gsap.from(et, {
      y: 32,
      rotation: -6,
      opacity: 0,
      duration: 0.4,
      ease: 'back.out(1.8)',
      scrollTrigger: { trigger: et, containerAnimation: recorrido, start: 'left 85%', toggleActions: 'play none none reverse' },
    });
  });
  gsap.from(raiz.querySelector('#lp-panorama-titulo'), {
    yPercent: 60,
    opacity: 0,
    ease: 'power3.out',
    scrollTrigger: { trigger: pin, start: 'top 70%', end: 'top top', scrub: true },
  });
  return () => {};
}
