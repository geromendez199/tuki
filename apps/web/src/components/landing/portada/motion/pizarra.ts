// pizarra: las fichas caen y se clavan al entrar en pantalla; con mouse se pueden arrastrar dentro del área.
import { hacerArrastrable } from './arrastre';
import type { Contexto, Limpieza } from './tipos';

export function iniciarPizarra({ raiz, gsap }: Contexto): Limpieza {
  const area = raiz.querySelector<HTMLElement>('[data-pizarra-area]');
  if (!area) return () => {};
  const fichas = Array.from(area.querySelectorAll<HTMLElement>('[data-ficha]'));
  gsap.from(fichas, {
    y: -160,
    rotation: (i: number) => (i % 2 ? 24 : -24),
    opacity: 0,
    duration: 0.7,
    ease: 'bounce.out',
    stagger: 0.08,
    clearProps: 'transform,opacity',
    scrollTrigger: { trigger: area, start: 'top 80%', once: true },
  });
  const limpiezas = window.matchMedia('(pointer: fine)').matches ? fichas.map((f) => hacerArrastrable(f, area)) : [];
  return () => limpiezas.forEach((l) => l());
}
