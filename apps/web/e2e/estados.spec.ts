import { esperar404, expect, test } from './base';

// 404: la ruta que no existe responde 404 real; el aviso se lee y la ilustración es decorativa.
test('una dirección que no existe responde 404 con el aviso y salidas', async ({ page }) => {
  esperar404('http://127.0.0.1:3100/no-existe-esta-ruta');
  const r = await page.goto('/no-existe-esta-ruta');
  expect(r?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1, name: 'No encontramos esa página.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Volver al inicio' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ver turnos' })).toHaveAttribute('href', '/reservar');
  // Toda ilustración de estado está oculta para lectores de pantalla.
  const svgsVisibles = await page.locator('main svg:not([aria-hidden="true"])').evaluateAll((els) => els.filter((e) => !e.closest('[aria-hidden="true"]')).length);
  expect(svgsVisibles).toBe(0);
});

test('un local que no existe responde 404 dentro del cascarón del cliente', async ({ page }) => {
  esperar404('http://127.0.0.1:3100/v/este-local-no-existe');
  const r = await page.goto('/v/este-local-no-existe');
  expect(r?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1, name: 'No encontramos esa página.' })).toBeVisible();
  // El menú del cliente sigue disponible: no se pierde la navegación.
  await expect(page.getByRole('link', { name: 'Tuki, inicio' }).first()).toBeVisible();
});
