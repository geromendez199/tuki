// Auditoría visual manual (no es un spec): recorre pantallas públicas y del panel en 6 anchos y 2 temas y mide
//   scroll horizontal, objetivos táctiles < 48 px, texto recortado, contraste < 4.5:1 (3:1 en texto grande) y foco visible.
// Uso: servidores arriba (ver README) y `node e2e/auditoria-visual.mjs [carpeta-de-capturas]`.
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { medir } from './auditoria-medir.mjs';

const BASE = process.env.AUDIT_BASE ?? 'http://127.0.0.1:3100';
const SALIDA = process.argv[2] ?? 'auditoria';
const ANCHOS = [320, 360, 768, 1024, 1440, 2560];
const TEMAS = ['light', 'dark'];
const PUBLICAS = ['/', '/reservar', '/ingresar', '/registro', '/registrar-local', '/privacidad', '/terminos', '/torneos', '/buscar-equipo', process.env.AUDIT_LOCAL ?? '/v/cancha-del-parque-movil'];
const PANEL = ['/panel', '/panel/turnos', '/panel/caja', '/panel/clientes', '/panel/local'];
mkdirSync(SALIDA, { recursive: true });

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
