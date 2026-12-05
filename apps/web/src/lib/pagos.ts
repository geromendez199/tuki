// Adaptador de cobro. Hoy no hay cobro en línea: el local confirma la seña por su cuenta.
// Cuando existan credenciales de Mercado Pago, se reemplaza `iniciarCobro` por la preferencia real.

export type ModoCobro = { tipo: 'sin_cobro_en_linea'; mensaje: string };

export function modoCobro(): ModoCobro {
  return {
    tipo: 'sin_cobro_en_linea',
    mensaje: 'La seña no se cobra en línea; el local te confirma el pago.',
  };
}

export function mercadoPagoConfigurado(): boolean {
  return Boolean(process.env.MERCADOPAGO_ACCESS_TOKEN && process.env.MERCADOPAGO_WEBHOOK_SECRET);
}
