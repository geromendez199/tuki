// Capturas de la app con un viewport de celular (390x844, escala 3, táctil) para mostrar el funcionamiento.
// Es Chromium con emulación de dispositivo, no un teléfono real ni Safari. Datos ficticios sembrados en la base de pruebas local.
// Uso: servidores arriba (shim en :54399 y `next start -p 3100`) y `node e2e/capturas-celular.mjs <carpeta-de-salida>`
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

const BASE = process.env.AUDIT_BASE ?? 'http://127.0.0.1:3100';
const BD = process.env.AUDIT_BD ?? 'http://127.0.0.1:54399';
const SALIDA = process.argv[2] ?? 'capturas-celular';
const CLAVE = '482915';
const SLUG = 'cancha-del-parque-auditoria';
mkdirSync(SALIDA, { recursive: true });

const sql = async (consulta, params = []) => {
  const r = await fetch(`${BD}/__sql`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sql: consulta, params }) });
  if (!r.ok) throw new Error(`SQL ${r.status}: ${await r.text()}`);
  return (await r.json()).filas;
};
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

// ------------------------------------------------------------------------------------------------ datos ficticios
const PERSONAS = {
  titular: { dni: '30200001', nombre: 'Marcela', apellido: 'Ledesma' },
  jugadora: { dni: '30200002', nombre: 'Lucía', apellido: 'Fernández' },
  otra: { dni: '30200003', nombre: 'Ana', apellido: 'Gómez' },
  admin: { dni: '30200004', nombre: 'Sofía', apellido: 'Admin' },
};

async function sembrar() {
  await fetch(`${BD}/__reset`, { method: 'POST' });
  for (const p of Object.values(PERSONAS)) {
    const r = await fetch(`${BASE}/api/cuenta/registrarse`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...p, clave: CLAVE }) });
    if (!r.ok) throw new Error(`registro ${p.dni}: ${r.status}`);
  }
  const id = async (dni) => (await sql('select id from public.profiles where dni = $1', [dni]))[0].id;
  const T = await id(PERSONAS.titular.dni);
  const J = await id(PERSONAS.jugadora.dni);
  const O = await id(PERSONAS.otra.dni);
  const A = await id(PERSONAS.admin.dni);
  const [{ id: ciudad }] = await sql("select id from public.cities where nombre = 'Rafaela'");
  const [{ id: f5 }] = await sql("select id from public.categories where slug = 'futbol-5'");
  const [{ id: padel }] = await sql("select id from public.categories where slug = 'padel'");
  const [{ id: venue }] = await sql(
    "insert into public.venues (slug, nombre, direccion, ciudad_id, barrio, descripcion, whatsapp, estado, sena_porcentaje) values ($1, 'Cancha del Parque', 'Bv. Lehmann 1200', $2, 'Centro', 'Dos canchas de fútbol 5 con césped sintético.', '+5493492555123', 'activo', 30) returning id",
    [SLUG, ciudad],
  );
  await sql("insert into public.venue_members (venue_id, user_id, rol) values ($1, $2, 'owner')", [venue, T]);
  await sql("update public.profiles set rol = 'merchant_owner' where id = $1", [T]);
  await sql("insert into public.plataforma_roles (user_id, rol) values ($1, 'admin_general')", [A]);
  const [{ id: recurso }] = await sql("insert into public.resources (venue_id, category_id, nombre, precio_base_centavos, duracion_minutos) values ($1, $2, 'Cancha 1', 2000000, 60) returning id", [venue, f5]);
  for (let d = 0; d < 7; d++) await sql('insert into public.operating_hours (venue_id, dia_semana, abre_min, cierra_min) values ($1, $2, 600, 1380)', [venue, d]);

  // Turnos de la jugadora: tres completados con reseña, uno completado sin reseña (para el formulario de calificación).
  const turno = async (haceHoras, estado, extra = '') => {
    const [{ id: b, codigo }] = await sql(
      `insert into public.bookings (venue_id, resource_id, customer_id, inicia_en, termina_en, monto_total_centavos, monto_sena_centavos, estado, sena_cobrada_en, metodo_pago ${extra ? ', ' + extra.split('|')[0] : ''}) values ($1, $2, $3, date_trunc('hour', now()) - ($4 || ' hours')::interval, date_trunc('hour', now()) - ($4 || ' hours')::interval + interval '1 hour', 2000000, 600000, $5, now() - interval '1 day', 'transferencia' ${extra ? ', ' + extra.split('|')[1] : ''}) returning id, codigo`,
      [venue, recurso, J, String(haceHoras), estado],
    );
    return { b, codigo };
  };
  const t1 = await turno(30, 'completed');
  const t2 = await turno(54, 'completed');
  const t3 = await turno(78, 'completed');
  const t4 = await turno(102, 'completed');
  const t5 = await turno(126, 'completed');
  const resena = async (b, puntaje, comentario, oculta = false) =>
    (await sql(
      'insert into public.reviews (booking_id, venue_id, customer_id, puntaje, comentario, oculta, oculta_en, oculta_por) values ($1, $2, $3, $4, $5, $6, case when $6 then now() end, case when $6 then $7::uuid end) returning id',
      [b, venue, J, puntaje, comentario, oculta, T],
    ))[0].id;
  const r1 = await resena(t1.b, 5, 'Césped impecable y muy buen trato. Volvemos cada semana con el grupo de la oficina y siempre está todo en orden, los vestuarios limpios y la cancha pareja de punta a punta.');
  const r2 = await resena(t2.b, 3, null);
  const r3 = await resena(t3.b, 1, 'Comentario de prueba que la plataforma ya ocultó por incumplir las normas de convivencia.', true);
  const r4 = await resena(t4.b, 4, 'Muy buena atención, aunque la iluminación del fondo podría mejorar un poco para los turnos de noche.');
  await sql("insert into public.reportes (tipo, objeto_id, motivo, usuario_id, estado) values ('resena', $1, 'Publicidad o spam', $2, 'abierto')", [r4, O]);
  await sql("insert into public.reportes (tipo, objeto_id, motivo, usuario_id, estado) values ('resena', $1, 'Insultos o contenido ofensivo', $2, 'resuelto')", [r3, O]);
  void r1; void r2;

  // Torneos del local: uno con inscripciones abiertas (inscriptos en tres estados), uno publicado con nombre largo y un borrador.
  const futuro = (dias) => `date_trunc('day', now()) + interval '${dias} days 20 hours'`;
  const torneo = async (nombre, cat, estado, nivel, cupos, precio) =>
    (await sql(
      `insert into public.torneos (venue_id, category_id, nombre, nivel, inicio, fin, cierre_inscripcion, cupos, precio_inscripcion_centavos, bases, estado) values ($1, $2, $3, $4, ${futuro(20)}, ${futuro(21)}, ${futuro(15)}, $5, $6, 'Partidos de 20 minutos. Juego limpio y árbitro del local.', $7) returning id`,
      [venue, cat, nombre, nivel, cupos, precio, estado],
    ))[0].id;
  const copa = await torneo('Copa Verano', f5, 'inscripciones_abiertas', 'intermedio', 8, 1500000);
  await torneo('Torneo Apertura de Pádel Mixto, categoría intermedia alta con ranking provincial', padel, 'publicado', 'avanzado', 16, null);
  await torneo('Liga de Invierno', f5, 'borrador', 'principiante', 6, 800000);
  const insc = async (usuario, equipo, wa, estado) => sql('insert into public.torneo_inscripciones (torneo_id, usuario_id, equipo_nombre, contacto_whatsapp, estado) values ($1, $2, $3, $4, $5)', [copa, usuario, equipo, wa, estado]);
  await insc(O, 'Los Tigres del Parque Sur', '+5493492555123', 'pendiente');
  await insc(J, 'Las Pumas', '+34612345678', 'confirmada');
  await insc(O, 'Deportivo Los Amigos de Rafaela Norte', '+5493492666777', 'cancelada');
  await insc(J, 'Atlético Sunchales', '+5493493444555', 'pendiente');
  return { codigoSinResena: t5.codigo, copa, venue };
}


// ------------------------------------------------------------------------------------------------ turnos de hoy (ficticios)
async function turnosDeHoy(venue) {
  const [{ id: recurso }] = await sql("select id from public.resources where venue_id = $1 limit 1", [venue]);
  const hoy = (h) => `((date_trunc('day', now() at time zone 'America/Argentina/Buenos_Aires') + interval '${h} hours') at time zone 'America/Argentina/Buenos_Aires')`;
  const filas = [
    [17, 'confirmed', 'Julián Gómez', '+5493492444555', 'transferencia', true],
    [18, 'confirmed', 'Equipo Los Pibes', '+5493492111222', 'efectivo', true],
    [19, 'pending_payment', 'Carolina Vera', '+5493492333444', null, false],
    [20, 'confirmed', 'Martín Ríos', '+5493492777888', 'transferencia', true],
    [21, 'confirmed', 'Peña del Sur', '+5493492999000', 'transferencia', true],
  ];
  for (const [h, estado, nombre, tel, medio, sena] of filas) {
    await sql(
      `insert into public.bookings (venue_id, resource_id, inicia_en, termina_en, monto_total_centavos, monto_sena_centavos, estado, contacto_nombre, contacto_telefono, metodo_pago, sena_cobrada_en, expires_at)
       values ($1, $2, ${hoy(h)}, ${hoy(h)} + interval '1 hour', 2000000, 600000, $3, $4, $5, $6, ${sena ? 'now()' : 'null'}, ${estado === 'pending_payment' ? "now() + interval '50 minutes'" : 'null'})`,
      [venue, recurso, estado, nombre, tel, medio].map((v) => v).slice(0, 6),
    ).catch((e) => console.log("turno de hoy:", String(e.message).slice(0, 200)));
  }
}

const datos = await sembrar();
await turnosDeHoy(datos.venue);
const navegador = await chromium.launch();
const estados = {};
for (const rol of ['titular', 'jugadora', 'otra', 'admin']) estados[rol] = await sesion(navegador, PERSONAS[rol]);

async function sesion(nav, persona) {
  const ctx = await nav.newContext({ locale: 'es-AR', timezoneId: 'America/Argentina/Buenos_Aires' });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/ingresar`);
  await page.getByLabel('DNI o NIE').fill(persona.dni);
  await page.getByLabel('Clave de 6 dígitos').fill(CLAVE);
  await page.getByRole('button', { name: /Ingresar/ }).click();
  await page.waitForURL((u) => !u.pathname.startsWith('/ingresar'), { timeout: 15000 });
  const estado = await ctx.storageState();
  await ctx.close();
  return estado;
}

const movil = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'es-AR', timezoneId: 'America/Argentina/Buenos_Aires', colorScheme: 'light' };
const hecho = [];
const foto = async (page, nombre) => { await page.waitForTimeout(600); await page.screenshot({ path: `${SALIDA}/${nombre}.png` }); hecho.push(nombre); };
const arriba = async (loc) => { await loc.first().evaluate((el) => el.scrollIntoView({ block: 'start' })); await loc.first().page().evaluate(() => window.scrollBy(0, -76)); };
const click = (page, nombre, opts = {}) => page.getByRole('button', { name: nombre, ...opts }).first().click();

// Cliente sin cuenta
{
  const ctx = await navegador.newContext(movil);
  const p = await ctx.newPage();
  await p.goto(`${BASE}/explorar`); await foto(p, '01-explorar');
  await p.goto(`${BASE}/v/${SLUG}`); await p.getByRole('heading', { level: 1, name: 'Cancha del Parque' }).waitFor(); await foto(p, '02-ficha-del-local');
  const manana = new Date(Date.now() + 86400000).toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' });
  await p.goto(`${BASE}/v/${SLUG}?fecha=${manana}`);
  const h = p.getByRole('link', { name: /^Reservar Cancha 1 a las/ }).first(); await h.scrollIntoViewIfNeeded(); await foto(p, '03-elegir-horario');
  await h.click(); await p.getByRole('heading', { level: 1, name: 'Confirmá tu turno' }).waitFor();
  await p.getByLabel('Nombre').fill('Julián Gómez'); await p.getByLabel('WhatsApp').fill('+54 9 3492 444555'); await foto(p, '04-confirmar-turno');
  await p.getByRole('button', { name: 'Confirmar turno' }).click(); await p.getByText('Estado:').waitFor(); await p.evaluate(() => window.scrollTo(0, 0)); await foto(p, '05-turno-reservado');
  await ctx.close();
}
// Jugadora con sesión: calificar
{
  const ctx = await navegador.newContext({ ...movil, storageState: estados.jugadora });
  const p = await ctx.newPage();
  await p.goto(`${BASE}/reserva/${datos.codigoSinResena}`); await p.getByRole('heading', { name: /¿Cómo estuvo el turno/ }).waitFor(); await arriba(p.getByRole('heading', { name: /¿Cómo estuvo el turno/ })); await foto(p, '06-calificar-el-turno');
  await p.goto(`${BASE}/torneos/${datos.copa}`); await p.getByRole('heading', { name: 'Tus equipos inscriptos' }).waitFor(); await foto(p, '07-torneo-inscripcion');
  await ctx.close();
}
// Equipo del local
{
  const ctx = await navegador.newContext({ ...movil, storageState: estados.titular });
  const p = await ctx.newPage();
  await p.goto(`${BASE}/panel/turnos`); await p.waitForTimeout(800); await arriba(p.getByText('17:00', { exact: true })); await foto(p, '08-agenda-del-dia');
  await p.getByRole('button', { name: /Julián Gómez|Equipo Los Pibes/ }).first().click().catch((e) => console.log("turno de hoy:", String(e.message).slice(0, 200))); await foto(p, '09-detalle-del-turno');
  await p.goto(`${BASE}/panel/caja`); await p.getByRole('heading', { name: 'Movimientos' }).waitFor(); await arriba(p.getByRole('heading', { name: 'Movimientos' })); await foto(p, '10-caja');
  await p.goto(`${BASE}/panel/torneos`); await p.getByRole('heading', { name: 'Copa Verano' }).waitFor(); await foto(p, '11-torneos-del-local');
  await click(p, /^Inscriptos/); await p.getByRole('dialog').waitFor(); await foto(p, '12-inscriptos');
  await p.goto(`${BASE}/panel/local`); await click(p, 'Reseñas', { exact: true }); await p.getByRole('heading', { name: 'Reseñas' }).waitFor(); await foto(p, '13-resenas-del-local');
  await ctx.close();
}
// Administración
{
  const ctx = await navegador.newContext({ ...movil, storageState: estados.admin });
  const p = await ctx.newPage();
  await p.goto(`${BASE}/admin`); await p.getByRole('button', { name: /^Ajustes/ }).click(); await p.getByText('Moderación y reportes', { exact: true }).click();
  await p.getByText('Muy buena atención').waitFor(); await arriba(p.getByRole('heading', { name: 'Reseñas reportadas' })); await foto(p, '14-moderacion-admin');
  await ctx.close();
}
await navegador.close();
console.log('capturas:', hecho.join(', '));
