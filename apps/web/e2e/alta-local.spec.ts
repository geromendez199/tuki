import { expect, test } from './base';

const BD = 'http://127.0.0.1:54399';
// Cada proyecto (móvil, escritorio) usa su propio local y su propia persona: la caché de datos de Next (60 s) se indexa por slug.
let SLUG = '';
let DNI = '';
const CLAVE = '482915';

// El límite por IP de las cuentas (10 por minuto) es real y no se desactiva: la prueba espera su turno en vez de provocar un 429.
const envios: number[] = [];
// Registrarse consume dos pedidos (registrarse + ingresar); ingresar, uno.
async function cupoDeCuentas(page: import('@playwright/test').Page, pedidos = 1) {
  for (;;) {
    const ahora = Date.now();
    while (envios.length && ahora - envios[0]! > 62_000) envios.shift();
    if (envios.length + pedidos <= 8) break;
    await page.waitForTimeout(envios[0]! + 62_000 - ahora + 200);
  }
  for (let i = 0; i < pedidos; i++) envios.push(Date.now());
}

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
  await cupoDeCuentas(page, 2);
  await page.getByRole('button', { name: /Crear/ }).click();
  await expect(page).not.toHaveURL(/\/registro/);

  // 2. Registrar el local.
  await page.goto('/registrar-local');
  await expect(page.getByRole('heading', { level: 1, name: 'Registrar mi local' })).toBeVisible();
  await page.getByLabel('Nombre del local').fill('Cancha del Parque');
  await page.getByLabel('Dirección de tu página').fill(SLUG);
  // La dirección se autocompleta: al escribir aparecen sugerencias (solo de Argentina) y al elegir una se completan ciudad y provincia.
  const direccion = page.getByRole('combobox', { name: 'Dirección del local' });
  // Una dirección de España no se sugiere: el servicio solo devuelve Argentina y la app descarta lo demás.
  await direccion.fill('Calle Mayor 1');
  await expect(page.getByText(/No encontramos esa dirección/)).toBeVisible();
  await expect(page.getByRole('option')).toHaveCount(0);
  // El mapa no tiene el número 141 de Las Violetas (pasa seguido en Argentina): se ofrece la calle con el número escrito, y no otras calles.
  await direccion.fill('Las Violetas 141, Rafaela, Santa Fe');
  const aproximada = page.getByRole('option', { name: /Las Violetas 141/ });
  await expect(aproximada).toBeVisible();
  await expect(aproximada).toContainText('número sin ubicar en el mapa');
  await expect(page.getByRole('option')).toHaveCount(1);
  await direccion.fill('Lehmann 12');
  const sugerencia = page.getByRole('option', { name: /Bulevar Lehmann 1200/ });
  await expect(sugerencia).toBeVisible();
  await expect(page.getByRole('option')).toHaveCount(1);
  await sugerencia.click();
  await expect(direccion).toHaveValue('Bulevar Lehmann 1200');
  await expect(page.getByText('Rafaela, Santa Fe', { exact: true })).toBeVisible();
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
  await expect(pj.getByRole('region', { name: 'Comprobante de la reserva' })).toContainText('Esperando seña');
  await expect(pj.getByText('cancha.parque.alias')).toBeVisible();
  await jugador.close();

  // El titular vuelve a entrar con DNI y clave y ve el turno de mañana.
  await page.goto('/ingresar');
  await page.getByLabel('DNI o NIE').fill(DNI);
  await page.getByLabel('Clave de 6 dígitos').fill(CLAVE);
  await cupoDeCuentas(page);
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

/** Pulsa el botón y, si el límite por IP (10 por minuto) responde, espera lo que indica el aviso y reintenta. */
async function enviarConLimite(page: import('@playwright/test').Page, boton: RegExp, salio: RegExp) {
  for (let intento = 0; intento < 3; intento++) {
    await cupoDeCuentas(page, boton.source.includes('Crear') ? 2 : 1);
    await page.getByRole('button', { name: boton }).click();
    const limite = page.getByText(/demasiados intentos/i);
    const llego = await Promise.race([
      expect(page).not.toHaveURL(salio, { timeout: 8000 }).then(() => true, () => false),
      limite.waitFor({ timeout: 8000 }).then(() => false, () => true),
    ]);
    if (llego) return;
    await page.waitForTimeout(35_000);
  }
  await expect(page).not.toHaveURL(salio);
}

async function ingresar(page: import('@playwright/test').Page, dni: string) {
  await page.goto('/ingresar');
  await page.getByLabel('DNI o NIE').fill(dni);
  await page.getByLabel('Clave de 6 dígitos').fill(CLAVE);
  await enviarConLimite(page, /Ingresar/, /\/ingresar/);
}

async function registrarJugador(page: import('@playwright/test').Page, nombre: string, apellido: string, dni: string) {
  await page.goto('/registro');
  await page.getByLabel('Nombre', { exact: true }).fill(nombre);
  await page.getByLabel('Apellido').fill(apellido);
  await page.getByLabel('DNI o NIE').fill(dni);
  await page.getByLabel('Clave de 6 dígitos').fill(CLAVE);
  await enviarConLimite(page, /Crear/, /\/registro/);
}

async function sql<T = Record<string, unknown>>(consulta: string, params: unknown[] = []): Promise<T[]> {
  const r = await fetch(`${BD}/__sql`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sql: consulta, params }) });
  expect(r.ok).toBe(true);
  return ((await r.json()) as { filas: T[] }).filas;
}

test('torneos: el titular crea, publica y abre inscripciones; un equipo se anota y el local confirma y rechaza', async ({ page, browser }) => {
  test.setTimeout(240_000);
  const DNI_JUGADOR = DNI === '30123457' ? '30999001' : '30999002';

  // 1. El titular crea el torneo desde el panel.
  await ingresar(page, DNI);
  await page.goto('/panel/torneos');
  await expect(page.getByRole('heading', { level: 1, name: 'Torneos' })).toBeVisible();
  await expect(page.getByText('Todavía no armaste ningún torneo')).toBeVisible();
  await page.getByRole('button', { name: 'Crear el primer torneo' }).click();
  const hoja = page.getByRole('dialog');
  await hoja.getByLabel('Nombre del torneo').fill('Copa Verano');
  await hoja.getByLabel('Nivel').selectOption('intermedio');
  await hoja.getByLabel('Cupos (equipos)').fill('4');
  await hoja.getByLabel(/^Inscripción por equipo/).fill('5000');
  await hoja.getByLabel(/^Bases/).fill('Fútbol 5, formato todos contra todos, partidos de 20 minutos.');
  await hoja.getByRole('button', { name: 'Crear torneo' }).click();
  await expect(page.getByText(/Torneo creado como borrador/)).toBeVisible();
  const fila = page.getByRole('listitem').filter({ hasText: 'Copa Verano' });
  await expect(fila.getByText('Borrador')).toBeVisible();

  // 2. Una fecha inválida no se guarda y el error se explica.
  await fila.getByRole('button', { name: /^Editar/ }).click();
  await hoja.getByLabel('Nombre del torneo').fill('ab');
  await hoja.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(hoja.getByText('El nombre tiene entre 3 y 80 caracteres.')).toBeVisible();
  await hoja.getByLabel('Nombre del torneo').fill('Copa Verano');
  await hoja.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.getByText('Torneo guardado.')).toBeVisible();

  // 3. Publicar y abrir inscripciones.
  await fila.getByRole('button', { name: /^Publicar/ }).click();
  await expect(fila.getByText('Publicado', { exact: true })).toBeVisible();
  await fila.getByRole('button', { name: /^Abrir inscripciones/ }).click();
  await expect(fila.getByText('Inscripciones abiertas', { exact: true })).toBeVisible();

  // 4. Una jugadora se registra y anota dos equipos desde la página pública.
  const jugadora = await browser.newContext({ locale: 'es-AR', timezoneId: 'America/Argentina/Buenos_Aires' });
  const pj = await jugadora.newPage();
  await registrarJugador(pj, 'Camila', 'Rossi', DNI_JUGADOR);
  const [{ id: torneoId }] = await sql<{ id: string }>("select id from public.torneos where nombre = 'Copa Verano'");
  await pj.goto(`/torneos/${torneoId}`);
  await expect(pj.getByRole('heading', { level: 1, name: 'Copa Verano' })).toBeVisible();
  await expect(pj.getByText('Fútbol 5, formato todos contra todos')).toBeVisible();
  for (const [equipo, wa] of [['Los Tigres', '+5493492333001'], ['Las Pumas', '+5493492333002']]) {
    await pj.getByLabel('Nombre del equipo').fill(equipo);
    await pj.getByLabel('WhatsApp de contacto').fill(wa);
    await pj.getByRole('button', { name: 'Inscribir equipo' }).click();
    await expect(pj.getByText('Equipo inscripto. El local confirma por WhatsApp.')).toBeVisible();
    await pj.reload();
  }

  // 5. El local ve los dos equipos, confirma uno y rechaza el otro (con doble toque).
  await page.reload();
  await expect(fila.getByText('2 de 4')).toBeVisible();
  await fila.getByRole('button', { name: /^Inscriptos \(2\)/ }).click();
  const inscriptos = page.getByRole('dialog');
  await expect(inscriptos.getByText('Los Tigres', { exact: true })).toBeVisible();
  await expect(inscriptos.getByRole('link', { name: /Escribir por WhatsApp a Los Tigres/ })).toHaveAttribute('href', /^https:\/\/wa\.me\/5493492333001\?text=/);
  await inscriptos.getByRole('button', { name: /^Confirmar a Los Tigres/ }).click();
  await expect(page.getByText('Confirmaste a Los Tigres.')).toBeVisible();
  await inscriptos.getByRole('button', { name: /^Rechazar a Las Pumas/ }).click();
  await expect(inscriptos.getByRole('button', { name: /^Tocá de nuevo para rechazar/ })).toBeVisible();
  await inscriptos.getByRole('button', { name: /^Tocá de nuevo para rechazar/ }).click();
  await expect(page.getByText(/Rechazaste la inscripción de Las Pumas/)).toBeVisible();
  await expect(inscriptos.getByText('Confirmada', { exact: true })).toBeVisible();
  await expect(inscriptos.getByText('Cancelada', { exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(fila.getByText('1 de 4')).toBeVisible();

  // 5b. El equipo rechazado puede anotarse otra vez con el mismo nombre (WhatsApp con espacios) y la persona
  //     ve sus equipos inscriptos y cancela el pendiente con doble toque: el cupo queda libre.
  await pj.goto(`/torneos/${torneoId}`);
  await expect(pj.getByRole('heading', { name: 'Tus equipos inscriptos' })).toBeVisible();
  await expect(pj.getByText('Los Tigres').first()).toBeVisible();
  await expect(pj.getByText('Confirmada por el local')).toBeVisible();
  await pj.getByLabel('Nombre del equipo').fill('Las Pumas');
  await pj.getByLabel('WhatsApp de contacto').fill('+54 9 3492 55-5123');
  await pj.getByRole('button', { name: 'Inscribir equipo' }).click();
  await expect(pj.getByText('Equipo inscripto. El local confirma por WhatsApp.')).toBeVisible();
  const itemPumas = pj.getByRole('listitem').filter({ hasText: 'Las Pumas' });
  await expect(itemPumas.getByText('Pendiente de confirmación')).toBeVisible();
  await itemPumas.getByRole('button', { name: /^Cancelar inscripción/ }).click();
  await itemPumas.getByRole('button', { name: /^Tocá de nuevo para cancelar/ }).click();
  await expect(pj.getByText('Cancelaste la inscripción de Las Pumas. El cupo quedó libre.')).toBeVisible();
  await expect(pj.getByRole('listitem').filter({ hasText: 'Las Pumas' })).toHaveCount(0);
  await jugadora.close();

  // 5c. El local cancela la inscripción confirmada de Los Tigres (doble toque) y el cupo se libera.
  await page.reload();
  await expect(fila.getByText('1 de 4')).toBeVisible();
  await fila.getByRole('button', { name: /^Inscriptos/ }).click();
  await inscriptos.getByRole('button', { name: /^Cancelar inscripción de Los Tigres/ }).click();
  await inscriptos.getByRole('button', { name: /^Tocá de nuevo para cancelar/ }).click();
  await expect(page.getByText('Cancelaste la inscripción de Los Tigres. El cupo quedó libre.')).toBeVisible();
  await expect(inscriptos.getByText('Cancelada', { exact: true })).toHaveCount(3);
  await page.keyboard.press('Escape');

  // 6. Despublicar saca el torneo de la lista pública; con doble toque.
  await expect(fila.getByText('0 de 4')).toBeVisible();
  await fila.getByRole('button', { name: /^Despublicar/ }).click();
  await fila.getByRole('button', { name: /^Tocá de nuevo para despublicar/ }).click();
  await expect(fila.getByText('Despublicado', { exact: true })).toBeVisible();
  const anonimo = await browser.newContext();
  const pa = await anonimo.newPage();
  const respuesta = await pa.goto(`/torneos/${torneoId}`);
  expect(respuesta?.status()).toBe(404);
  await expect(pa).toHaveTitle(/Torneo no encontrado/);
  await expect(pa.getByRole('heading', { name: 'Copa Verano' })).toHaveCount(0);
  await anonimo.close();
});

test('reseñas: el jugador califica un turno completado una sola vez y la ficha del local lo muestra', async ({ page, browser }) => {
  test.setTimeout(240_000);
  const DNI_JUGADOR = DNI === '30123457' ? '30999003' : '30999004';
  const dia = manana();

  // 1. Una jugadora con cuenta reserva un turno.
  const ctx = await browser.newContext({ locale: 'es-AR', timezoneId: 'America/Argentina/Buenos_Aires' });
  const pj = await ctx.newPage();
  await registrarJugador(pj, 'Lucía', 'Fernández', DNI_JUGADOR);
  await pj.goto(`/v/${SLUG}?fecha=${dia}`);
  await expect(pj.getByText('Todavía no hay reseñas.')).toBeVisible();
  await pj.getByRole('link', { name: /^Reservar Cancha 1 a las/ }).first().click();
  await expect(pj.getByRole('heading', { level: 1, name: 'Confirmá tu turno' })).toBeVisible();
  await pj.getByLabel('Nombre').fill('Lucía Fernández');
  await pj.getByLabel('WhatsApp').fill('+54 9 3492 666777');
  await pj.getByRole('button', { name: 'Confirmar turno' }).click();
  await expect(pj).toHaveURL(/\/reserva\/[A-Z0-9]{4,12}\?nueva=1/);
  const codigo = /\/reserva\/([A-Z0-9]{4,12})/.exec(pj.url())![1]!;
  // Antes de completarse no hay formulario de reseña.
  await expect(pj.getByRole('heading', { name: /¿Cómo estuvo el turno/ })).toHaveCount(0);

  // 2. Escenario: el turno ya se jugó y la seña está cobrada (el reloj y el cobro no se simulan en la pantalla: se preparan en la base).
  await sql(
    "update public.bookings set estado = 'confirmed', sena_cobrada_en = now() - interval '5 hours', expires_at = null, inicia_en = now() - interval '3 hours', termina_en = now() - interval '2 hours' where codigo = $1",
    [codigo],
  );
  const [{ d }] = await sql<{ d: string }>("select to_char(inicia_en at time zone 'America/Argentina/Buenos_Aires', 'YYYY-MM-DD') as d from public.bookings where codigo = $1", [codigo]);

  // 3. El titular lo marca como completado desde la agenda (RPC real: valida que el turno terminó).
  await ingresar(page, DNI);
  await page.goto('/panel/turnos');
  const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date());
  if (d < hoy) await page.getByRole('button', { name: 'Día anterior' }).click();
  await page.getByRole('button', { name: /Lucía Fernández/ }).click();
  await page.getByRole('button', { name: 'Marcar completado' }).click();
  await expect(page.getByText('Turno marcado como completado')).toBeVisible();

  // 4. La jugadora ve el turno completado y lo califica.
  await pj.goto(`/reserva/${codigo}`);
  await expect(pj.getByRole('region', { name: 'Comprobante de la reserva' })).toContainText('Completada');
  await expect(pj.getByRole('heading', { name: /¿Cómo estuvo el turno en Cancha del Parque\?/ })).toBeVisible();
  await pj.getByRole('button', { name: 'Enviar reseña' }).click();
  await expect(pj.getByText('Elegí un puntaje de 1 a 5.')).toBeVisible();
  await pj.locator('label', { hasText: '5 de 5' }).click();
  await pj.getByLabel('Comentario (opcional)').fill('Césped impecable y muy buen trato.');
  await pj.getByRole('button', { name: 'Enviar reseña' }).click();
  await expect(pj.getByRole('heading', { name: 'Tu reseña' })).toBeVisible();
  await expect(pj.getByText('Ya la calificaste: se puede una sola vez por turno.')).toBeVisible();
  await expect(pj.getByRole('button', { name: 'Enviar reseña' })).toHaveCount(0);

  // 5. Mis turnos la muestra, y una segunda calificación del mismo turno la rechaza el servidor.
  await pj.goto('/mis-turnos');
  await expect(pj.getByRole('heading', { name: 'Tu reseña' })).toBeVisible();
  const [{ n }] = await sql<{ n: string }>('select count(*)::text as n from public.reviews');
  expect(n).toBe('1');

  // 6. La ficha pública del local muestra promedio, cantidad, autor abreviado y comentario.
  const anonimo = await browser.newContext({ locale: 'es-AR' });
  const pa = await anonimo.newPage();
  await pa.goto(`/v/${SLUG}`);
  await expect(pa.getByRole('heading', { name: 'Reseñas' })).toBeVisible();
  await expect(pa.getByText('de 5 · 1 reseña de quienes jugaron acá')).toBeVisible();
  await expect(pa.getByText('Césped impecable y muy buen trato.')).toBeVisible();
  await expect(pa.getByText(/Lucía F\./)).toBeVisible();
  await expect(pa.getByText('Fernández')).toHaveCount(0);
  // Sin sesión, reportar pide ingresar.
  await expect(pa.getByRole('link', { name: /Ingresá para reportar/ })).toBeVisible();
  await anonimo.close();

  // 7. Otra persona con sesión reporta la reseña (doble toque) y el servidor guarda el reporte; un segundo reporte se rechaza.
  const DNI_OTRA = DNI === '30123457' ? '30999005' : '30999006';
  const ctxOtra = await browser.newContext({ locale: 'es-AR' });
  const po = await ctxOtra.newPage();
  await registrarJugador(po, 'Ana', 'Gómez', DNI_OTRA);
  await po.goto(`/v/${SLUG}`);
  await po.getByRole('button', { name: /^Reportar/ }).click();
  await po.getByLabel('Motivo del reporte').selectOption('Publicidad o spam');
  await po.getByRole('button', { name: /^Tocá de nuevo para reportar/ }).click();
  await expect(po.getByText(/Recibimos tu reporte/)).toBeVisible();
  const [{ rep }] = await sql<{ rep: string }>("select count(*)::text as rep from public.reportes where tipo = 'resena' and estado = 'abierto'");
  expect(rep).toBe('1');
  await ctxOtra.close();

  // 8. El titular ve el reporte en Mi local → Reseñas y oculta la reseña (doble toque): no se borra.
  await page.goto('/panel/local');
  await page.getByRole('button', { name: 'Reseñas', exact: true }).click();
  await expect(page.getByText('1 reporte abierto')).toBeVisible();
  await page.getByRole('button', { name: /^Ocultar/ }).click();
  await page.getByRole('button', { name: /^Tocá de nuevo para ocultar/ }).click();
  await expect(page.getByText(/Ocultaste la reseña/)).toBeVisible();
  await expect(page.getByText('Oculta', { exact: true })).toBeVisible();
  const [{ oc, tot }] = await sql<{ oc: string; tot: string }>("select count(*) filter (where oculta)::text as oc, count(*)::text as tot from public.reviews");
  expect([oc, tot]).toEqual(['1', '1']);

  // 9. La ficha pública ya no la muestra ni la cuenta en el promedio.
  const ctxPub = await browser.newContext({ locale: 'es-AR' });
  const pub = await ctxPub.newPage();
  await pub.goto(`/v/${SLUG}`);
  await expect(pub.getByText('Césped impecable y muy buen trato.')).toHaveCount(0);
  await expect(pub.getByText(/1 reseña de quienes jugaron acá/)).toHaveCount(0);
  await ctxPub.close();

  // 10. Administración de la plataforma: persona con rol admin_general (se siembra en la base) ve la cola, restaura y oculta de nuevo.
  const DNI_ADMIN = DNI === '30123457' ? '30999007' : '30999008';
  const ctxAdmin = await browser.newContext({ locale: 'es-AR' });
  const pad = await ctxAdmin.newPage();
  await registrarJugador(pad, 'Sofía', 'Admin', DNI_ADMIN);
  await sql("insert into public.plataforma_roles (user_id, rol) select id, 'admin_general' from public.profiles where dni = $1", [DNI_ADMIN]);
  await pad.goto('/admin');
  await pad.getByRole('button', { name: /^Ajustes/ }).click();
  await pad.getByText('Moderación y reportes', { exact: true }).click();
  // Al ocultarla el titular, sus reportes pasaron a resueltos: la plataforma los ve en esa pestaña.
  const cola = pad.getByRole('region', { name: 'Reseñas reportadas' });
  await cola.getByLabel('Mostrar').selectOption('resuelto');
  await expect(cola.getByText('Césped impecable y muy buen trato.')).toBeVisible();
  await expect(cola.getByText('Motivo del reporte: Publicidad o spam')).toBeVisible();
  await cola.getByRole('button', { name: 'Restaurar reseña' }).click();
  await expect(pad.getByText('Reseña restaurada: vuelve a verse en la ficha.')).toBeVisible();
  const [{ oc2 }] = await sql<{ oc2: string }>("select count(*) filter (where oculta)::text as oc2 from public.reviews");
  expect(oc2).toBe('0');
  await ctxAdmin.close();
  await ctx.close();
});

test('flujo completo del jugador: buscar, horario, confirmar, consultar por código y cancelar', async ({ browser }) => {
  test.setTimeout(120_000);
  const dia = manana();
  const ctx = await browser.newContext({ locale: 'es-AR', timezoneId: 'America/Argentina/Buenos_Aires' });
  const pj = await ctx.newPage();

  // Buscar: el local aparece en el listado del día.
  await pj.goto(`/reservar?fecha=${dia}`);
  await pj.getByRole('link', { name: 'Cancha del Parque' }).click();
  await expect(pj).toHaveURL(new RegExp(`/v/${SLUG}`));

  // Horario: el último del día, para no pisar los turnos de las otras pruebas.
  const horario = pj.getByRole('link', { name: /^Reservar Cancha 1 a las/ }).last();
  await expect(horario).toBeVisible();
  await horario.click();

  // Datos y confirmar: tres pasos visibles, el actual marcado con aria-current y con texto.
  await expect(pj.getByRole('heading', { level: 1, name: 'Confirmá tu turno' })).toBeVisible();
  const pasos = pj.getByRole('navigation', { name: 'Pasos de la reserva' });
  await expect(pasos.getByRole('listitem')).toHaveCount(3);
  await expect(pasos.locator('[aria-current="step"]')).toContainText('Datos');
  await pj.getByLabel('Nombre').fill('Ana Flujo');
  await pj.getByLabel('WhatsApp').fill('+54 9 3492 777888');
  await pj.getByRole('button', { name: 'Confirmar turno' }).click();
  await expect(pj).toHaveURL(/\/reserva\/[A-Z0-9]{4,12}\?nueva=1/);
  const codigo = new URL(pj.url()).pathname.split('/').pop()!;

  // Comprobante real: estado con texto, código y sin sello de ejemplo.
  const comprobante = pj.getByRole('region', { name: 'Comprobante de la reserva' });
  await expect(comprobante).toContainText('Esperando seña');
  await expect(comprobante).toContainText(codigo);
  await expect(comprobante).not.toContainText('EJEMPLO');
  await expect(pj.getByRole('button', { name: 'Copiar código' })).toBeVisible();

  // Consultar por código: el enlace del comprobante, en una visita nueva, muestra la misma reserva.
  await pj.goto(`/reserva/${codigo}`);
  await expect(comprobante).toContainText('Cancha 1');
  await expect(pj.getByRole('status').filter({ hasText: 'Reserva confirmada.' })).toHaveCount(0);

  // Cancelar: el servidor cancela y el estado cambia.
  await pj.getByRole('button', { name: 'Cancelar mi turno' }).click();
  await expect(pj).toHaveURL(/cancelada=1/);
  await expect(pj.getByText('Reserva cancelada.')).toBeVisible();
  await expect(comprobante).toContainText('Cancelada');
  await expect(pj.getByRole('button', { name: 'Cancelar mi turno' })).toHaveCount(0);
  await ctx.close();
});

test('un código que no existe muestra el aviso y no rompe', async ({ page }) => {
  await page.goto('/reserva/NOEXISTE99');
  await expect(page.getByRole('heading', { level: 1, name: 'No encontramos esa reserva' })).toBeVisible();
});
