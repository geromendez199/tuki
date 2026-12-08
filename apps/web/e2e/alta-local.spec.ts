import { expect, test } from './base';

const BD = 'http://127.0.0.1:54399';
// Cada proyecto (móvil, escritorio) usa su propio local y su propia persona: la caché de datos de Next (60 s) se indexa por slug.
let SLUG = '';
let DNI = '';
const CLAVE = '482915';

function manana(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date(Date.now() + 24 * 3_600_000));
}

test.describe.configure({ mode: 'serial' });

test.beforeAll(async ({}, info) => {
  const movil = info.project.name.startsWith('movil');
  SLUG = movil ? 'cancha-del-parque-movil' : 'cancha-del-parque-escritorio';
  DNI = movil ? '30123457' : '30123456';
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
  await page.getByLabel('Ciudad').selectOption('Rafaela');
  await page.getByLabel('Dirección', { exact: true }).fill('Bv. Lehmann 1200');
  await page.getByLabel('WhatsApp del local (opcional)').fill('+5493492555123');
  await page.getByRole('button', { name: 'Registrar local' }).click();
  await expect(page).toHaveURL(/\/panel/);

  // 3. Mi local: datos, ubicación y WhatsApp.
  await page.goto('/panel/local');
  await expect(page.getByRole('heading', { level: 1, name: 'Mi local' })).toBeVisible();
  await page.getByLabel('Barrio').fill('Centro');
  await page.getByLabel('Descripción').fill('Dos canchas de fútbol 5 con césped sintético.');
  await page.getByRole('button', { name: 'Guardar datos', exact: true }).click();
  await expect(page.getByText('Datos del local guardados.')).toBeVisible();

  // Cobro: transferencia con alias.
  await page.getByLabel('Medio de cobro').selectOption('transferencia');
  await page.getByLabel('Alias, CBU o cuenta').fill('cancha.parque.alias');
  await page.getByRole('button', { name: 'Guardar datos de cobro' }).click();
  await expect(page.getByText('Datos de cobro guardados')).toBeVisible();

  // Seña del 30 % del total.
  await page.getByLabel('Porcentaje del total que se paga al reservar').fill('30');
  await page.getByRole('button', { name: 'Guardar seña' }).click();
  await expect(page.getByText('Seña guardada: 30% del total')).toBeVisible();

  // Antes de tener cancha y horarios no se puede publicar.
  await expect(page.getByRole('switch', { name: /Publicado en Tuki/ })).toBeDisabled();

  // 4. Cancha con precio y dos duraciones.
  await page.getByRole('button', { name: 'Canchas', exact: true }).click();
  await page.getByRole('button', { name: 'Agregar cancha' }).click();
  await page.getByLabel('Nombre', { exact: true }).fill('Cancha 1');
  await page.getByLabel('Precio por turno').fill('20000');
  await page.getByLabel('90 minutos').check();
  await page.getByRole('button', { name: 'Guardar cancha' }).click();
  await expect(page.getByText(/Cancha 1 · .*60 o 90 min/)).toBeVisible();

  // 5. Horarios: todos los días de 10:00 a 23:00.
  await page.getByRole('button', { name: 'Horarios', exact: true }).click();
  const dias = page.locator('fieldset', { hasText: 'Abierto' });
  await expect(dias).toHaveCount(7);
  const cantidad = 7;
  for (let i = 0; i < cantidad; i++) {
    await dias.nth(i).getByLabel('Abierto').check();
    await dias.nth(i).locator('input[type="time"]').first().fill('10:00');
    await dias.nth(i).locator('input[type="time"]').nth(1).fill('23:00');
  }
  await page.getByRole('button', { name: 'Guardar horarios' }).click();
  await expect(page.locator('p[role="alert"]')).toHaveCount(0);
  await expect(page.getByText('Horarios guardados.', { exact: true })).toBeVisible();

  // 6. Tarifa nocturna.
  await page.getByRole('button', { name: 'Tarifas', exact: true }).click();
  await page.getByRole('button', { name: 'Nueva tarifa' }).click();
  await page.getByLabel('Nombre', { exact: true }).fill('Nocturna');
  await page.getByLabel(/^Precio por turno/).fill('25000');
  await page.getByLabel('Desde', { exact: true }).fill('20:00');
  await page.getByLabel('Hasta', { exact: true }).fill('23:00');
  await page.getByRole('button', { name: 'Guardar tarifa' }).click();
  await expect(page.getByText('Tarifa creada')).toBeVisible();

  // 7. Publicar.
  await page.getByRole('button', { name: 'General', exact: true }).click();
  const publicado = page.getByRole('switch', { name: /Publicado en Tuki/ });
  await expect(publicado).toBeEnabled();
  await publicado.click();
  await expect(page.getByText('Local publicado. Ya se pueden reservar turnos.')).toBeVisible();

  // 8. El local aparece en /reservar (lo que /explorar redirige) y en su ficha.
  await page.goto('/explorar');
  await expect(page).toHaveURL(/\/reservar/);
  await expect(page.getByRole('link', { name: 'Cancha del Parque' })).toBeVisible();
  await page.goto(`/v/${SLUG}`);
  await expect(page.getByRole('heading', { level: 1, name: 'Cancha del Parque' })).toBeVisible();
});

test('un jugador reserva; el equipo ve el turno, registra la seña a mano y queda en caja', async ({ page, browser }) => {
  test.setTimeout(180_000);
  const dia = manana();

  // Jugador sin cuenta (contexto aparte: no comparte la sesión del titular).
  const jugador = await browser.newContext({ locale: 'es-AR', timezoneId: 'America/Argentina/Buenos_Aires' });
  const pj = await jugador.newPage();
  await pj.goto(`/v/${SLUG}?fecha=${dia}`);
  const horario = pj.getByRole('link', { name: /^Reservar Cancha 1 a las/ }).first();
  await expect(horario).toBeVisible();
  await horario.click();
  await expect(pj.getByRole('heading', { level: 1, name: 'Confirmá tu turno' })).toBeVisible();
  await expect(pj.locator('[data-cobro="sin_cobro_en_linea"]')).toHaveText('La seña no se cobra en línea; el local te confirma el pago.');
  await pj.getByLabel('Nombre').fill('Julián Gómez');
  await pj.getByLabel('WhatsApp').fill('+54 9 3492 444555');
  await pj.getByRole('button', { name: 'Confirmar turno' }).click();
  await expect(pj).toHaveURL(/\/reserva\/[A-Z0-9]{4,12}\?nueva=1/);
  await expect(pj.getByText('Estado:')).toContainText('Pendiente de confirmar el pago');
  await expect(pj.getByText('cancha.parque.alias')).toBeVisible();
  await jugador.close();

  // El titular vuelve a entrar con DNI y clave y ve el turno de mañana.
  await page.goto('/ingresar');
  await page.getByLabel('DNI o NIE').fill(DNI);
  await page.getByLabel('Clave de 6 dígitos').fill(CLAVE);
  await page.getByRole('button', { name: /Ingresar/ }).click();
  await expect(page).not.toHaveURL(/\/ingresar/);
  await page.goto('/panel/turnos');
  await page.getByRole('button', { name: 'Día siguiente' }).click();
  await page.getByRole('button', { name: /Julián Gómez/ }).click();
  await expect(page.getByText('Aviso')).toHaveCount(0);

  // Aviso manual por WhatsApp: abre wa.me al teléfono del cliente con el mensaje armado.
  const aviso = page.getByRole('link', { name: /Avisar por WhatsApp/ });
  await expect(aviso).toHaveAttribute('href', /^https:\/\/wa\.me\/5493492444555\?text=/);

  // Seña a mano por transferencia.
  await page.getByLabel('Cobrar la seña con').selectOption('transferencia');
  await page.getByRole('button', { name: /^Registrar seña de/ }).click();
  await expect(page.getByText(/Seña registrada/)).toBeVisible();

  // Caja: la seña aparece como movimiento.
  await page.goto('/panel/caja');
  await expect(page.getByRole('heading', { name: 'Movimientos' })).toBeVisible();
  // La seña cobrada a mano aparece en Caja: una sola vez, por transferencia, con su monto (30 % de $ 20.000).
  await expect(page.getByText('1 movimiento')).toBeVisible();
  await expect(page.getByText('Seña del turno')).toBeVisible();
  await expect(page.getByText(/Transferencia/).first()).toBeVisible();
  await expect(page.getByText(/6\.000/).first()).toBeVisible();
  await expect(page.getByText(/ahora incluyen las señas/)).toBeVisible();
  // El saldo se cobra aparte: 70 % de $ 20.000. La seña no se duplica.
  await page.getByRole('button', { name: 'Registrar cobro' }).click();
  await page.getByLabel('Fecha del turno').fill(dia);
  await page.getByLabel('Turno', { exact: true }).selectOption({ index: 0 });
  await page.getByLabel('Monto').fill('14000');
  await page.locator('#cobro-medio').selectOption('efectivo');
  await page.locator('button[type="submit"]', { hasText: 'Registrar cobro' }).click();
  await expect(page.getByText('Cobro registrado')).toBeVisible();
  await expect(page.getByText('2 movimientos')).toBeVisible();
  await expect(page.getByText('Seña del turno')).toHaveCount(1);
  await expect(page.getByText('Saldo del turno').first()).toBeVisible();
});

test('un código que no existe muestra el aviso y no rompe', async ({ page }) => {
  await page.goto('/reserva/NOEXISTE99');
  await expect(page.getByRole('heading', { level: 1, name: 'No encontramos esa reserva' })).toBeVisible();
});
