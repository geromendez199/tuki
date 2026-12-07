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
  // Desde el buscador de la portada llega además el deporte; se valida con un patrón de slug.
  const destino = new URL('/reservar', req.url);
  const categoria = req.nextUrl.searchParams.get('categoria') ?? '';
  if (/^[a-z0-9-]{1,40}$/.test(categoria)) destino.searchParams.set('categoria', categoria);
  return NextResponse.redirect(destino, 303);
}
