// Auditoría visual de las pantallas de torneos, reseñas y moderación, con datos ficticios sembrados en la base de pruebas.
// Mide scroll horizontal, objetivos táctiles < 48 px, recortes y contraste (ver auditoria-medir.mjs) en 5 anchos y 2 temas,
// y guarda una captura por combinación.
// Uso: servidores arriba (shim en :54399 y `next start -p 3100`, ver servers.sh del README) y
//   `node e2e/auditoria-pantallas-nuevas.mjs <carpeta-de-salida>`
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { medir } from './auditoria-medir.mjs';

const BASE = process.env.AUDIT_BASE ?? 'http://127.0.0.1:3100';
const BD = process.env.AUDIT_BD ?? 'http://127.0.0.1:54399';
const SALIDA = process.argv[2] ?? 'auditoria-nuevas';
const ANCHOS = [320, 375, 768, 1280, 2560];
const TEMAS = ['light', 'dark'];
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
      `insert into public.bookings (venue_id, resource_id, customer_id, inicia_en, termina_en, monto_total_centavos, monto_sena_centavos, estado, sena_cobrada_en, metodo_pago ${extra ? ', ' + extra.split('|')[0] : ''}) values ($1, $2, $3, now() - ($4 || ' hours')::interval, now() - ($4 || ' hours')::interval + interval '1 hour', 2000000, 600000, $5, now() - interval '1 day', 'transferencia' ${extra ? ', ' + extra.split('|')[1] : ''}) returning id, codigo`,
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
  const futuro = (dias) => `now() + interval '${dias} days'`;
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

// ------------------------------------------------------------------------------------------------ pantallas
const click = (page, nombre, opts = {}) => page.getByRole('button', { name: nombre, ...opts }).first().click();
const PANTALLAS = [
  { id: 'panel-torneos', rol: 'titular', ir: async (p) => { await p.goto(`${BASE}/panel/torneos`); await p.getByRole('heading', { name: 'Copa Verano' }).waitFor(); } },
  { id: 'formulario-torneo', rol: 'titular', ir: async (p) => { await p.goto(`${BASE}/panel/torneos`); await click(p, /Crear torneo/); await p.getByRole('dialog').waitFor(); } },
  { id: 'inscriptos', rol: 'titular', ir: async (p) => { await p.goto(`${BASE}/panel/torneos`); await click(p, /^Inscriptos/); await p.getByRole('dialog').waitFor(); await p.getByRole('dialog').getByText('Las Pumas').first().waitFor(); } },
  { id: 'panel-resenas', rol: 'titular', ir: async (p) => { await p.goto(`${BASE}/panel/local`); await click(p, 'Reseñas', { exact: true }); await p.getByRole('heading', { name: 'Reseñas' }).waitFor(); } },
  { id: 'ficha-resenas', rol: 'otra', ir: async (p) => { await p.goto(`${BASE}/v/${SLUG}`); await p.getByRole('heading', { name: 'Reseñas' }).waitFor(); } },
  { id: 'ficha-reportar-armado', rol: 'otra', ir: async (p) => { await p.goto(`${BASE}/v/${SLUG}`); await p.getByRole('button', { name: /^Reportar/ }).first().click(); await p.getByLabel('Motivo del reporte').waitFor(); } },
  { id: 'reserva-calificar', rol: 'jugadora', ir: async (p, ctx) => { await p.goto(`${BASE}/reserva/${ctx.codigoSinResena}`); await p.getByRole('heading', { name: /¿Cómo estuvo el turno/ }).waitFor(); } },
  { id: 'admin-moderacion', rol: 'admin', ir: async (p) => { await p.goto(`${BASE}/admin`); await p.getByRole('button', { name: /^Ajustes/ }).click(); await p.getByText('Moderación y reportes', { exact: true }).click(); await p.getByRole('heading', { name: 'Reseñas reportadas' }).waitFor(); await p.getByText('Muy buena atención').waitFor(); } },
  { id: 'torneo-publico', rol: 'jugadora', ir: async (p, ctx) => { await p.goto(`${BASE}/torneos/${ctx.copa}`); await p.getByRole('heading', { name: 'Tus equipos inscriptos' }).waitFor(); } },
];

async function sesion(navegador, persona) {
  const ctx = await navegador.newContext({ locale: 'es-AR', timezoneId: 'America/Argentina/Buenos_Aires' });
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

const datos = await sembrar();
const navegador = await chromium.launch();
const estados = {};
for (const rol of ['titular', 'jugadora', 'otra', 'admin']) {
  estados[rol] = await sesion(navegador, PERSONAS[rol]);
}

const resumen = [];
for (const tema of TEMAS) {
  for (const pantalla of PANTALLAS) {
    const ctx = await navegador.newContext({ colorScheme: tema, locale: 'es-AR', timezoneId: 'America/Argentina/Buenos_Aires', storageState: estados[pantalla.rol], viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    for (const ancho of ANCHOS) {
      await page.setViewportSize({ width: ancho, height: ancho >= 1024 ? 900 : 780 });
      try {
        await pantalla.ir(page, datos);
        await page.waitForTimeout(500);
        const r = await page.evaluate(medir);
        await page.screenshot({ path: `${SALIDA}/${tema}-${ancho}-${pantalla.id}.png`, fullPage: true });
        resumen.push({ tema, ancho, pantalla: pantalla.id, ...r });
      } catch (e) {
        resumen.push({ tema, ancho, pantalla: pantalla.id, error: String(e.message).split('\n')[0] });
      }
    }
    await ctx.close();
  }
}
await navegador.close();
writeFileSync(`${SALIDA}/resumen.json`, JSON.stringify(resumen, null, 2));
const cuenta = (k) => resumen.filter((x) => (Array.isArray(x[k]) ? x[k].length : x[k])).length;
console.log(`combinaciones: ${resumen.length}; con error de navegación: ${cuenta('error')}; scroll horizontal: ${cuenta('scrollX')}; objetivos < 48 px: ${cuenta('tactiles')}; recortes: ${cuenta('recortes')}; contraste bajo: ${cuenta('contraste')}`);
void pausa;
