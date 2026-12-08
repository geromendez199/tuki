import { expect, test as base } from '@playwright/test';

/**
 * `test` con un vigilante: cada prueba falla si la consola registra errores o si el navegador informa una violación de la CSP
 * (script, imagen, fuente, conexión o formulario bloqueados). Los avisos (warning) se imprimen pero no fallan.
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
      expect(errores, `errores de consola o CSP en "${info.title}"`).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
