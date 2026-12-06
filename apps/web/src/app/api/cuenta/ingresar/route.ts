import { NextResponse } from 'next/server';
import { abrirSesion, claveServicio, clienteServicio, validarClave, validarDni } from '@/lib/cuenta-dni';

// POST { dni, clave } → { sesion } si la clave es correcta.
// Errores: 400 formato · 401 incorrecta (con intentos restantes) · 423 bloqueada (con minutos) · 503 sin configurar.
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const servicio = claveServicio();
  if (!servicio) return NextResponse.json({ estado: 'sin_configurar', faltan: ['SUPABASE_SERVICE_ROLE_KEY'] }, { status: 503 });

  const cuerpo = (await req.json().catch(() => null)) as { dni?: unknown; clave?: unknown } | null;
  const dni = validarDni(cuerpo?.dni);
  const clave = validarClave(cuerpo?.clave);
  if (!dni || !clave) return NextResponse.json({ error: 'formato', mensaje: 'Revisá el DNI y la clave de 6 dígitos.' }, { status: 400 });

  const db = clienteServicio(servicio);
  const { data: perfil } = await db.from('profiles').select('id').eq('dni', dni).maybeSingle();
  // Mismo mensaje si el DNI no existe: no se revela si tiene cuenta.
  if (!perfil) return NextResponse.json({ error: 'incorrecta', mensaje: 'DNI o clave incorrectos.' }, { status: 401 });

  const { data: veredicto, error } = await db.rpc('servidor_verificar_clave', { p_user_id: perfil.id, p_clave: clave });
  if (error) return NextResponse.json({ error: 'base', mensaje: 'No pudimos verificar la clave. Probá de nuevo.' }, { status: 500 });

  const estado = (veredicto as { estado: string; intentos_restantes?: number; minutos_restantes?: number }).estado;
  if (estado === 'bloqueada') {
    const minutos = (veredicto as { minutos_restantes?: number }).minutos_restantes ?? 20;
    return NextResponse.json({ error: 'bloqueada', minutos, mensaje: `Demasiados intentos. Esperá ${minutos} minutos.` }, { status: 423 });
  }
  if (estado !== 'ok') {
    const restantes = (veredicto as { intentos_restantes?: number }).intentos_restantes ?? 0;
    return NextResponse.json({ error: 'incorrecta', intentos_restantes: restantes, mensaje: 'DNI o clave incorrectos.' }, { status: 401 });
  }

  const abierta = await abrirSesion(db, perfil.id);
  if (!abierta.ok) return NextResponse.json({ error: 'sesion', mensaje: 'No pudimos abrir tu sesión. Probá de nuevo.' }, { status: 500 });
  return NextResponse.json({ sesion: abierta.sesion });
}
