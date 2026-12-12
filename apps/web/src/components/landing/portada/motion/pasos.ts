// pasos: en escritorio la sección queda fija y muestra un paso por vez. Cada gesto de rueda avanza o retrocede
// un solo paso (Lenis virtualScroll); en el primero hacia arriba y en el último hacia abajo el scroll sigue
// normal. Las píldoras y el teclado también llevan al paso. Sin movimiento, los pasos van uno debajo del otro.
import type { Contexto, Limpieza } from './tipos';

const FONDOS: Record<string, string> = { marino: 'marino', papel: 'papel', amarillo: 'amarillo', noche: 'noche' };

export function iniciarPasos(ctx: Contexto, registrarRueda: (fn: (d: { deltaY: number; event: Event }) => boolean) => void): Limpieza {
  const { raiz, gsap, ScrollTrigger, lenis } = ctx;
  const pin = raiz.querySelector<HTMLElement>('[data-pasos-pin]');
  if (!pin) return () => {};
  const pasos = Array.from(pin.querySelectorAll<HTMLElement>('[data-paso]'));
  const pildoras = Array.from(pin.querySelectorAll<HTMLAnchorElement>('[data-ir-paso]'));
  const n = pasos.length;
  let actual = -1;
  let bloqueadoHasta = 0;

  const mostrar = (i: number) => {
    if (i === actual) return;
    const anterior = actual;
    actual = i;
    const paso = pasos[i];
    const tono = paso.dataset.tono ?? 'marino';
    pin.dataset.tonoActivo = tono;
    pin.style.background = `var(--lp-${FONDOS[tono] ?? 'marino'})`;
    pasos.forEach((p, k) => p.classList.toggle('es-activo', k === i));
    pildoras.forEach((p, k) => (k === i ? p.setAttribute('aria-current', 'step') : p.removeAttribute('aria-current')));
    const dir = anterior < 0 || i > anterior ? 1 : -1;
    gsap.fromTo(paso.querySelector('.lp-paso__dato'), { yPercent: 40 * dir, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: 'power3.out', overwrite: true });
    gsap.fromTo(paso.querySelectorAll('.lp-paso__h3, .lp-paso__p'), { y: 24 * dir, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, stagger: 0.05, delay: 0.08, ease: 'power3.out', overwrite: true });
    gsap.fromTo(
      paso.querySelectorAll('.lp-planilla, .lp-comprobante'),
      { x: 120 * dir, rotation: 8 * dir, opacity: 0 },
      { x: 0, rotation: 0, opacity: 1, duration: 0.6, stagger: 0.08, ease: 'back.out(1.4)', overwrite: true },
    );
  };

  const st = ScrollTrigger.create({
    trigger: pin,
    start: 'top top',
    end: () => `+=${window.innerHeight * (n - 1)}`,
    pin: true,
    anticipatePin: 1,
    invalidateOnRefresh: true,
    onUpdate: (self) => mostrar(Math.round(self.progress * (n - 1))),
  });
  mostrar(0);

  const posicion = (i: number) => st.start + ((st.end - st.start) * i) / (n - 1);
  const ir = (i: number) => {
    const destino = Math.max(0, Math.min(n - 1, i));
    bloqueadoHasta = performance.now() + 900;
    if (lenis) lenis.scrollTo(posicion(destino), { duration: 0.8, lock: true, force: true });
    else window.scrollTo({ top: posicion(destino) });
  };

  // Un paso por gesto: dentro del tramo fijo se consume la rueda y se salta al paso vecino.
  registrarRueda(({ deltaY, event }) => {
    if (event.type !== 'wheel') return true;
    const y = lenis?.scroll ?? window.scrollY;
    const dentro = y >= st.start - 2 && y <= st.end + 2;
    if (!dentro || Math.abs(deltaY) < 4) return true;
    const dir = deltaY > 0 ? 1 : -1;
    if ((actual === 0 && dir < 0 && y <= st.start + 2) || (actual === n - 1 && dir > 0 && y >= st.end - 2)) return true;
    if (event.cancelable) event.preventDefault();
    if (performance.now() < bloqueadoHasta) return false;
    ir(actual + dir);
    return false;
  });

  const clicks = pildoras.map((p, i) => {
    const fn = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      ir(i);
    };
    p.addEventListener('click', fn, true);
    return () => p.removeEventListener('click', fn, true);
  });

  // Teclado: con el foco en las píldoras, las flechas mueven entre pasos.
  const teclado = (e: KeyboardEvent) => {
    if (!pin.contains(document.activeElement)) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const destino = Math.max(0, Math.min(n - 1, actual + (e.key === 'ArrowRight' ? 1 : -1)));
      ir(destino);
      pildoras[destino]?.focus({ preventScroll: true });
    }
  };
  document.addEventListener('keydown', teclado);

  return () => {
    st.kill();
    clicks.forEach((c) => c());
    document.removeEventListener('keydown', teclado);
    pin.style.background = '';
    delete pin.dataset.tonoActivo;
    pasos.forEach((p) => p.classList.remove('es-activo'));
  };
}
