// Arrastre con inercia para objetos decorativos (pelota, paleta, fichas). Usa la propiedad CSS `translate`,
// independiente del `transform` que anima GSAP, así no se pisan. Solo con puntero fino: en táctil el gesto
// queda para el scroll.
export function hacerArrastrable(el: HTMLElement, limite: HTMLElement): () => void {
  let x = 0;
  let y = 0;
  let vx = 0;
  let vy = 0;
  let ultimoX = 0;
  let ultimoY = 0;
  let ultimoT = 0;
  let raf = 0;
  let activo = false;

  const aplicar = () => {
    el.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
  };
  const acotar = () => {
    const caja = limite.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    // Se permite salir hasta la mitad del objeto por cada borde del área.
    const minX = x + (caja.left - r.left) - r.width / 2;
    const maxX = x + (caja.right - r.right) + r.width / 2;
    const minY = y + (caja.top - r.top) - r.height / 2;
    const maxY = y + (caja.bottom - r.bottom) + r.height / 2;
    const cx = Math.min(maxX, Math.max(minX, x));
    const cy = Math.min(maxY, Math.max(minY, y));
    if (cx !== x) vx *= -0.4;
    if (cy !== y) vy *= -0.4;
    x = cx;
    y = cy;
  };
  const inercia = () => {
    vx *= 0.92;
    vy *= 0.92;
    x += vx;
    y += vy;
    acotar();
    aplicar();
    raf = Math.hypot(vx, vy) > 0.3 ? requestAnimationFrame(inercia) : 0;
  };

  const abajo = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    if (e.button !== 0) return;
    e.preventDefault();
    cancelAnimationFrame(raf);
    activo = true;
    el.setPointerCapture(e.pointerId);
    ultimoX = e.clientX;
    ultimoY = e.clientY;
    ultimoT = performance.now();
    vx = vy = 0;
    el.style.zIndex = '20';
    document.documentElement.classList.add('lp-arrastrando');
  };
  const mover = (e: PointerEvent) => {
    if (!activo) return;
    const ahora = performance.now();
    const dt = Math.max(1, ahora - ultimoT);
    const dx = e.clientX - ultimoX;
    const dy = e.clientY - ultimoY;
    x += dx;
    y += dy;
    // Velocidad en px por cuadro de 16 ms, suavizada.
    vx = vx * 0.6 + (dx / dt) * 16 * 0.4;
    vy = vy * 0.6 + (dy / dt) * 16 * 0.4;
    ultimoX = e.clientX;
    ultimoY = e.clientY;
    ultimoT = ahora;
    aplicar();
  };
  const arriba = (e: PointerEvent) => {
    if (!activo) return;
    activo = false;
    if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    document.documentElement.classList.remove('lp-arrastrando');
    raf = requestAnimationFrame(inercia);
  };

  el.addEventListener('pointerdown', abajo);
  el.addEventListener('pointermove', mover);
  el.addEventListener('pointerup', arriba);
  el.addEventListener('pointercancel', arriba);
  return () => {
    cancelAnimationFrame(raf);
    el.removeEventListener('pointerdown', abajo);
    el.removeEventListener('pointermove', mover);
    el.removeEventListener('pointerup', arriba);
    el.removeEventListener('pointercancel', arriba);
    el.style.translate = '';
    el.style.zIndex = '';
    document.documentElement.classList.remove('lp-arrastrando');
  };
}
