import { redirect } from 'next/navigation';

// La búsqueda vive en /reservar. Este enlace viejo se mantiene para no romper marcadores.
export default async function Explorar({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const p = await searchParams;
  const q = new URLSearchParams();
  Object.entries(p).forEach(([k, v]) => {
    (Array.isArray(v) ? v : [v]).forEach((x) => {
      if (typeof x === 'string') q.append(k, x);
    });
  });
  const s = q.toString();
  redirect(s ? `/reservar?${s}` : '/reservar');
}
