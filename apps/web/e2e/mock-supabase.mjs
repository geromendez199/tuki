// Servidor que imita lo mínimo de la API de Supabase (PostgREST + RPC) para las pruebas e2e del flujo de reserva.
// NO es la base real: no ejecuta SQL ni las reglas de las migraciones (eso lo cubren las pruebas de supabase/tests/).
// Sirve para probar que las pantallas, los formularios y las acciones del servidor de Next encadenan bien el flujo.
// Datos 100 % ficticios. Estado en memoria; POST /__reset lo limpia y GET /__estado lo expone a las pruebas.
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';

const PUERTO = Number(process.env.MOCK_SUPABASE_PORT ?? 54399);

const CIUDAD = {
  id: '11111111-1111-4111-8111-111111111111',
  slug: 'rafaela',
  nombre: 'Rafaela',
  provincia: 'Santa Fe',
  pais: 'AR',
  moneda: 'ARS',
  zona_horaria: 'America/Argentina/Buenos_Aires',
  activa: true,
};
const MADRID = {
  id: '22222222-2222-4222-8222-222222222222',
  slug: 'madrid',
  nombre: 'Madrid',
  provincia: 'Comunidad de Madrid',
  pais: 'ES',
  moneda: 'EUR',
  zona_horaria: 'Europe/Madrid',
  activa: true,
};
const CATEGORIA = { id: '33333333-3333-4333-8333-333333333333', slug: 'futbol-5', nombre: 'Fútbol 5', activa: true };
const CANCHA_ID = '44444444-4444-4444-8444-444444444444';
const LOCAL_ID = '55555555-5555-4555-8555-555555555555';

const LOCAL = {
  id: LOCAL_ID,
  slug: 'demo-complejo-sur',
  nombre: 'Complejo Demo Sur',
  descripcion: 'Local de ejemplo para las pruebas automáticas.',
  direccion: 'Calle Ficticia 123',
  barrio: 'Centro',
  referencia_acceso: null,
  latitud: null,
  longitud: null,
  whatsapp: '+5493492000000',
  pausado_whatsapp: false,
  amenities: {},
  medios_cobro: ['transferencia'],
  cancelacion_horas: 2,
  estado: 'activo',
  cities: CIUDAD,
  resources: [
    {
      id: CANCHA_ID,
      nombre: 'Cancha 1',
      techada: false,
      superficie: 'sintetico',
      duracion_minutos: 60,
      duraciones_permitidas: [60],
      precio_base_centavos: 1200000,
      activo: true,
      category_id: CATEGORIA.id,
      categories: { slug: CATEGORIA.slug, nombre: CATEGORIA.nombre },
    },
  ],
};
const PRECIO_CENTAVOS = 1200000;
const SENA_CENTAVOS = 300000;
const ALIAS = 'demo.sur.alias';

/** @type {Map<string, any>} */
let reservas = new Map();
/** @type {string[]} */
let sinManejar = [];

const activa = (r) => r.estado !== 'cancelled';

// Rafaela está en UTC-3 todo el año: 18:00 locales = 21:00Z.
function slotsDelDia(fecha, minutos) {
  const [a, m, d] = fecha.split('-').map(Number);
  const filas = [];
  for (let hora = 18; hora <= 22; hora++) {
    const inicia = new Date(Date.UTC(a, m - 1, d, hora + 3));
    const termina = new Date(inicia.getTime() + minutos * 60_000);
    const ocupado = [...reservas.values()].some((r) => activa(r) && r.inicia < termina && inicia < r.termina);
    filas.push({
      turno_inicia_en: inicia.toISOString(),
      turno_termina_en: termina.toISOString(),
      precio_centavos: Math.round((PRECIO_CENTAVOS * minutos) / 60),
      disponible: !ocupado && inicia.getTime() > Date.now(),
    });
  }
  return filas;
}

const codigo = () => randomUUID().replace(/-/g, '').slice(0, 10).toUpperCase();

function error(res, estado, message, code = 'P0001') {
  res.writeHead(estado, { 'content-type': 'application/json' });
  res.end(JSON.stringify({ code, message, details: null, hint: null }));
}
function json(res, cuerpo, estado = 200) {
  res.writeHead(estado, { 'content-type': 'application/json' });
  res.end(JSON.stringify(cuerpo));
}

function filaConsulta(r) {
  return {
    codigo: r.codigo,
    estado: r.estado,
    inicia_en: r.inicia.toISOString(),
    termina_en: r.termina.toISOString(),
    monto_total_centavos: r.total,
    monto_sena_centavos: SENA_CENTAVOS,
    sena_cobrada: false,
    expires_at: r.expira ? r.expira.toISOString() : null,
    local: LOCAL.nombre,
    direccion: LOCAL.direccion,
    whatsapp: LOCAL.whatsapp,
    recurso: 'Cancha 1',
    recurso_id: CANCHA_ID,
    venue_id: LOCAL_ID,
    categoria_id: CATEGORIA.id,
    zona_horaria: CIUDAD.zona_horaria,
    moneda: CIUDAD.moneda,
    cobro: r.estado === 'pending_payment' ? { proveedor: 'transferencia', referencia: ALIAS } : null,
  };
}

function rpc(nombre, a, res) {
  switch (nombre) {
    case 'disponibilidad':
      return json(res, slotsDelDia(a.p_fecha, a.p_duracion_minutos ?? 60));
    case 'crear_hold': {
      const inicia = new Date(a.p_inicia_en);
      const minutos = a.p_duracion_minutos ?? 60;
      const termina = new Date(inicia.getTime() + minutos * 60_000);
      if (a.p_resource_id !== CANCHA_ID) return error(res, 400, 'recurso_inexistente');
      if ([...reservas.values()].some((r) => activa(r) && r.inicia < termina && inicia < r.termina)) return error(res, 409, 'turno_ocupado');
      const r = {
        id: randomUUID(),
        codigo: codigo(),
        estado: 'hold',
        inicia,
        termina,
        total: Math.round((PRECIO_CENTAVOS * minutos) / 60),
        expira: new Date(Date.now() + 7 * 60_000),
        nombre: a.p_nombre ?? null,
        telefono: a.p_telefono ?? null,
        email: a.p_email ?? null,
        creada: new Date(),
      };
      reservas.set(r.id, r);
      return json(res, { id: r.id, codigo: r.codigo, expires_at: r.expira.toISOString(), monto_sena_centavos: SENA_CENTAVOS });
    }
    case 'confirmar_hold': {
      const r = reservas.get(a.p_booking_id);
      if (!r) return error(res, 404, 'reserva_inexistente');
      if (r.estado !== 'hold' || r.expira < new Date()) return error(res, 409, 'hold_vencido');
      r.estado = 'pending_payment';
      r.expira = new Date(Date.now() + 60 * 60_000);
      return json(res, { estado: r.estado, expires_at: r.expira.toISOString() });
    }
    case 'consultar_reserva': {
      const r = [...reservas.values()].find((x) => x.codigo === a.p_codigo);
      return json(res, r ? filaConsulta(r) : null);
    }
    case 'cancelar_reserva': {
      const r = [...reservas.values()].find((x) => x.codigo === a.p_codigo);
      if (!r) return error(res, 404, 'reserva_inexistente');
      if (!activa(r)) return error(res, 409, 'estado_invalido');
      r.estado = 'cancelled';
      r.expira = null;
      return json(res, null);
    }
    case 'admin_soy_admin_general':
      return json(res, false); // sin sesión: no es admin
    case 'listar_torneos':
    case 'listar_busquedas':
      return json(res, []);
    default:
      sinManejar.push(`rpc/${nombre}`);
      return error(res, 404, `rpc sin manejar en el mock: ${nombre}`, 'PGRST202');
  }
}

function tabla(nombre, url, quiereObjeto, res) {
  const q = url.searchParams;
  let filas;
  switch (nombre) {
    case 'cities':
      filas = [CIUDAD, MADRID];
      break;
    case 'categories':
      filas = [CATEGORIA];
      break;
    case 'venues': {
      const slug = q.get('slug')?.replace(/^eq\./, '');
      const id = q.get('id')?.replace(/^eq\./, '');
      filas = [LOCAL].filter((l) => (!slug || l.slug === slug) && (!id || l.id === id));
      // Filtro por ciudad (cities.slug=eq.x): el mock solo tiene un local, en Rafaela.
      const ciudad = q.get('cities.slug')?.replace(/^eq\./, '');
      if (ciudad && ciudad !== CIUDAD.slug) filas = [];
      break;
    }
    case 'venue_fotos':
    case 'venue_extras':
    case 'torneos':
      filas = [];
      break;
    default:
      sinManejar.push(`rest/${nombre}`);
      return error(res, 404, `tabla sin manejar en el mock: ${nombre}`, 'PGRST205');
  }
  if (quiereObjeto) {
    if (filas.length !== 1) return error(res, 406, 'The result contains 0 rows', 'PGRST116');
    return json(res, filas[0]);
  }
  return json(res, filas);
}

// Como Supabase real: CORS abierto para la clave publicable, con preflight.
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'apikey, authorization, content-type, x-client-info, accept, accept-profile, content-profile, prefer, range',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
};

const servidor = createServer((req, res) => {
  for (const [k, v] of Object.entries(CORS)) res.setHeader(k, v);
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }
  const url = new URL(req.url ?? '/', `http://127.0.0.1:${PUERTO}`);
  let cuerpo = '';
  req.on('data', (c) => (cuerpo += c));
  req.on('end', () => {
    try {
      if (url.pathname === '/__reset' && req.method === 'POST') {
        reservas = new Map();
        sinManejar = [];
        return json(res, { ok: true });
      }
      if (url.pathname === '/__estado') {
        return json(res, {
          reservas: [...reservas.values()].map((r) => ({
            codigo: r.codigo,
            estado: r.estado,
            inicia: r.inicia.toISOString(),
            nombre: r.nombre,
            telefono: r.telefono,
            expira: r.expira ? r.expira.toISOString() : null,
          })),
          sinManejar,
        });
      }
      if (url.pathname === '/__salud') return json(res, { ok: true });
      const rp = url.pathname.match(/^\/rest\/v1\/rpc\/([a-z_0-9]+)$/);
      if (rp && req.method === 'POST') return rpc(rp[1], cuerpo ? JSON.parse(cuerpo) : {}, res);
      const tb = url.pathname.match(/^\/rest\/v1\/([a-z_0-9]+)$/);
      if (tb && req.method === 'GET') return tabla(tb[1], url, String(req.headers.accept ?? '').includes('vnd.pgrst.object'), res);
      sinManejar.push(`${req.method} ${url.pathname}`);
      return error(res, 404, `ruta sin manejar en el mock: ${req.method} ${url.pathname}`, 'PGRST000');
    } catch (e) {
      return error(res, 500, String(e), 'MOCK500');
    }
  });
});

servidor.listen(PUERTO, '127.0.0.1', () => console.log(`mock-supabase escuchando en http://127.0.0.1:${PUERTO}`));
