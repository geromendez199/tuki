// apertura: se marcan las líneas de la cancha, pica la pelota, cambia la leyenda y una onda descubre el hero.
// Menos de 2 s. Solo en la primera visita de la sesión (cookie tuki_apertura); con movimiento reducido o
// sin JS el CSS la oculta. Devuelve una promesa que resuelve cuando el hero queda a la vista.
import type { Contexto } from './tipos';

const ONDA_PLANA = 'M0 0H1440V40C1080 40 1080 40 720 40C360 40 360 40 0 40Z';
const ONDA_CURVA = 'M0 0H1440V40C1080 150 1080 150 720 150C360 150 360 150 0 40Z';

export function iniciarApertura({ raiz, gsap, lenis }: Contexto): { listo: Promise<void>; limpiar: () => void } {
  const capa = raiz.querySelector<HTMLElement>('[data-apertura]');
  if (!capa) return { listo: Promise.resolve(), limpiar: () => {} };

  // El JS toma el control: se cancela la salida de respaldo del CSS.
  capa.style.animation = 'none';
  lenis?.stop();
  const leyenda = capa.querySelector<HTMLElement>('[data-leyenda]');
  const trazos = capa.querySelectorAll('[data-trazo] path[pathLength]');
  const detalles = capa.querySelectorAll('[data-trazo="lineas"] path:not([pathLength]), [data-trazo="lineas"] circle');
  const pelota = capa.querySelector('.lp-apertura__pelota');
  const onda = capa.querySelector('[data-onda]');

  let resolver: () => void = () => {};
  const listo = new Promise<void>((r) => (resolver = r));

  const tl = gsap.timeline({
    defaults: { ease: 'power2.out' },
    onComplete: () => {
      capa.style.display = 'none';
      lenis?.start();
      resolver();
    },
  });
  tl.to(trazos, { strokeDashoffset: 0, duration: 0.55, stagger: 0.06, ease: 'power1.inOut' })
    .to(detalles, { opacity: 1, duration: 0.2 }, '-=0.2')
    .fromTo(pelota, { opacity: 1, yPercent: -260, scale: 0.6 }, { yPercent: 0, scale: 1, duration: 0.35, ease: 'bounce.out' }, '-=0.3')
    .call(() => {
      if (leyenda) {
        leyenda.textContent = 'Reservá';
        leyenda.classList.add('es-final');
      }
    })
    .from(leyenda, { yPercent: 40, opacity: 0, duration: 0.2 })
    .fromTo(onda, { attr: { d: ONDA_PLANA } }, { attr: { d: ONDA_CURVA }, duration: 0.4, ease: 'power2.in' }, '+=0.12')
    .to(capa, { yPercent: -120, duration: 0.45, ease: 'power3.in' }, '<');

  return {
    listo,
    limpiar: () => {
      tl.kill();
      capa.style.display = 'none';
      lenis?.start();
      resolver();
    },
  };
}
