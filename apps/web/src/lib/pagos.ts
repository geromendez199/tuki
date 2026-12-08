// Modo de cobro. No hay cobro en línea: la seña se paga por transferencia o en efectivo y el equipo del local la registra a mano.

export type ModoCobro = { tipo: 'sin_cobro_en_linea'; mensaje: string };

export function modoCobro(): ModoCobro {
  return {
    tipo: 'sin_cobro_en_linea',
    mensaje: 'La seña no se cobra en línea; el local te confirma el pago.',
  };
}
