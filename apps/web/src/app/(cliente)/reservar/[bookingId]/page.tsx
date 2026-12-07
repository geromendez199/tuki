import { redirect } from 'next/navigation';

// El flujo ya no tiene una pantalla intermedia con el hold: el turno se confirma en el paso de datos.
// Este enlace viejo manda al comprobante si se conoce el código, o a la búsqueda.
export default async function EnlaceAntiguo({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const p = await searchParams;
  const codigo = Array.isArray(p.codigo) ? p.codigo[0] : p.codigo;
  if (codigo && /^[A-Za-z0-9]{4,12}$/.test(codigo)) redirect(`/reserva/${codigo.toUpperCase()}`);
  redirect('/reservar');
}
