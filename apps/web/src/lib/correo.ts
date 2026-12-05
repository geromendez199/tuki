import nodemailer from 'nodemailer';

// SMTP por variables de entorno. Si faltan, no falla: devuelve { enviado: false, motivo }.
export type ResultadoCorreo = { enviado: true; id: string } | { enviado: false; motivo: 'sin_configurar' | 'error_envio'; detalle?: string };

export function correoConfigurado(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_PORT && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.MAIL_FROM);
}

export async function enviarCorreo(p: { para: string; asunto: string; texto: string }): Promise<ResultadoCorreo> {
  if (!correoConfigurado()) return { enviado: false, motivo: 'sin_configurar' };
  const transporte = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: Number(process.env.SMTP_PORT) === 465,
    requireTLS: Number(process.env.SMTP_PORT) === 587,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  try {
    const info = await transporte.sendMail({ from: process.env.MAIL_FROM, to: p.para, subject: p.asunto, text: p.texto });
    return { enviado: true, id: info.messageId };
  } catch (e) {
    return { enviado: false, motivo: 'error_envio', detalle: e instanceof Error ? e.message : 'error desconocido' };
  }
}
