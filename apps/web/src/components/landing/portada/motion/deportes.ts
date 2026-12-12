// deportes: el arco superior se cierra al entrar, la sección queda fija y las tarjetas cruzan de derecha a
// izquierda mientras "CANCHAS" se desplaza en sentido contrario. Sin movimiento: carrusel con scroll-snap.
import type { Contexto, Limpieza } from './tipos';

export function iniciarDeportes({ raiz, gsap }: Contexto): Limpieza {
  const seccion = raiz.querySelector<HTMLElement>('[data-deportes]');
  const pin = raiz.querySelector<HTMLElement>('[data-deportes-pin]');
  const pista = raiz.querySelector<HTMLElement>('[data-deportes-pista]');
  if (!seccion || !pin || !pista) return () => {};

  const arco = seccion.querySelector('.lp-deportes__arco path');
  if (arco) {
    gsap.fromTo(
      arco,
      { attr: { d: 'M0 120C360 120 1080 120 1440 120Z' } },
      { attr: { d: 'M0 120C360 20 1080 20 1440 120Z' }, ease: 'none', scrollTrigger: { trigger: seccion, start: 'top bottom', end: 'top 40%', scrub: true } },
    );
  }

  const inicio = () => window.innerWidth * 0.55;
  const fin = () => -(pista.scrollWidth - window.innerWidth * 0.6);
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: pin,
      start: 'top top',
      end: () => `+=${pista.scrollWidth}`,
      pin: true,
      scrub: 0.6,
      anticipatePin: 1,
      invalidateOnRefresh: true,
    },
  });
  tl.fromTo(pista, { x: inicio }, { x: fin, ease: 'none' }, 0)
    .fromTo('.lp-deportes__palabra', { xPercent: -8 }, { xPercent: 8, ease: 'none' }, 0)
    .from(pista.querySelectorAll('.lp-tarjeta'), { rotation: (i: number) => (i % 2 ? 10 : -10), ease: 'none', stagger: 0.05 }, 0);
  return () => {};
}
