import { expect, test } from './base';

// Recorre las pantallas con la CSP real de producción (next build + next start). El vigilante de base.ts hace fallar la prueba
// ante cualquier error de consola o violación de la política. /panel y /admin sin sesión muestran su pantalla de ingreso o aviso.
const RUTAS = ['/', '/explorar', '/reservar', '/v/demo-complejo-sur', '/ingresar', '/registro', '/mis-turnos', '/panel', '/panel/turnos', '/admin', '/torneos', '/buscar-equipo', '/mi-perfil'];

for (const ruta of RUTAS) {
  test(`sin errores de consola ni CSP: ${ruta}`, async ({ page }) => {
    const respuesta = await page.goto(ruta, { waitUntil: 'networkidle' });
    expect(respuesta?.status(), `estado HTTP de ${ruta}`).toBeLessThan(400);
    const csp = respuesta?.headers()['content-security-policy'] ?? '';
    expect(csp).toContain("default-src 'self'");
    expect(csp).not.toMatch(/mercadopago|mlstatic/);
    await expect(page.locator('main, body').first()).toBeVisible();
  });
}

test('las fuentes de la página se cargan desde el propio sitio', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const fuentes = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family));
  expect(fuentes.length, 'al menos una fuente cargada').toBeGreaterThan(0);
});
