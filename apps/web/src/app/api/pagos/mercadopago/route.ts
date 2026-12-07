import { createHmac } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { SUPABASE_URL } from '@tuki/core/src/backend/config';
import { centavosDesdeMonto, estadoPagoDesdeMercadoPago } from '@tuki/core/src/domain/pagos';
import { mercadoPagoConfigurado } from '@/lib/pagos';
import { secretosIguales } from '@/lib/secreto';

// Webhook de Mercado Pago.
//  1. Verifica la firma HMAC (x-signature) con MERCADOPAGO_WEBHOOK_SECRET.
//  2. Ignora todo lo que no sea un evento `payment` (merchant_order y otros se reconocen con 200 y no se procesan).
//  3. Consulta el pago real a la API de Mercado Pago: el cuerpo del webhook no se toma como verdad.
//  4. Registra el resultado con registrar_pago_mercadopago (service_role), idempotente por evento.
// La reserva se identifica con `external_reference` = id de la reserva, que debe fijar la preferencia de cobro al crearla.
// Todavía no hay cobro en línea activo: sin credenciales responde 503 y no procesa nada.
export const dynamic = 'force-dynamic';

const API_PAGOS = 'https://api.mercadopago.com/v1/payments/';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function firmaValida(req: Request, dataId: string, secreto: string): boolean {
  const cabecera = req.headers.get('x-signature') ?? '';
  const requestId = req.headers.get('x-request-id') ?? '';
  const partes = Object.fromEntries(
    cabecera.split(',').map((p) => {
      const i = p.indexOf('=');
      return i < 0 ? [p.trim(), ''] : [p.slice(0, i).trim(), p.slice(i + 1).trim()];
    }),
  ) as Record<string, string>;
  if (!partes.ts || !partes.v1) return false;
  const manifiesto = `id:${dataId.toLowerCase()};request-id:${requestId};ts:${partes.ts};`;
  const esperada = createHmac('sha256', secreto).update(manifiesto).digest('hex');
  return secretosIguales(partes.v1, esperada);
}

type PagoMP = { id?: number | string; status?: string; transaction_amount?: number; external_reference?: string | null };

export async function POST(req: Request) {
  const servicio = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!mercadoPagoConfigurado() || !servicio) {
    return NextResponse.json({ estado: 'pendiente_de_credenciales' }, { status: 503 });
  }

  const url = new URL(req.url);
  const cuerpo = (await req.json().catch(() => null)) as { type?: string; data?: { id?: string | number } } | null;
  const dataId = String(url.searchParams.get('data.id') ?? cuerpo?.data?.id ?? '');
  if (!dataId || !firmaValida(req, dataId, process.env.MERCADOPAGO_WEBHOOK_SECRET!)) {
    return NextResponse.json({ error: 'firma inválida' }, { status: 401 });
  }

  const tipo = url.searchParams.get('type') ?? url.searchParams.get('topic') ?? cuerpo?.type ?? '';
  if (tipo !== 'payment') return NextResponse.json({ estado: 'ignorado', tipo }, { status: 200 });
  if (!/^\d{1,20}$/.test(dataId)) return NextResponse.json({ estado: 'ignorado', motivo: 'id_invalido' }, { status: 200 });

  // Estado real del pago. Si la consulta falla, 502: Mercado Pago reintenta el aviso más tarde.
  let pago: PagoMP;
  try {
    const r = await fetch(API_PAGOS + dataId, {
      headers: { Authorization: `Bearer ${process.env.MERCADOPAGO_ACCESS_TOKEN}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (r.status === 404) return NextResponse.json({ estado: 'ignorado', motivo: 'pago_inexistente' }, { status: 200 });
    if (!r.ok) return NextResponse.json({ estado: 'error_consulta' }, { status: 502 });
    pago = (await r.json()) as PagoMP;
  } catch {
    return NextResponse.json({ estado: 'error_consulta' }, { status: 502 });
  }

  const bookingId = pago.external_reference ?? '';
  const centavos = centavosDesdeMonto(pago.transaction_amount);
  if (!UUID.test(bookingId) || centavos === null) {
    // Pago que no corresponde a una reserva de Tuki: se reconoce para que no reintente, sin registrar nada.
    return NextResponse.json({ estado: 'ignorado', motivo: 'sin_reserva' }, { status: 200 });
  }
  const estado = estadoPagoDesdeMercadoPago(pago.status);

  const db = createClient(SUPABASE_URL, servicio, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await db.rpc('registrar_pago_mercadopago', {
    // Un id de evento por pago y por estado: repetir el mismo aviso es 'duplicado'; un cambio de estado se procesa.
    p_id_evento: `payment:${dataId}:${pago.status ?? 'desconocido'}`,
    p_id_externo: dataId,
    p_booking_id: bookingId,
    p_estado: estado,
    p_monto_centavos: centavos,
    p_payload: { status: pago.status ?? null, monto: pago.transaction_amount ?? null },
  });
  if (error) {
    // Reserva inexistente: no se arregla reintentando. Cualquier otro error es transitorio y se reintenta.
    if (error.code === 'P0002') return NextResponse.json({ estado: 'ignorado', motivo: 'reserva_no_encontrada' }, { status: 200 });
    return NextResponse.json({ estado: 'error_base' }, { status: 500 });
  }
  return NextResponse.json({ estado: data }, { status: 200 });
}
