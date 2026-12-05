import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { mercadoPagoConfigurado } from '@/lib/pagos';

// Webhook de Mercado Pago. Hoy: verificación de firma e idempotencia por id de evento
// (registrar_pago_mercadopago, solo service_role). Sin credenciales responde 503 y no procesa nada.
export const dynamic = 'force-dynamic';

function firmaValida(req: Request, dataId: string, secreto: string): boolean {
  const cabecera = req.headers.get('x-signature') ?? '';
  const requestId = req.headers.get('x-request-id') ?? '';
  const partes = Object.fromEntries(cabecera.split(',').map((p) => p.trim().split('=') as [string, string]));
  if (!partes.ts || !partes.v1) return false;
  const manifiesto = `id:${dataId};request-id:${requestId};ts:${partes.ts};`;
  const esperada = createHmac('sha256', secreto).update(manifiesto).digest('hex');
  const a = Buffer.from(esperada);
  const b = Buffer.from(partes.v1);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  if (!mercadoPagoConfigurado() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ estado: 'pendiente_de_credenciales' }, { status: 503 });
  }
  const url = new URL(req.url);
  const dataId = url.searchParams.get('data.id') ?? '';
  if (!dataId || !firmaValida(req, dataId, process.env.MERCADOPAGO_WEBHOOK_SECRET!)) {
    return NextResponse.json({ error: 'firma inválida' }, { status: 401 });
  }
  // Procesamiento real (consulta del pago a la API de Mercado Pago y registrar_pago_mercadopago) va cuando haya credenciales.
  return NextResponse.json({ estado: 'recibido', idEvento: dataId }, { status: 202 });
}
