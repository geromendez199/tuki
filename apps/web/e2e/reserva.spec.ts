import { expect, test } from '@playwright/test';

const MOCK = 'http://127.0.0.1:54399';

type Estado = { reservas: Array<{ codigo: string; estado: string; nombre: string | null; telefono: string | null }>; sinManejar: string[] };
const estadoServidor = async (): Promise<Estado> => (await fetch(`${MOCK}/__estado`)).json();

/** YYYY-MM-DD de mañana en la zona de Rafaela (los horarios de hoy pueden haber pasado). */
function manana(): string {
  const d = new Date(Date.now() + 24 * 3_600_000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }).format(d);
}

test.beforeEach(async () => {
  await fetch(`${MOCK}/__reset`, { method: 'POST' });
});

test('reserva completa: explorar, local, horario, datos, confirmación y cancelación por código', async ({ page }) => {
  // 1. /explorar redirige a la búsqueda y lista el local.
  await page.goto('/explorar');
  await expect(page).toHaveURL(/\/reservar/);
  await expect(page.getByRole('heading', { level: 1, name: 'Reservar una cancha' })).toBeVisible();
  await page.getByRole('link', { name: 'Complejo Demo Sur' }).click();

  // 2. Ficha del local: elige mañana y el primer horario libre.
  await expect(page.getByRole('heading', { level: 1, name: 'Complejo Demo Sur' })).toBeVisible();
  await page.locator('input#fecha').fill(manana());
  await page.getByRole('button', { name: 'Ver horarios' }).click();
  await expect(page).toHaveURL(new RegExp(`fecha=${manana()}`));
  const horario = page.getByRole('link', { name: /^Reservar Cancha 1 a las/ }).first();
  await expect(horario).toBeVisible();
  await horario.click();

  // 3. Datos de contacto y confirmación.
  await expect(page.getByRole('heading', { level: 1, name: 'Confirmá tu turno' })).toBeVisible();
  await expect(page.locator('[data-cobro="sin_cobro_en_linea"]')).toHaveText('La seña no se cobra en línea; el local te confirma el pago.');
  await page.getByLabel('Nombre').fill('Persona de Prueba');
  await page.getByLabel('WhatsApp').fill('+54 9 3492 000000');
  await page.getByRole('button', { name: 'Confirmar turno' }).click();

  // 4. Comprobante: lo que se ve tiene que coincidir con lo que quedó en el servidor.
  await expect(page).toHaveURL(/\/reserva\/[A-Z0-9]{4,12}\?nueva=1/);
  await expect(page.getByRole('status').filter({ hasText: 'Reserva confirmada.' })).toBeVisible();
  const codigo = new URL(page.url()).pathname.split('/').pop()!;
  await expect(page.getByText('Estado:')).toContainText('Pendiente de confirmar el pago');
  await expect(page.getByRole('heading', { name: 'Pagá la seña' })).toBeVisible();
  await expect(page.getByText('demo.sur.alias')).toBeVisible();

  let servidor = await estadoServidor();
  expect(servidor.reservas).toHaveLength(1);
  expect(servidor.reservas[0]).toMatchObject({ codigo, estado: 'pending_payment', nombre: 'Persona de Prueba', telefono: '+54 9 3492 000000' });

  // 5. Vuelve con el código (sin sesión) y cancela.
  await page.goto(`/reserva/${codigo}`);
  await expect(page.getByRole('heading', { level: 1, name: 'Tu código de reserva' })).toBeVisible();
  await page.getByRole('button', { name: 'Cancelar mi turno' }).click();
  await expect(page).toHaveURL(/cancelada=1/);
  await expect(page.getByRole('status').filter({ hasText: 'Reserva cancelada.' })).toBeVisible();
  await expect(page.getByText('Estado:')).toContainText('Cancelada');
  await expect(page.getByRole('button', { name: 'Cancelar mi turno' })).toHaveCount(0);

  servidor = await estadoServidor();
  expect(servidor.reservas[0]).toMatchObject({ codigo, estado: 'cancelled' });
  expect(servidor.sinManejar, 'el mock no debería recibir llamadas que no maneja').toEqual([]);
});

test('un horario ya reservado no se puede reservar de nuevo', async ({ page }) => {
  await page.goto(`/v/demo-complejo-sur?fecha=${manana()}`);
  const horario = page.getByRole('link', { name: /^Reservar Cancha 1 a las/ }).first();
  await horario.click();
  await expect(page.getByRole('heading', { level: 1, name: 'Confirmá tu turno' })).toBeVisible();
  const urlDelPasoDeDatos = page.url();
  await page.getByLabel('Nombre').fill('Primera Persona');
  await page.getByLabel('WhatsApp').fill('+54 9 3492 111111');
  await page.getByRole('button', { name: 'Confirmar turno' }).click();
  await expect(page).toHaveURL(/nueva=1/);

  // La URL del paso de datos del mismo horario ya no tiene turno libre.
  await page.goto(urlDelPasoDeDatos);
  await expect(page.getByRole('heading', { level: 1, name: 'Ese horario ya no está disponible' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Volver a los horarios' })).toBeVisible();
});

test('un código que no existe muestra el aviso y no rompe', async ({ page }) => {
  await page.goto('/reserva/NOEXISTE99');
  await expect(page.getByRole('heading', { level: 1, name: 'No encontramos esa reserva' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ver locales' })).toBeVisible();
});
