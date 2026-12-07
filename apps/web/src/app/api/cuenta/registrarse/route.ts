import { NextResponse } from 'next/server';
import { limitarPorIp } from '@/lib/rate-limit';
import { randomBytes } from 'node:crypto';
import { abrirSesion, claveServicio, clienteServicio, emailDeDni, validarClave, validarDni, validarNombre } from '@/lib/cuenta-dni';

// POST { nombre, apellido, dni, clave } → crea la cuenta y devuelve sesión.
// 409 genérico si el DNI ya tiene cuenta (no se revela cuál).
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const limitada = limitarPorIp(req, 'cuenta', 10, 60_000);
  if (limitada) return limitada;

  const servicio = claveServicio();
  if (!servicio) return NextResponse.json({ estado: 'sin_configurar', faltan: ['SUPABASE_SERVICE_ROLE_KEY'] }, { status: 503 });

  const cuerpo = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const nombre = validarNombre(cuerpo?.nombre);
  const apellido = validarNombre(cuerpo?.apellido);
  const dni = validarDni(cuerpo?.dni);
  const clave = validarClave(cuerpo?.clave);
  if (!nombre || !apellido || !dni || !clave) {
    return NextResponse.json({ error: 'formato', mensaje: 'Revisá nombre, apellido, DNI y la clave de 6 dígitos.' }, { status: 400 });
  }

  const db = clienteServicio(servicio);
  const { data: existente, error: errorBusqueda } = await db.rpc('servidor_buscar_cuenta_dni', { p_dni: dni });
  if (errorBusqueda) return NextResponse.json({ error: 'base', mensaje: 'No pudimos crear la cuenta. Probá de nuevo.' }, { status: 500 });
  if (existente) return NextResponse.json({ error: 'no_disponible', mensaje: 'No pudimos crear la cuenta. Si ya tenés una, ingresá.' }, { status: 409 });

  const { data: creado, error: errorAlta } = await db.auth.admin.createUser({
    email: emailDeDni(dni),
    password: randomBytes(32).toString('base64url'),
    email_confirm: true,
  });
  if (errorAlta || !creado.user) return NextResponse.json({ error: 'no_disponible', mensaje: 'No pudimos crear la cuenta. Si ya tenés una, ingresá.' }, { status: 409 });
  const uid = creado.user.id;

  const deshacer = async () => {
    await db.auth.admin.deleteUser(uid);
  };

  const { error: errorClave } = await db.rpc('servidor_definir_clave', { p_user_id: uid, p_clave: clave });
  if (errorClave) {
    await deshacer();
    return NextResponse.json({ error: 'base', mensaje: 'No pudimos guardar la clave. Probá de nuevo.' }, { status: 500 });
  }

  const { error: errorPerfil } = await db.rpc('servidor_alta_perfil', { p_user_id: uid, p_nombre: nombre, p_apellido: apellido, p_dni: dni });
  if (errorPerfil) {
    await deshacer();
    // DNI duplicado (carrera con otro alta): mismo mensaje genérico.
    if (/duplicate key|profiles_dni_key/.test(errorPerfil.message)) {
      return NextResponse.json({ error: 'no_disponible', mensaje: 'No pudimos crear la cuenta. Si ya tenés una, ingresá.' }, { status: 409 });
    }
    return NextResponse.json({ error: 'base', mensaje: 'No pudimos crear la cuenta. Probá de nuevo.' }, { status: 500 });
  }

  const abierta = await abrirSesion(db, uid);
  if (!abierta.ok) return NextResponse.json({ error: 'sesion', mensaje: 'La cuenta se creó. Ingresá con tu DNI y clave.' }, { status: 201 });
  return NextResponse.json({ sesion: abierta.sesion }, { status: 201 });
}
