import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { listarCiudadesActivas } from '@/lib/ciudad-servidor';
import { COOKIE_CIUDAD } from '@/lib/ciudad';

// Valida el slug contra las ciudades activas de la base y guarda la elección en una cookie.
export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get('slug') ?? '';
  const ciudades = await listarCiudadesActivas();
  const elegida = ciudades.find((c) => c.slug === slug);
  if (!elegida) {
    return NextResponse.redirect(new URL('/ciudad?error=1', req.url), 303);
  }
  const almacen = await cookies();
  almacen.set(COOKIE_CIUDAD, elegida.slug, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
    secure: true,
    httpOnly: false,
  });
  return NextResponse.redirect(new URL('/reservar', req.url), 303);
}
