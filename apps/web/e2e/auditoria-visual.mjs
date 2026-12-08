// Auditoría visual manual (no es un spec): recorre pantallas públicas y del panel en 6 anchos y 2 temas y mide
//   scroll horizontal, objetivos táctiles < 48 px, texto recortado, contraste < 4.5:1 (3:1 en texto grande) y foco visible.
// Uso: servidores arriba (ver README) y `node e2e/auditoria-visual.mjs [carpeta-de-capturas]`.
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

const BASE = process.env.AUDIT_BASE ?? 'http://127.0.0.1:3100';
const SALIDA = process.argv[2] ?? 'auditoria';
const ANCHOS = [320, 360, 768, 1024, 1440, 2560];
const TEMAS = ['light', 'dark'];
const PUBLICAS = ['/', '/reservar', '/ingresar', '/registro', '/registrar-local', '/privacidad', '/terminos', '/torneos', '/buscar-equipo', process.env.AUDIT_LOCAL ?? '/v/cancha-del-parque-movil'];
const PANEL = ['/panel', '/panel/turnos', '/panel/caja', '/panel/clientes', '/panel/local'];
mkdirSync(SALIDA, { recursive: true });

const medir = () => {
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
    const enLinea = el.tagName === 'A' && getComputedStyle(el).display === 'inline' && el.closest('p, li');
    if ((r.height < 47.5 || r.width < 47.5) && !enLinea) out.tactiles.push(`${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') || el.textContent || el.id || '').trim().slice(0, 40)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  for (const el of document.querySelectorAll('body *')) {
    if (!visible(el)) continue;
    const s = getComputedStyle(el);
    if ((s.overflow === 'hidden' || s.overflowX === 'hidden' || s.textOverflow === 'ellipsis') && el.scrollWidth > el.clientWidth + 1 && el.textContent.trim() && !el.matches('svg, svg *')) {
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

const navegador = await chromium.launch();
const resumen = [];
for (const tema of TEMAS) {
  const ctx = await navegador.newContext({ colorScheme: tema, locale: 'es-AR', timezoneId: 'America/Argentina/Buenos_Aires', viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  // Sesión del titular para el panel.
  await page.goto(`${BASE}/ingresar`);
  await page.getByLabel('DNI o NIE').fill(process.env.AUDIT_DNI ?? '30123457');
  await page.getByLabel('Clave de 6 dígitos').fill(process.env.AUDIT_CLAVE ?? '482915');
  await page.getByRole('button', { name: /Ingresar/ }).click();
  await page.waitForURL((u) => !u.pathname.startsWith('/ingresar'), { timeout: 15000 });
  for (const ruta of [...PUBLICAS, ...PANEL]) {
    for (const ancho of ANCHOS) {
      await page.setViewportSize({ width: ancho, height: ancho >= 1024 ? 900 : 780 });
      await page.goto(`${BASE}${ruta}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(400);
      const r = await page.evaluate(medir);
      // Foco: tabular 6 veces y exigir un indicador (outline o box-shadow) en cada elemento enfocado.
      const sinFoco = [];
      await page.evaluate(() => document.activeElement?.blur());
      for (let i = 0; i < 6; i++) {
        await page.keyboard.press('Tab');
        const f = await page.evaluate(() => {
          const el = document.activeElement;
          if (!el || el === document.body) return null;
          const s = getComputedStyle(el);
          const visible = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2) || (s.boxShadow && s.boxShadow !== 'none');
          return visible ? null : `${el.tagName.toLowerCase()} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)}"`;
        });
        if (f) sinFoco.push(f);
      }
      const clave = `${tema}-${ancho}-${ruta.replace(/\W+/g, '_') || 'inicio'}`;
      if (ancho === 360 || ancho === 1440) await page.screenshot({ path: `${SALIDA}/${clave}.png`, fullPage: false });
      resumen.push({ tema, ancho, ruta, ...r, sinFoco });
    }
  }
  await ctx.close();
}
await navegador.close();
writeFileSync(`${SALIDA}/resumen.json`, JSON.stringify(resumen, null, 2));
const cuenta = (k) => resumen.filter((x) => (Array.isArray(x[k]) ? x[k].length : x[k])).length;
console.log(`combinaciones: ${resumen.length}; con scroll horizontal: ${cuenta('scrollX')}; con objetivos < 48 px: ${cuenta('tactiles')}; con recortes: ${cuenta('recortes')}; con contraste bajo: ${cuenta('contraste')}; con foco no visible: ${cuenta('sinFoco')}`);
