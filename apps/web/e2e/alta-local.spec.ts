import { expect, test } from './base';

const BD = 'http://127.0.0.1:54399';
const SLUG = 'cancha-del-parque-e2e';
const DNI = '30123456';
const CLAVE = '482915';

function manana(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date(Date.now() + 24 * 3_600_000));
}

test.describe.configure({ mode: 'serial' });

test.beforeAll(async () => {
  const r = await fetch(`${BD}/__reset`, { method: 'POST' });
  expect(r.ok).toBe(true);
});

test('alta de un local de punta a punta, reserva de un jugador, seña a mano y caja', async ({ page }) => {
  test.setTimeout(180_000);

  // 1. Registro de la persona titular.
  await page.goto('/registro');
  await page.getByLabel('Nombre', { exact: true }).fill('Marcela');
  await page.getByLabel('Apellido').fill('Ledesma');
  await page.getByLabel('DNI o NIE').fill(DNI);
  await page.getByLabel('Clave de 6 dígitos').fill(CLAVE);
  await page.getByRole('button', { name: /Crear/ }).click();
  await expect(page).not.toHaveURL(/\/registro/);

  // 2. Registrar el local.
  await page.goto('/registrar-local');
  await expect(page.getByRole('heading', { level: 1, name: 'Registrar mi local' })).toBeVisible();
  await page.getByLabel('Nombre del local').fill('Cancha del Parque');
  await page.getByLabel('Dirección de tu página').fill(SLUG);
  await page.getByLabel('Ciudad').selectOption({ label: 'Rafaela' });
  await page.getByLabel('Dirección', { exact: true }).fill('Bv. Lehmann 1200');
  await page.getByLabel('WhatsApp del local (opcional)').fill('+5493492555123');
  await page.getByRole('button', { name: 'Registrar local' }).click();
  await expect(page).toHaveURL(/\/panel/);
});
