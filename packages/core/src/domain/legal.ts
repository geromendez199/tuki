// Textos legales de Tuki. BORRADOR: requieren revisión de un abogado y completar los datos del responsable
// antes de considerarse definitivos (ver docs/PRIVACIDAD.md). La app lo indica en cada página.
export type DocLegal = 'terminos' | 'privacidad' | 'seguridad';

export interface SeccionLegal { titulo: string; parrafos: string[] }
export interface Documento { titulo: string; resumen: string; secciones: SeccionLegal[] }

export const ACTUALIZADO = '25/11/2026';

export const DOCUMENTOS: Record<DocLegal, Documento> = {
  terminos: {
    titulo: 'Términos y condiciones',
    resumen: 'Cómo funciona Tuki y qué podés esperar al usarlo.',
    secciones: [
      { titulo: 'Qué es Tuki', parrafos: ['Tuki conecta a vecinos de Rafaela (Santa Fe) con comercios, prestadores de servicios y repartidores de la ciudad. Tuki no elabora los productos ni presta los servicios: cada comercio es responsable de lo que vende y de sus precios.'] },
      { titulo: 'Pedidos y precios', parrafos: ['El total se calcula en el servidor con los precios vigentes del local al confirmar. Si un producto se agotó o cambió de precio, te lo mostramos antes de confirmar.', 'Hoy el pago es en efectivo al recibir o al retirar. Todavía no hay pago con tarjeta ni Mercado Pago.'] },
      { titulo: 'Turnos', parrafos: ['Podés reservar y cancelar turnos de los servicios que los ofrecen. La cancelación se acepta hasta una hora antes.'] },
      { titulo: 'Reclamos', parrafos: ['Si falta algo o llegó mal, abrí un reclamo desde el pedido. Atención Tuki lo revisa con el comercio y te avisa la solución en la app.'] },
      { titulo: 'Comercios y repartidores', parrafos: ['Los comercios y los repartidores se habilitan después de una revisión manual. Tuki puede suspender cuentas por incumplimientos, indicando el motivo.'] },
      { titulo: 'Etapa de prueba', parrafos: ['Tuki está en etapa de prueba en Rafaela. Algunas funciones pueden cambiar o no estar disponibles; cuando algo no funciona todavía, la app lo dice.'] },
      { titulo: 'Contacto', parrafos: ['Para consultas, usá la sección Ayuda de la app. [COMPLETAR: razón social, CUIT, domicilio y email de contacto].'] },
    ],
  },
  privacidad: {
    titulo: 'Política de privacidad',
    resumen: 'Qué datos usamos, para qué y cuáles son tus derechos (Ley 25.326).',
    secciones: [
      { titulo: 'Qué datos usamos', parrafos: ['Una sesión que se crea al abrir Tuki, sin pedirte nombre ni email. Si creás tu cuenta, tu email.', 'Tus pedidos (productos, importes, local y, si elegís envío, calle, altura, referencia y barrio), tus reclamos, tus turnos y tus favoritos.', 'Si pedís ser repartidor: nombre, teléfono y vehículo. Si pedís el alta de un comercio: los datos del local y del titular.', 'No usamos tu ubicación, contactos, fotos ni micrófono. No guardamos datos de tarjetas.'] },
      { titulo: 'Para qué los usamos', parrafos: ['Para procesar pedidos, turnos y entregas, resolver reclamos y verificar comercios y repartidores. No los vendemos ni los usamos para publicidad.'] },
      { titulo: 'Quién los ve', parrafos: ['El comercio de cada pedido ve lo necesario para prepararlo. El repartidor ve la dirección solo después de tomar la entrega. Atención Tuki ve los reclamos y las solicitudes de alta.', 'Proveedores técnicos: Supabase (base de datos y autenticación, servidores en Estados Unidos) y Vercel (sitio web).'] },
      { titulo: 'Tus derechos', parrafos: ['Podés borrar tus datos desde Ayuda → Borrar mis datos. También podés pedir acceso o rectificación y reclamar ante la Agencia de Acceso a la Información Pública (AAIP).'] },
      { titulo: 'Conservación', parrafos: ['[COMPLETAR: plazo de conservación de pedidos y reclamos según obligaciones comerciales y fiscales].'] },
    ],
  },
  seguridad: {
    titulo: 'Seguridad',
    resumen: 'Cómo protegemos tu cuenta y tus datos.',
    secciones: [
      { titulo: 'En tránsito', parrafos: ['Toda la comunicación viaja cifrada (HTTPS) y el sitio envía cabeceras que impiden que se lo inserte en otras páginas.'] },
      { titulo: 'En el servidor', parrafos: ['Cada persona solo puede leer sus propios datos; el personal de un local solo los de su local; un repartidor solo las entregas que tomó. Precios, totales, estados y permisos se validan en el servidor, nunca en tu teléfono.'] },
      { titulo: 'Tu cuenta', parrafos: ['Entrás con un enlace que llega a tu email: no hay contraseñas que se puedan filtrar. Los accesos de Atención y de comercios se activan con códigos de un solo uso.'] },
      { titulo: 'Si encontrás un problema', parrafos: ['Si ves algo que parece un fallo de seguridad, avisanos desde Ayuda. [COMPLETAR: email de seguridad].'] },
    ],
  },
};
