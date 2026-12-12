// fit: ajusta las palabras gigantes (data-fit="0.9") a una fracción del ancho de su contenedor.
// Sin JavaScript queda el tamaño en vw del CSS. Solo se aplica a textos de una línea (white-space: nowrap).
export function iniciarFit(raiz: HTMLElement): () => void {
  const elementos = Array.from(raiz.querySelectorAll<HTMLElement>('[data-fit]'));
  const medir = () => {
    for (const el of elementos) {
      if (getComputedStyle(el).whiteSpace !== 'nowrap') {
        el.style.fontSize = '';
        continue;
      }
      const contenedor = el.parentElement;
      if (!contenedor) continue;
      const fraccion = Number(el.dataset.fit) || 0.9;
      // Se mide el ancho real del texto (max-content): scrollWidth no cuenta el desborde izquierdo si está centrado.
      el.style.fontSize = '100px';
      el.style.width = 'max-content';
      const ancho = el.getBoundingClientRect().width;
      el.style.width = '';
      if (!ancho) continue;
      const disponible = contenedor.clientWidth * fraccion;
      el.style.fontSize = `${Math.max(32, Math.floor((100 * disponible) / ancho))}px`;
    }
  };
  medir();
  document.fonts?.ready.then(medir).catch(() => {});
  const ro = new ResizeObserver(() => medir());
  elementos.forEach((el) => el.parentElement && ro.observe(el.parentElement));
  return () => {
    ro.disconnect();
    elementos.forEach((el) => (el.style.fontSize = ''));
  };
}
