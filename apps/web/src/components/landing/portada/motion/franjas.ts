// franjas: las cintas corren por CSS; acá se pausan fuera de pantalla y aceleran (o invierten) con la
// velocidad del scroll. Sin JS siguen corriendo a velocidad fija; con movimiento reducido están quietas por CSS.
import type { Contexto, Limpieza } from './tipos';

export function iniciarFranjas({ raiz, ScrollTrigger }: Contexto): Limpieza {
  const franjas = Array.from(raiz.querySelectorAll<HTMLElement>('.lp-franja'));
  const io = new IntersectionObserver((entradas) => {
    for (const e of entradas) e.target.classList.toggle('lp-pausa', !e.isIntersecting);
  });
  franjas.forEach((f) => io.observe(f));

  const animaciones = () => franjas.flatMap((f) => f.querySelector('.lp-franja__pista')?.getAnimations() ?? []);
  let objetivo = 1;
  let actual = 1;
  let raf = 0;
  const st = ScrollTrigger.create({
    trigger: raiz,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => {
      const v = self.getVelocity();
      objetivo = Math.sign(v || 1) * Math.min(4, 1 + Math.abs(v) / 900);
      if (!raf) raf = requestAnimationFrame(paso);
    },
  });
  function paso() {
    actual += (objetivo - actual) * 0.12;
    objetivo += (Math.sign(objetivo) - objetivo) * 0.04;
    for (const a of animaciones()) a.playbackRate = actual;
    raf = Math.abs(actual - Math.sign(objetivo)) > 0.02 ? requestAnimationFrame(paso) : 0;
  }
  return () => {
    io.disconnect();
    st.kill();
    cancelAnimationFrame(raf);
    for (const a of animaciones()) a.playbackRate = 1;
  };
}
