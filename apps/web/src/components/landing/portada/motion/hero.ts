// hero: entrada (solo en la primera visita, después de la apertura), parallax con el scroll en escritorio
// y arrastre con inercia de la pelota y la paleta. El h1 y el buscador nunca se animan: son el LCP.
import { hacerArrastrable } from './arrastre';
import type { Contexto, Limpieza } from './tipos';

export function entradaHero({ raiz, gsap }: Contexto) {
  const letras = raiz.querySelectorAll('.lp-hero [data-letra]');
  const tl = gsap.timeline({ defaults: { ease: 'back.out(1.6)' } });
  tl.from(letras, { yPercent: 60, opacity: 0, duration: 0.5, stagger: 0.07 })
    .from(raiz.querySelector('[data-hero="plano"]'), { scale: 0.7, rotation: -20, opacity: 0, duration: 0.6 }, '-=0.4')
    .from(raiz.querySelectorAll('[data-hero="pelota"], [data-hero="paleta"]'), { y: -80, opacity: 0, duration: 0.5, stagger: 0.08, ease: 'bounce.out' }, '-=0.35')
    .from(raiz.querySelectorAll('[data-hero="etiqueta"], .lp-hero__sello'), { scale: 0.6, opacity: 0, duration: 0.35, stagger: 0.06 }, '-=0.3');
  return tl;
}

export function iniciarHero(ctx: Contexto): Limpieza {
  const { raiz, gsap, escritorio } = ctx;
  const hero = raiz.querySelector<HTMLElement>('.lp-hero');
  const escena = raiz.querySelector<HTMLElement>('.lp-hero__escena');
  if (!hero || !escena) return () => {};
  const limpiezas: Limpieza[] = [];

  if (escritorio) {
    // Parallax: cada capa se mueve y gira según data-vel y data-giro mientras el hero sale de pantalla.
    raiz.querySelectorAll<HTMLElement>('.lp-hero [data-vel]').forEach((el) => {
      const vel = Number(el.dataset.vel) || 0;
      const giro = Number(el.dataset.giro) || 0;
      gsap.to(el, {
        y: () => -vel * window.innerHeight * 4,
        rotation: `+=${giro * 3}`,
        ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
      });
    });
    gsap.to('.lp-hero__palabra', {
      yPercent: 18,
      ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
    });
  }

  if (window.matchMedia('(pointer: fine)').matches) {
    raiz.querySelectorAll<HTMLElement>('.lp-hero [data-arrastrable]').forEach((el) => {
      limpiezas.push(hacerArrastrable(el, escena));
    });
  }
  return () => limpiezas.forEach((l) => l());
}
