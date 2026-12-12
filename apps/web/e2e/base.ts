import { expect, test as base } from '@playwright/test';

/**
 * `test` con un vigilante: cada prueba falla si la consola registra errores o si el navegador informa una violación de la CSP
 * (script, imagen, fuente, conexión o formulario bloqueados). Los avisos (warning) se imprimen pero no fallan.
 * Una prueba que visita a propósito una página 404 la declara con `esperar404(url)`: solo se ignora el aviso del navegador
 * por el 404 de ese documento exacto; cualquier otro error sigue fallando.
 */
export const test = base.extend<{ vigilante: void }>({
  vigilante: [
    async ({ page }, use, info) => {
      const errores: string[] = [];
      page.on('console', (m) => {
        if (m.type() === 'error') errores.push(`console.error: ${m.text()} @ ${m.location().url}`);
        if (m.type() === 'warning') console.log(`[aviso de consola] ${m.text().slice(0, 200)}`);
      });
      page.on('pageerror', (e) => errores.push(`pageerror: ${e.message}`));
      await page.addInitScript(() => {
        document.addEventListener('securitypolicyviolation', (e) => {
          console.error(`CSP: ${e.violatedDirective} bloqueó ${e.blockedURI || "(inline)"} en ${e.documentURI} (origen: ${e.sourceFile}:${e.lineNumber}, muestra: ${(e.sample || "").slice(0, 80)})`);
        });
      });
      await use();
      const esperados = info.annotations.filter((a) => a.type === 'documento-404').map((a) => a.description);
      const reales = errores.filter(
        (e) => !esperados.some((url) => e === `console.error: Failed to load resource: the server responded with a status of 404 (Not Found) @ ${url}`),
      );
      expect(reales, `errores de consola o CSP en "${info.title}"`).toEqual([]);
    },
    { auto: true },
  ],
});

/** Declara que la prueba visita `url` sabiendo que responde 404 (ver el vigilante). */
export function esperar404(url: string) {
  test.info().annotations.push({ type: 'documento-404', description: url });
}

export { expect };
