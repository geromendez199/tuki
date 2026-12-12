// pelotas: tres canvas de profundidad (fondo, medio, frente) con a lo sumo 60 pelotitas que caen, rebotan y
// se apartan del puntero. Un solo requestAnimationFrame para los tres; se pausa fuera de pantalla y con la
// pestaña oculta. No se ejecuta con movimiento reducido.
import { colorLp, type Contexto, type Limpieza } from './tipos';

type Pelotita = { x: number; y: number; vx: number; vy: number; r: number; capa: number; giro: number; vg: number };

export function iniciarPelotas({ raiz }: Contexto): Limpieza {
  const hero = raiz.querySelector<HTMLElement>('.lp-hero');
  const lienzos = Array.from(raiz.querySelectorAll<HTMLCanvasElement>('.lp-hero canvas[data-capa]'));
  if (!hero || lienzos.length !== 3) return () => {};
  const ctxs = lienzos.map((c) => c.getContext('2d'));
  if (ctxs.some((c) => !c)) return () => {};
  const amarillo = colorLp(raiz, 'amarillo');
  const marino = colorLp(raiz, 'marino');
  const noche = colorLp(raiz, 'noche');

  let ancho = 0;
  let alto = 0;
  // Zonas de lectura (título, apoyo y buscador): ahí no se dibujan pelotitas, para no bajar el contraste del texto.
  let zonas: Array<[number, number, number, number]> = [];
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const dimensionar = () => {
    ancho = hero.clientWidth;
    alto = hero.clientHeight;
    const base = hero.getBoundingClientRect();
    zonas = Array.from(hero.querySelectorAll<HTMLElement>('.lp-hero__texto > *, .lp-hero__acciones > *')).map((z) => {
      const r = z.getBoundingClientRect();
      return [r.left - base.left - 16, r.top - base.top - 16, r.right - base.left + 16, r.bottom - base.top + 16];
    });
    for (const c of lienzos) {
      c.width = Math.round(ancho * dpr);
      c.height = Math.round(alto * dpr);
    }
  };
  dimensionar();

  const cantidad = Math.min(60, Math.max(12, Math.round(ancho / 48)));
  const escala = [0.45, 0.75, 1.1];
  const pelotas: Pelotita[] = Array.from({ length: cantidad }, (_, i) => {
    const capa = i % 3;
    return {
      x: Math.random() * ancho,
      y: Math.random() * alto,
      vx: (Math.random() - 0.5) * 0.6,
      vy: Math.random() * 0.6,
      r: (6 + Math.random() * 6) * escala[capa],
      capa,
      giro: Math.random() * Math.PI * 2,
      vg: (Math.random() - 0.5) * 0.04,
    };
  });

  let px = -9999;
  let py = -9999;
  const alMover = (e: PointerEvent) => {
    const r = hero.getBoundingClientRect();
    px = e.clientX - r.left;
    py = e.clientY - r.top;
  };
  const alSalir = () => {
    px = py = -9999;
  };
  hero.addEventListener('pointermove', alMover);
  hero.addEventListener('pointerleave', alSalir);

  const dibujar = (c: CanvasRenderingContext2D, p: Pelotita) => {
    c.save();
    c.translate(p.x, p.y);
    c.rotate(p.giro);
    c.fillStyle = noche;
    c.beginPath();
    c.arc(p.r * 0.18, p.r * 0.18, p.r, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = amarillo;
    c.beginPath();
    c.arc(0, 0, p.r, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = marino;
    c.lineWidth = Math.max(1.2, p.r * 0.16);
    c.beginPath();
    c.arc(-p.r * 1.25, 0, p.r * 0.95, -0.9, 0.9);
    c.stroke();
    c.beginPath();
    c.arc(p.r * 1.25, 0, p.r * 0.95, Math.PI - 0.9, Math.PI + 0.9);
    c.stroke();
    c.restore();
  };

  let raf = 0;
  let visible = true;
  const cuadro = () => {
    for (const c of ctxs) {
      c!.setTransform(dpr, 0, 0, dpr, 0, 0);
      c!.clearRect(0, 0, ancho, alto);
    }
    for (const p of pelotas) {
      const f = escala[p.capa];
      p.vy += 0.02 * f;
      const dx = p.x - px;
      const dy = p.y - py;
      const d2 = dx * dx + dy * dy;
      if (d2 < 120 * 120 && d2 > 1) {
        const fuerza = (1 - Math.sqrt(d2) / 120) * 0.9 * f;
        p.vx += (dx / Math.sqrt(d2)) * fuerza;
        p.vy += (dy / Math.sqrt(d2)) * fuerza;
      }
      p.vx *= 0.985;
      p.vy *= 0.985;
      p.x += p.vx;
      p.y += p.vy * f;
      p.giro += p.vg + p.vx * 0.02;
      if (p.y > alto + p.r) {
        p.y = -p.r;
        p.vy = Math.random() * 0.5;
        p.x = Math.random() * ancho;
      }
      if (p.x < -p.r) p.x = ancho + p.r;
      if (p.x > ancho + p.r) p.x = -p.r;
      if (!zonas.some(([x1, y1, x2, y2]) => p.x + p.r > x1 && p.x - p.r < x2 && p.y + p.r > y1 && p.y - p.r < y2)) dibujar(ctxs[p.capa]!, p);
    }
    raf = requestAnimationFrame(cuadro);
  };
  const actualizar = () => {
    const correr = visible && document.visibilityState === 'visible';
    if (correr && !raf) raf = requestAnimationFrame(cuadro);
    if (!correr && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    actualizar();
  });
  io.observe(hero);
  document.addEventListener('visibilitychange', actualizar);
  const ro = new ResizeObserver(() => dimensionar());
  ro.observe(hero);

  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    document.removeEventListener('visibilitychange', actualizar);
    hero.removeEventListener('pointermove', alMover);
    hero.removeEventListener('pointerleave', alSalir);
    for (const c of ctxs) c!.clearRect(0, 0, lienzos[0].width, lienzos[0].height);
  };
}
