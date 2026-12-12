import type { Page } from '@playwright/test';
import { expect, test } from './base';

// Portada "cartel de club" (/). Las pruebas evitan la apertura con su cookie de sesión, salvo la que la mide.
async function abrir(page: Page, { conApertura = false } = {}) {
  if (!conApertura) await page.context().addCookies([{ name: 'tuki_apertura', value: '1', url: 'http://127.0.0.1:3100' }]);
  await page.goto('/', { waitUntil: 'networkidle' });
}

test('el buscador lleva a /reservar con el deporte elegido', async ({ page }) => {
  await abrir(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Canchas de fútbol 5, pádel y tenis' })).toBeVisible();
  const buscador = page.getByRole('form', { name: 'Buscar una cancha' });
  await buscador.getByLabel('Deporte').selectOption('padel');
  await buscador.getByRole('button', { name: 'Ver canchas disponibles' }).click();
  await page.waitForURL(/\/reservar\?categoria=padel/);
});

test('las tarjetas y etiquetas apuntan a su deporte y "Registrar mi cancha" abre el alta', async ({ page }) => {
  await abrir(page);
  const deportes = page.getByRole('region', { name: 'Elegí el deporte' });
  for (const [nombre, slug] of [['Fútbol 5', 'futbol-5'], ['Fútbol 7', 'futbol-7'], ['Pádel', 'padel'], ['Tenis', 'tenis'], ['Servicios por horario', 'servicio-por-horario']]) {
    await expect(deportes.getByRole('link', { name: `Ver horarios libres de ${nombre}` })).toHaveAttribute('href', `/reservar?categoria=${slug}`);
  }
  const hoy = page.getByRole('region', { name: '¡HOY SE JUEGA!' });
  for (const slug of ['futbol-5', 'padel', 'tenis']) {
    expect(await hoy.locator(`a[href="/reservar?categoria=${slug}"]`).count()).toBeGreaterThan(0);
  }
  await page.getByRole('region', { name: 'Tu agenda, tu caja y tus clientes' }).getByRole('link', { name: 'Registrar mi cancha' }).click();
  await page.waitForURL(/\/registrar-local$/);
});

test('los registros ilustrativos dicen que son ejemplo', async ({ page }) => {
  await abrir(page);
  expect(await page.getByText('Ejemplo', { exact: true }).count()).toBeGreaterThan(3);
  await expect(page.getByRole('region', { name: 'Comprobante de reserva de ejemplo' }).first()).toBeAttached();
  await expect(page.getByText('Las planillas y el comprobante de esta página son ejemplos con datos ficticios.')).toBeVisible();
  const texto = (await page.locator('main').innerText()).toLowerCase();
  for (const prohibida of ['experiencia', 'excelencia', 'soluciones', '¡listo!', 'innovador']) expect(texto).not.toContain(prohibida);
});

test.describe('sin JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('el contenido está completo y la apertura no tapa nada', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-apertura]')).toBeHidden();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    for (const n of [1, 2, 3, 4]) await expect(page.locator(`#paso-${n} h3`)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Tu agenda, tu caja y tus clientes' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Tu próximo turno empieza acá' })).toBeVisible();
  });
});

test.describe('movimiento reducido', () => {
  test.use({ reducedMotion: 'reduce' });
  test('no hay apertura, ni secciones fijas, ni scroll secuestrado', async ({ page }) => {
    await abrir(page, { conApertura: true });
    await expect(page.locator('[data-apertura]')).toBeHidden();
    await expect(page.locator('.lp--movimiento')).toHaveCount(0);
    await expect(page.locator('.pin-spacer')).toHaveCount(0);
    const antes = await page.evaluate(() => window.scrollY);
    await page.mouse.move(200, 300);
    await page.mouse.wheel(0, 600);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(antes + 300);
  });
});

test('la apertura se ve en la primera visita, se retira sola y no vuelve en la sesión', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const capa = page.locator('[data-apertura]');
  await expect(capa).toBeAttached();
  await expect(capa).toBeHidden({ timeout: 4000 });
  await page.reload();
  await expect(page.locator('[data-apertura]')).toHaveCount(0);
});

test('en escritorio cada gesto de rueda avanza un solo paso', async ({ page }, info) => {
  test.skip(info.project.name !== 'escritorio', 'la sección fija es solo de escritorio');
  await abrir(page);
  await expect(page.locator('.lp--movimiento')).toHaveCount(1);
  // Al comienzo del tramo fijo (scrollIntoView lo dejaría a mitad de camino).
  await page.evaluate(() => window.scrollTo(0, document.querySelector('#como-reservas')!.getBoundingClientRect().top + window.scrollY));
  const pin = page.locator('[data-pasos-pin]');
  await expect.poll(async () => (await pin.boundingBox())?.y ?? 99).toBeLessThan(2);
  const activo = () => page.locator('.lp-paso.es-activo').getAttribute('data-paso');
  await expect.poll(activo).toBe('0');
  await page.mouse.move(640, 400);
  // Un gesto de trackpad: varios eventos seguidos cuentan como uno.
  for (let i = 0; i < 6; i++) await page.mouse.wheel(0, 40);
  await expect.poll(activo, { timeout: 3000 }).toBe('1');
  await page.waitForTimeout(400);
  expect(await activo()).toBe('1');
  await page.waitForTimeout(700);
  await page.mouse.wheel(0, 120);
  await expect.poll(activo, { timeout: 3000 }).toBe('2');
  // Las píldoras llevan al paso y marcan el actual.
  await page.getByRole('navigation', { name: 'Pasos' }).getByRole('link', { name: /Tu comprobante/ }).click();
  await expect.poll(activo, { timeout: 3000 }).toBe('3');
  await expect(page.locator('[data-ir-paso="3"]')).toHaveAttribute('aria-current', 'step');
});
