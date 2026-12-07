import { NextResponse } from 'next/server';
import { limitarPorIp } from '@/lib/rate-limit';
import { claveServicio, clienteServicio, validarClave } from '@/lib/cuenta-dni';

// POST con `Authorization: Bearer <access_token>` y { actual, nueva } → { ok: true }.
// La clave actual se verifica con el mismo conteo de fallos y bloqueo que el ingreso (servidor_verificar_clave);
// sólo después se guarda la nueva (servidor_definir_clave). Ambas RPC son service_role: el cliente nunca las llama.
// Errores: 400 formato/igual · 401 sesion | incorrecta (con intentos) · 423 bloqueada (con minutos) · 500 base · 503 sin configurar.
export const dynamic = 'force-dynamic';

type Veredicto = { estado: string; intentos_restantes?: number; minutos_restantes?: number };

export async function POST(req: Request) {
  const limitada = limitarPorIp(req, 'cuenta', 10, 60_000);
  if (limitada) return limitada;

  const servicio = claveServicio();
  if (!servicio) return NextResponse.json({ estado: 'sin_configurar', mensaje: 'El cambio de clave todavía no está disponible.' }, { status: 503 });

  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
  if (!/^[A-Za-z0-9._-]{20,}$/.test(token)) {
    return NextResponse.json({ error: 'sesion', mensaje: 'Tu sesión venció. Ingresá de nuevo.' }, { status: 401 });
  }

  const cuerpo = (await req.json().catch(() => null)) as { actual?: unknown; nueva?: unknown } | null;
  const actual = validarClave(cuerpo?.actual);
  const nueva = validarClave(cuerpo?.nueva);
  if (!actual || !nueva) {
    return NextResponse.json({ error: 'formato', mensaje: 'Las claves tienen que tener 6 dígitos.' }, { status: 400 });
  }
  if (actual === nueva) {
    return NextResponse.json({ error: 'igual', mensaje: 'La clave nueva tiene que ser distinta de la actual.' }, { status: 400 });
  }

  const db = clienteServicio(servicio);
  const { data: usuario, error: errorUsuario } = await db.auth.getUser(token);
  if (errorUsuario || !usuario.user) {
    return NextResponse.json({ error: 'sesion', mensaje: 'Tu sesión venció. Ingresá de nuevo.' }, { status: 401 });
  }
  const uid = usuario.user.id;

  const { data: dato, error } = await db.rpc('servidor_verificar_clave', { p_user_id: uid, p_clave: actual });
  if (error) return NextResponse.json({ error: 'base', mensaje: 'No pudimos verificar la clave. Probá de nuevo.' }, { status: 500 });

  const v = dato as Veredicto;
  if (v.estado === 'bloqueada') {
    const minutos = v.minutos_restantes ?? 20;
    return NextResponse.json(
      { error: 'bloqueada', minutos, mensaje: `Demasiados intentos. Esperá ${minutos} minutos.` },
      { status: 423 },
    );
  }
  if (v.estado !== 'ok') {
    const restantes = v.intentos_restantes ?? 0;
    return NextResponse.json(
      { error: 'incorrecta', intentos_restantes: restantes, mensaje: 'La clave actual no es correcta.' },
      { status: 401 },
    );
  }

  const { error: errorDefinir } = await db.rpc('servidor_definir_clave', { p_user_id: uid, p_clave: nueva });
  if (errorDefinir) return NextResponse.json({ error: 'base', mensaje: 'No pudimos guardar la clave nueva. Probá de nuevo.' }, { status: 500 });

  return NextResponse.json({ ok: true });
}
