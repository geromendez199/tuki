// Medición compartida por los scripts de auditoría visual: se evalúa dentro de la página.
// Informa scroll horizontal, objetivos táctiles < 48 px, texto recortado y contraste (4.5:1; 3:1 en texto grande).
export const medir = () => {
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0;
  };
  const lum = ([r, g, b]) => {
    const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const rgba = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (m) { const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p[3] ?? 1]; } return null; };
  const canvas = document.createElement('canvas').getContext('2d');
  const aRgb = (c) => { canvas.fillStyle = '#000'; canvas.fillStyle = c; const v = canvas.fillStyle; if (v.startsWith('#')) return [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16), 1]; return rgba(v); };
  const fondoDe = (el) => {
    let capa = [];
    for (let n = el; n; n = n.parentElement) {
      const c = aRgb(getComputedStyle(n).backgroundColor);
      if (c && c[3] > 0) { capa.push(c); if (c[3] >= 1) break; }
    }
    let base = [255, 255, 255];
    if (!capa.length || capa[capa.length - 1][3] < 1) base = aRgb(getComputedStyle(document.documentElement).backgroundColor)?.slice(0, 3) ?? [255, 255, 255];
    for (const c of capa.reverse()) base = base.map((v, i) => Math.round(c[i] * c[3] + v * (1 - c[3])));
    return base;
  };
  const out = { scrollX: document.documentElement.scrollWidth > window.innerWidth + 1 ? `${document.documentElement.scrollWidth}>${window.innerWidth}` : null, tactiles: [], recortes: [], contraste: [] };
  const interactivos = [...document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, [role=switch], [role=button]')].filter(visible);
  for (const el of interactivos) {
    const r = el.getBoundingClientRect();
    // Un enlace dentro de un párrafo (en línea) está exento por WCAG 2.5.8; igual se informa aparte si es chico.
    // Casilla o radio: el área tocable es su etiqueta (label), que es lo que se mide.
    if (el.tagName === 'INPUT' && ['checkbox', 'radio'].includes(el.type)) {
      const et = el.closest('label') ?? (el.id ? document.querySelector(`label[for="${el.id}"]`) : null);
      if (et) { const e = et.getBoundingClientRect(); if (e.height >= 47.5 && e.width >= 47.5) continue; }
    }
    const enLinea = el.tagName === 'A' && getComputedStyle(el).display === 'inline' && el.closest('p, li');
    if ((r.height < 47.5 || r.width < 47.5) && !enLinea) out.tactiles.push(`${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') || el.textContent || el.id || '').trim().slice(0, 40)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  for (const el of document.querySelectorAll('body *')) {
    if (!visible(el)) continue;
    const s = getComputedStyle(el);
    if ((s.overflow === 'hidden' || s.overflowX === 'hidden' || s.textOverflow === 'ellipsis') && el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 1 && el.textContent.trim() && !el.matches('svg, svg *')) {
      out.recortes.push(`${el.tagName.toLowerCase()} "${el.textContent.trim().slice(0, 40)}" ${el.scrollWidth}>${el.clientWidth}`);
    }
  }
  const vistos = new Set();
  for (const el of document.querySelectorAll('body *')) {
    if (!visible(el) || vistos.has(el)) continue;
    const propio = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
    if (!propio) continue;
    vistos.add(el);
    const s = getComputedStyle(el);
    const fg = aRgb(s.color);
    if (!fg) continue;
    const bg = fondoDe(el);
    const fgMezcla = fg.slice(0, 3).map((v, i) => Math.round(v * fg[3] + bg[i] * (1 - fg[3])));
    const l1 = lum(fgMezcla), l2 = lum(bg);
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    const px = parseFloat(s.fontSize), peso = Number(s.fontWeight);
    const grande = px >= 24 || (px >= 18.66 && peso >= 700);
    if (ratio < (grande ? 3 : 4.5) && !el.closest('[disabled], [aria-disabled=true]')) out.contraste.push(`${el.tagName.toLowerCase()} "${el.textContent.trim().slice(0, 30)}" ${ratio.toFixed(2)} (${px}px)`);
  }
  return out;
};
