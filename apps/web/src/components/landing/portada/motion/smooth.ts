// smooth: Lenis sincronizado con el ticker de GSAP. Solo en escritorio con movimiento; con
// prefers-reduced-motion Lenis no se crea (y además respeta respectReducedMotion).
import type { gsap as Gsap } from 'gsap';
import type { ScrollTrigger as ST } from 'gsap/ScrollTrigger';
import type LenisT from 'lenis';
import type { VirtualScrollData } from 'lenis';

export function crearSmooth(Lenis: typeof LenisT, gsap: typeof Gsap, ScrollTrigger: typeof ST, virtualScroll: (d: VirtualScrollData) => boolean) {
  const lenis = new Lenis({ lerp: 0.12, anchors: { offset: -88 }, autoRaf: false, virtualScroll });
  const tick = (t: number) => lenis.raf(t * 1000);
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  return {
    lenis,
    limpiar() {
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
    },
  };
}
