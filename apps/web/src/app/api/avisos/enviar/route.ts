import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { SUPABASE_URL } from '@tuki/core/src/backend/config';
import { secretosIguales } from '@/lib/secreto';
import { enviarCorreo, correoConfigurado } from '@/lib/correo';

// Worker de avisos. Lo dispara un cron externo con el secreto AVISOS_SECRET.
// Reclama filas de notification_outbox con service_role (solo servidor). Sin claves, no hace nada.
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  // Sin AVISOS_SECRET configurado o con un secreto distinto: 401, sin pistas de cuál de los dos pasó.
  if (!secretosIguales(req.headers.get('x-avisos-secret'), process.env.AVISOS_SECRET)) {
    return NextResponse.json({ error: 'no autorizado' }, { status: 401 });
  }
  const servicio = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!servicio) return NextResponse.json({ estado: 'sin_configurar', faltan: ['SUPABASE_SERVICE_ROLE_KEY'] }, { status: 503 });
  if (!correoConfigurado()) return NextResponse.json({ estado: 'correo_sin_configurar' }, { status: 503 });

  const db = createClient(SUPABASE_URL, servicio, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: lote, error } = await db.rpc('reclamar_notificaciones', { p_lote: 20 });
  if (error) return NextResponse.json({ estado: 'error_base' }, { status: 500 });

  const resultados: Array<{ id: string; estado: string }> = [];
  for (const n of (lote ?? []) as Array<{ id: string; booking_id: string; tipo: string }>) {
    const { data: r } = await db
      .from('bookings')
      .select('codigo, contacto_email, inicia_en, venues(nombre, direccion, cities(zona_horaria, moneda, pais)), resources(nombre)')
      .eq('id', n.booking_id)
      .maybeSingle();
    if (!r?.contacto_email) {
      await db.rpc('marcar_notificacion', { p_id: n.id, p_estado: 'omitida' });
      resultados.push({ id: n.id, estado: 'omitida_sin_email' });
      continue;
    }
    const v = r.venues as unknown as { nombre: string; direccion: string; cities: { zona_horaria: string } | null } | null;
    const zona = v?.cities?.zona_horaria ?? 'America/Argentina/Buenos_Aires';
    const rec = r.resources as unknown as { nombre: string } | null;
    const cuando = new Date(r.inicia_en).toLocaleString('es-AR', { timeZone: zona, dateStyle: 'full', timeStyle: 'short' });
    const texto = [
      `Tu turno está confirmado en ${v?.nombre ?? 'el local'}.`,
      `Cancha: ${rec?.nombre ?? ''}`,
      `Cuándo: ${cuando}`,
      v?.direccion ? `Dirección: ${v.direccion}` : null,
      `Código de reserva: ${r.codigo}`,
      '',
      'La seña no se cobra en línea; el local te confirma el pago.',
    ].filter((l) => l !== null).join('\n');
    const envio = await enviarCorreo({ para: r.contacto_email, asunto: `Turno confirmado · ${r.codigo}`, texto });
    await db.rpc('marcar_notificacion', { p_id: n.id, p_estado: envio.enviado ? 'enviada' : 'error' });
    resultados.push({ id: n.id, estado: envio.enviado ? 'enviada' : envio.motivo });
  }
  return NextResponse.json({ procesadas: resultados.length, resultados });
}
