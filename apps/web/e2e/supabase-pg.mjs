// Backend de pruebas e2e: la API de Supabase que usa la app (REST, RPC y Auth) servida sobre un PostgreSQL local con las migraciones REALES.
// - RPC y tablas corren contra la base de verdad, con el rol (anon/authenticated/service_role) y los claims del JWT: RLS y funciones
//   security definer se aplican igual que en Supabase. Las reglas de negocio son las de supabase/migrations.
// - Es un traductor mínimo, NO un PostgREST completo: solo los operadores y embebidos que la app usa (ver tabla()). Auth es un GoTrue
//   mínimo con JWT HS256 (contraseña, refresh, admin de usuarios). No hay Storage ni Realtime.
// - Datos 100 % ficticios. Se recrea la base de trabajo desde una plantilla con POST /__reset. POST /__sql ejecuta SQL como superusuario
//   (solo para preparar escenarios en las pruebas).
// Variables: PGHOST, PGPORT, PGUSER, PGPASSWORD (servidor PostgreSQL), SUPABASE_PG_PORT (puerto HTTP, por defecto 54399).
import { createServer } from 'node:http';
import { createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import pg from 'pg';

const PUERTO = Number(process.env.SUPABASE_PG_PORT ?? 54399);
const PG = {
  host: process.env.PGHOST ?? '127.0.0.1',
  port: Number(process.env.PGPORT ?? 54320),
  user: process.env.PGUSER ?? 'postgres',
  password: process.env.PGPASSWORD ?? 'postgres',
};
const BASE = 'tuki_e2e_base';
const TRABAJO = 'tuki_e2e';
export const SECRETO_JWT = 'secreto-solo-para-pruebas-e2e-0123456789abcdef';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

// ---------------------------------------------------------------------------------------------------------------------------------
// JWT HS256
// ---------------------------------------------------------------------------------------------------------------------------------
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
export function firmar(payload) {
  const cuerpo = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(payload)}`;
  return `${cuerpo}.${createHmac('sha256', SECRETO_JWT).update(cuerpo).digest('base64url')}`;
}
function verificar(token) {
  const partes = String(token ?? '').split('.');
  if (partes.length !== 3) return null;
  const esperado = createHmac('sha256', SECRETO_JWT).update(`${partes[0]}.${partes[1]}`).digest();
  const real = Buffer.from(partes[2], 'base64url');
  if (esperado.length !== real.length || !timingSafeEqual(esperado, real)) return null;
  try {
    const claims = JSON.parse(Buffer.from(partes[1], 'base64url').toString());
    if (claims.exp && claims.exp < Date.now() / 1000) return null;
    return claims;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Base de datos: plantilla con stub + migraciones, y base de trabajo clonada de la plantilla
// ---------------------------------------------------------------------------------------------------------------------------------
let pool;
const admin = () => new pg.Client({ ...PG, database: 'postgres' });
const nuevaPool = () => new pg.Pool({ ...PG, database: TRABAJO, max: 8, options: '-c timezone=UTC' });

async function sqlAdmin(sentencias) {
  const c = admin();
  await c.connect();
  try {
    for (const s of sentencias) await c.query(s);
  } finally {
    await c.end();
  }
}

function psql(db, archivo) {
  execFileSync('psql', ['-X', '-q', '-v', 'ON_ERROR_STOP=1', '-h', PG.host, '-p', String(PG.port), '-U', PG.user, '-d', db, '-f', archivo], {
    env: { ...process.env, PGPASSWORD: PG.password },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
}

async function prepararPlantilla() {
  await sqlAdmin([`drop database if exists ${TRABAJO} with (force)`, `drop database if exists ${BASE} with (force)`, `create database ${BASE}`]);
  psql(BASE, path.join(RAIZ, 'supabase/tests/entorno_local.sql'));
  const dir = path.join(RAIZ, 'supabase/migrations');
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) psql(BASE, path.join(dir, f));
}

async function recrearTrabajo() {
  if (pool) await pool.end().catch(() => {});
  await sqlAdmin([`drop database if exists ${TRABAJO} with (force)`, `create database ${TRABAJO} template ${BASE}`]);
  pool = nuevaPool();
  usuarios.clear();
  refrescos.clear();
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Contexto de cada pedido: rol y claims, dentro de una transacción (como PostgREST)
// ---------------------------------------------------------------------------------------------------------------------------------
function contexto(req) {
  const token = String(req.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
  const claims = verificar(token);
  if (claims?.role === 'service_role') return { rol: 'service_role', claims };
  if (claims?.sub && claims.role === 'authenticated') return { rol: 'authenticated', claims };
  return { rol: 'anon', claims: { role: 'anon' } };
}

async function conContexto(ctx, fn) {
  const c = await pool.connect();
  try {
    await c.query('begin');
    await c.query(`set local role ${ctx.rol}`);
    await c.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(ctx.claims)]);
    const r = await fn(c);
    await c.query('commit');
    return r;
  } catch (e) {
    await c.query('rollback').catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

// ---------------------------------------------------------------------------------------------------------------------------------
// RPC
// ---------------------------------------------------------------------------------------------------------------------------------
const q = (id) => `"${String(id).replace(/"/g, '""')}"`;

function aLiteralArreglo(v) {
  const el = (x) => (x === null ? 'NULL' : Array.isArray(x) ? aLiteralArreglo(x) : `"${String(typeof x === 'object' ? JSON.stringify(x) : x).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`);
  return `{${v.map(el).join(',')}}`;
}
function aParametro(valor, tipo) {
  if (valor === null || valor === undefined) return null;
  if (tipo.endsWith('[]')) return Array.isArray(valor) ? aLiteralArreglo(valor) : String(valor);
  if (tipo === 'jsonb' || tipo === 'json') return JSON.stringify(valor);
  if (typeof valor === 'object') return JSON.stringify(valor);
  return String(valor);
}

async function rpc(c, nombre, args) {
  const r = await c.query(
    `select p.proargnames as nombres, p.pronargs, p.pronargdefaults, p.proretset, t.typtype, p.prorettype::regtype::text as ret,
            (select array_agg(format_type(x, null) order by o) from unnest(p.proargtypes::oid[]) with ordinality u(x, o)) as tipos
       from pg_proc p join pg_type t on t.oid = p.prorettype
      where p.pronamespace = 'public'::regnamespace and p.proname = $1`,
    [nombre],
  );
  const dadas = Object.keys(args);
  const candidatas = r.rows.filter((f) => {
    const nombres = f.nombres ?? [];
    const obligatorias = nombres.slice(0, f.pronargs - f.pronargdefaults);
    return dadas.every((k) => nombres.includes(k)) && obligatorias.every((k) => dadas.includes(k));
  });
  if (candidatas.length === 0) {
    const e = new Error(`Could not find the function public.${nombre}(${dadas.join(', ')}) in the schema cache`);
    e.code = 'PGRST202';
    throw e;
  }
  candidatas.sort((a, b) => a.pronargs - b.pronargs);
  const f = candidatas[0];
  const params = [];
  const llamada = dadas.map((k) => {
    const tipo = f.tipos[f.nombres.indexOf(k)];
    params.push(aParametro(args[k], tipo));
    return `${q(k)} => $${params.length}::${tipo}`;
  });
  const call = `public.${q(nombre)}(${llamada.join(', ')})`;
  let sql;
  if (f.ret === 'void') sql = `select ${call}, null::jsonb as r`;
  else if (f.proretset) sql = `select coalesce(jsonb_agg(to_jsonb(f)), '[]'::jsonb) as r from ${call} f`;
  else if (f.typtype === 'c' || f.ret === 'record') sql = `select to_jsonb(f) as r from ${call} f`;
  else sql = `select to_jsonb(${call}) as r`;
  const res = await c.query(sql, params);
  return res.rows.length ? (res.rows[0].r ?? null) : null;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Tablas (solo GET): select con embebidos, filtros, order, limit
// ---------------------------------------------------------------------------------------------------------------------------------
let fks;
async function cargarFks(c) {
  if (fks) return fks;
  const r = await c.query(`
    select c.conrelid::regclass::text as t, c.confrelid::regclass::text as r,
      (select array_agg(a.attname::text order by k.ord) from unnest(c.conkey) with ordinality k(n, ord) join pg_attribute a on a.attrelid = c.conrelid and a.attnum = k.n) as cols,
      (select array_agg(a.attname::text order by k.ord) from unnest(c.confkey) with ordinality k(n, ord) join pg_attribute a on a.attrelid = c.confrelid and a.attnum = k.n) as refcols
      from pg_constraint c where c.contype = 'f' and c.connamespace = 'public'::regnamespace`);
  const limpio = (s) => s.replace(/^public\./, '').replace(/"/g, '');
  fks = r.rows.map((x) => ({ ...x, t: limpio(x.t), r: limpio(x.r) }));
  return fks;
}

function partirNivel0(texto, sep = ',') {
  const out = [];
  let prof = 0, actual = '', comillas = false;
  for (const ch of texto) {
    if (ch === '"') comillas = !comillas;
    if (!comillas) {
      if (ch === '(') prof++;
      if (ch === ')') prof--;
      if (ch === sep && prof === 0) {
        out.push(actual);
        actual = '';
        continue;
      }
    }
    actual += ch;
  }
  if (actual !== '') out.push(actual);
  return out;
}

function parsearSelect(texto) {
  return partirNivel0(texto).map((raw) => {
    const item = raw.trim();
    const m = item.match(/^(?:([A-Za-z0-9_]+):)?([A-Za-z0-9_]+)(?:!([A-Za-z0-9_]+))?\((.*)\)$/s);
    if (m) return { embed: true, alias: m[1] ?? m[2], rel: m[2], pista: m[3], hijos: parsearSelect(m[4]) };
    const a = item.match(/^(?:([A-Za-z0-9_]+):)?([A-Za-z0-9_*]+)$/);
    if (!a) throw Object.assign(new Error(`select no soportado por el shim: ${item}`), { code: 'PGRST100' });
    return { embed: false, alias: a[1] ?? a[2], col: a[2] };
  });
}

const OPS = { eq: '=', neq: '<>', gt: '>', gte: '>=', lt: '<', lte: '<=', like: 'like', ilike: 'ilike' };
function condicion(expr, valorCrudo, params) {
  let negar = false;
  let v = valorCrudo;
  if (v.startsWith('not.')) {
    negar = true;
    v = v.slice(4);
  }
  const punto = v.indexOf('.');
  const op = v.slice(0, punto);
  const val = v.slice(punto + 1);
  let sql;
  if (op in OPS) {
    params.push(val.replace(/\*/g, op.endsWith('like') ? '%' : '*'));
    sql = `${expr} ${OPS[op]} $${params.length}`;
  } else if (op === 'is') {
    sql = val === 'null' ? `${expr} is null` : val === 'true' ? `${expr} is true` : `${expr} is false`;
  } else if (op === 'in') {
    const lista = partirNivel0(val.replace(/^\(|\)$/g, '')).map((x) => x.replace(/^"|"$/g, ''));
    sql = `${expr} in (${lista.map((x) => (params.push(x), `$${params.length}`)).join(', ')})`;
  } else if (op === 'cs') {
    params.push(val);
    sql = `${expr} @> $${params.length}`;
  } else {
    throw Object.assign(new Error(`operador no soportado por el shim: ${op}`), { code: 'PGRST100' });
  }
  return negar ? `not (${sql})` : sql;
}

const RESERVADOS = new Set(['select', 'order', 'limit', 'offset', 'on_conflict', 'columns']);
let contadorAlias = 0;

async function construirSelect(c, tabla, items, alias, filtros, params) {
  const relaciones = await cargarFks(c);
  const exprs = [];
  const exigidos = [];
  for (const it of items) {
    if (!it.embed) {
      exprs.push(it.col === '*' ? `${alias}.*` : `${alias}.${q(it.col)}${it.alias !== it.col ? ` as ${q(it.alias)}` : ''}`);
      continue;
    }
    const aMuchos = relaciones.find((f) => f.t === tabla && f.r === it.rel);
    const aUno = relaciones.find((f) => f.t === it.rel && f.r === tabla);
    if (!aMuchos && !aUno) throw Object.assign(new Error(`no hay relación entre ${tabla} y ${it.rel}`), { code: 'PGRST200' });
    const hijoAlias = `e${++contadorAlias}`;
    const sub = await construirSelect(c, it.rel, it.hijos, hijoAlias, filtros, params);
    const filtrosEmbed = (filtros.embebidos[it.alias] ?? []).map((cnd) => condicion(`${hijoAlias}.${q(cnd.col)}`, cnd.valor, params));
    const union = aMuchos
      ? aMuchos.cols.map((col, i) => `${hijoAlias}.${q(aMuchos.refcols[i])} = ${alias}.${q(col)}`)
      : aUno.cols.map((col, i) => `${hijoAlias}.${q(col)} = ${alias}.${q(aUno.refcols[i])}`);
    const donde = [...union, ...filtrosEmbed].join(' and ');
    const desde = `select ${sub.exprs.join(', ')} from ${q(it.rel)} ${hijoAlias} where ${donde}`;
    if (aMuchos) exprs.push(`(select to_jsonb(s) from (${desde}) s) as ${q(it.alias)}`);
    else exprs.push(`coalesce((select jsonb_agg(to_jsonb(s)) from (${desde}) s), '[]'::jsonb) as ${q(it.alias)}`);
    if (it.pista === 'inner') exigidos.push(`exists (select 1 from ${q(it.rel)} ${hijoAlias}x where ${donde.replaceAll(hijoAlias + '.', hijoAlias + 'x.')})`);
  }
  return { exprs, exigidos };
}

async function tabla(c, nombre, url, accept) {
  const sp = url.searchParams;
  const items = parsearSelect(sp.get('select') ?? '*');
  const params = [];
  const filtros = { propios: [], embebidos: {} };
  const where = [];
  for (const [clave, valor] of sp.entries()) {
    if (RESERVADOS.has(clave)) continue;
    if (clave === 'or' || clave === 'and') {
      const partes = partirNivel0(valor.replace(/^\(|\)$/g, '')).map((p) => {
        const [col, ...resto] = p.split('.');
        return condicion(`t0.${q(col)}`, resto.join('.'), params);
      });
      where.push(`(${partes.join(clave === 'or' ? ' or ' : ' and ')})`);
      continue;
    }
    if (clave.includes('.')) {
      const [rel, col] = clave.split('.');
      (filtros.embebidos[rel] ??= []).push({ col, valor });
      continue;
    }
    where.push(condicion(`t0.${q(clave)}`, valor, params));
  }
  const { exprs, exigidos } = await construirSelect(c, nombre, items, 't0', filtros, params);
  let sql = `select ${exprs.join(', ')} from ${q(nombre)} t0`;
  const todos = [...where, ...exigidos];
  if (todos.length) sql += ` where ${todos.join(' and ')}`;
  const orden = sp.get('order');
  if (orden) {
    sql += ' order by ' + orden.split(',').map((o) => {
      const [col, dir, nulls] = o.split('.');
      return `t0.${q(col)} ${dir === 'desc' ? 'desc' : 'asc'}${nulls === 'nullsfirst' ? ' nulls first' : nulls === 'nullslast' ? ' nulls last' : ''}`;
    }).join(', ');
  }
  if (sp.get('limit')) sql += ` limit ${Number(sp.get('limit'))}`;
  if (sp.get('offset')) sql += ` offset ${Number(sp.get('offset'))}`;
  const r = await c.query(`select coalesce(jsonb_agg(to_jsonb(q0)), '[]'::jsonb) as r from (${sql}) q0`, params);
  const filas = r.rows[0].r;
  if (accept.includes('vnd.pgrst.object')) {
    if (filas.length !== 1) throw Object.assign(new Error('JSON object requested, multiple (or no) rows returned'), { code: 'PGRST116', estado: 406 });
    return filas[0];
  }
  return filas;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Auth (GoTrue mínimo)
// ---------------------------------------------------------------------------------------------------------------------------------
const usuarios = new Map(); // id -> { id, email, password, meta }
const refrescos = new Map(); // refresh_token -> id
const aUsuarioJson = (u) => ({
  id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email, email_confirmed_at: new Date().toISOString(),
  app_metadata: { provider: 'email', providers: ['email'] }, user_metadata: u.meta ?? {}, identities: [], created_at: u.creado, updated_at: u.creado,
});
function sesion(u) {
  const ahora = Math.floor(Date.now() / 1000);
  const exp = ahora + 3600;
  const refresh = randomBytes(12).toString('base64url');
  refrescos.set(refresh, u.id);
  return {
    access_token: firmar({ aud: 'authenticated', sub: u.id, role: 'authenticated', email: u.email, iat: ahora, exp, session_id: randomUUID() }),
    token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: refresh, user: aUsuarioJson(u),
  };
}
const errAuth = (res, estado, code, msg) => json(res, { code: estado, error_code: code, msg, message: msg }, estado);

async function auth(req, res, url, cuerpo) {
  const ruta = url.pathname.replace('/auth/v1', '');
  const ctx = contexto(req);
  const esServicio = ctx.rol === 'service_role';
  let m;
  if (ruta === '/admin/users' && req.method === 'POST') {
    if (!esServicio) return errAuth(res, 403, 'not_admin', 'User not allowed');
    if ([...usuarios.values()].some((u) => u.email === cuerpo.email)) return errAuth(res, 422, 'email_exists', 'A user with this email address has already been registered');
    const u = { id: randomUUID(), email: cuerpo.email, password: cuerpo.password, meta: cuerpo.user_metadata ?? {}, creado: new Date().toISOString() };
    await pool.query('insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3::jsonb)', [u.id, u.email, JSON.stringify(u.meta)]);
    usuarios.set(u.id, u);
    return json(res, aUsuarioJson(u));
  }
  if ((m = ruta.match(/^\/admin\/users\/([0-9a-f-]{36})$/))) {
    if (!esServicio) return errAuth(res, 403, 'not_admin', 'User not allowed');
    const u = usuarios.get(m[1]);
    if (!u) return errAuth(res, 404, 'user_not_found', 'User not found');
    if (req.method === 'GET') return json(res, aUsuarioJson(u));
    if (req.method === 'PUT') {
      if (cuerpo.password) u.password = cuerpo.password;
      return json(res, aUsuarioJson(u));
    }
    if (req.method === 'DELETE') {
      usuarios.delete(u.id);
      await pool.query('delete from auth.users where id = $1', [u.id]);
      return json(res, aUsuarioJson(u));
    }
  }
  if (ruta === '/token' && req.method === 'POST') {
    const tipo = url.searchParams.get('grant_type');
    if (tipo === 'password') {
      const u = [...usuarios.values()].find((x) => x.email === cuerpo.email);
      if (!u || u.password !== cuerpo.password) return errAuth(res, 400, 'invalid_credentials', 'Invalid login credentials');
      return json(res, sesion(u));
    }
    if (tipo === 'refresh_token') {
      const u = usuarios.get(refrescos.get(cuerpo.refresh_token));
      if (!u) return errAuth(res, 400, 'refresh_token_not_found', 'Invalid Refresh Token: Refresh Token Not Found');
      return json(res, sesion(u));
    }
  }
  if (ruta === '/user' && req.method === 'GET') {
    const u = ctx.claims.sub ? usuarios.get(ctx.claims.sub) : null;
    if (!u) return errAuth(res, 401, 'bad_jwt', 'invalid JWT');
    return json(res, aUsuarioJson(u));
  }
  if (ruta === '/logout') {
    res.writeHead(204);
    return res.end();
  }
  if (ruta === '/health') return json(res, { name: 'GoTrue-e2e' });
  return errAuth(res, 404, 'not_found', `ruta de auth sin manejar en el shim: ${req.method} ${ruta}`);
}

// ---------------------------------------------------------------------------------------------------------------------------------
// HTTP
// ---------------------------------------------------------------------------------------------------------------------------------
function json(res, cuerpo, estado = 200) {
  res.writeHead(estado, { 'content-type': 'application/json' });
  res.end(cuerpo === undefined ? 'null' : JSON.stringify(cuerpo));
}

function errorPostgrest(res, e, ctx) {
  const codigo = e.code ?? 'XX000';
  let estado = e.estado;
  if (!estado) {
    if (codigo === '42501') estado = ctx?.rol === 'anon' ? 401 : 403;
    else if (codigo === '23505' || codigo === '23503') estado = 409;
    else if (codigo === 'PGRST202' || codigo === 'PGRST200' || codigo === '42P01') estado = 404;
    else if (codigo.startsWith('XX')) estado = 500;
    else estado = 400;
  }
  json(res, { code: codigo, message: e.message, details: e.detail ?? null, hint: e.hint ?? null }, estado);
}

const servidor = createServer((req, res) => {
  res.setHeader('access-control-allow-origin', '*');
  res.setHeader('access-control-allow-headers', req.headers['access-control-request-headers'] ?? '*');
  res.setHeader('access-control-allow-methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }
  let texto = '';
  req.on('data', (d) => (texto += d));
  req.on('end', async () => {
    const url = new URL(req.url ?? '/', `http://127.0.0.1:${PUERTO}`);
    let ctx;
    try {
      if (url.pathname === '/__salud') return json(res, { ok: true });
      // Imita Photon (autocompletado de direcciones, OpenStreetMap) con datos ficticios: la app lo usa vía PHOTON_URL.
      if (url.pathname === '/__photon') {
        const q = (url.searchParams.get('q') ?? '').toLowerCase();
        const f = (id, props, coords) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: coords }, properties: { osm_type: 'N', osm_id: id, countrycode: 'AR', ...props } });
        const todas = [
          f(9001, { street: 'Bulevar Lehmann', housenumber: '1200', city: 'Rafaela', state: 'Santa Fe', postcode: 'S2300', district: 'Centro' }, [-61.4867, -31.2503]),
          f(9002, { street: 'Bulevar Lehmann', housenumber: '1200', city: 'Rafaela', state: 'Santa Fe', postcode: 'S2300' }, [-61.4867, -31.2503]),
          f(9003, { street: 'Calle Mayor', housenumber: '1', city: 'Madrid', state: 'Comunidad de Madrid', countrycode: 'ES' }, [-3.7038, 40.4168]),
          f(9004, { street: 'Avenida San Martín', housenumber: '300', city: 'Sunchales', state: 'Santa Fe' }, [-61.5605, -30.9439]),
          f(9005, { type: 'city', name: 'Rafaela', state: 'Santa Fe' }, [-61.4867, -31.2503]),
          // Como en OpenStreetMap real: la calle existe pero el número 141 no está mapeado.
          f(9006, { type: 'street', name: 'Las Violetas', city: 'Rafaela', state: 'Santa Fe', postcode: 'S2300', district: 'López' }, [-61.5105, -31.2734]),
          f(9007, { type: 'house', street: 'Las Heras', housenumber: '141', city: 'Rafaela', state: 'Santa Fe' }, [-61.48, -31.25]),
        ];
        const clave = q.includes('lehmann') ? ['lehmann'] : q.includes('mayor') ? ['mayor'] : q.includes('san mart') ? ['san martín'] : q.includes('violetas') ? ['violetas', 'las heras'] : [];
        const features = clave.length ? todas.filter((x) => clave.some((k) => JSON.stringify(x.properties).toLowerCase().includes(k))) : [];
        return json(res, { type: 'FeatureCollection', features });
      }
      if (url.pathname === '/__reset' && req.method === 'POST') {
        await recrearTrabajo();
        return json(res, { ok: true });
      }
      if (url.pathname === '/__sql' && req.method === 'POST') {
        const { sql, params } = JSON.parse(texto);
        const r = await pool.query(sql, params ?? []);
        return json(res, { filas: r.rows ?? [] });
      }
      const cuerpo = texto ? JSON.parse(texto) : {};
      if (process.env.SHIM_LOG) console.log('[shim]', req.method, req.url.slice(0, 160), texto.slice(0, 200));
      if (url.pathname.startsWith('/auth/v1/')) return await auth(req, res, url, cuerpo);
      ctx = contexto(req);
      const rp = url.pathname.match(/^\/rest\/v1\/rpc\/([A-Za-z0-9_]+)$/);
      if (rp && req.method === 'POST') {
        const r = await conContexto(ctx, (c) => rpc(c, rp[1], cuerpo));
        return json(res, r);
      }
      const tb = url.pathname.match(/^\/rest\/v1\/([A-Za-z0-9_]+)$/);
      if (tb && req.method === 'GET') {
        const r = await conContexto(ctx, (c) => tabla(c, tb[1], url, String(req.headers.accept ?? '')));
        return json(res, r);
      }
      return json(res, { code: 'PGRST000', message: `ruta sin manejar en el shim: ${req.method} ${url.pathname}` }, 404);
    } catch (e) {
      return errorPostgrest(res, e, ctx);
    }
  });
});

await prepararPlantilla();
await recrearTrabajo();
servidor.listen(PUERTO, '127.0.0.1', () => console.log(`supabase-pg escuchando en http://127.0.0.1:${PUERTO} (PostgreSQL ${PG.host}:${PG.port})`));
