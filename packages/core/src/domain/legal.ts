// Textos legales de Tuki redactados sobre el marco argentino: Ley 24.240 (Defensa del Consumidor), Código Civil y
// Comercial (CCyC), Ley 25.326 (Protección de Datos Personales), Res. SCI 424/2020 (botón de arrepentimiento).
// No reemplazan el asesoramiento de un abogado matriculado. Si falta un dato, se marca con [COMPLETAR] y la app lo avisa.
export type DocLegal = 'terminos' | 'privacidad' | 'seguridad' | 'arrepentimiento' | 'eliminar-cuenta';

export interface SeccionLegal { titulo: string; parrafos: string[] }
export interface Documento { titulo: string; resumen: string; secciones: SeccionLegal[] }

export const ACTUALIZADO = '28/11/2026';
export const TITULAR = 'Tuki (CUIT 20-41601961-5), con domicilio en Rafaela, Santa Fe, Argentina';
export const EMAIL_CONTACTO = 'geromendez199@gmail.com';

export function faltanDatos(d: Documento): boolean {
  return d.secciones.some((s) => s.parrafos.some((p) => p.includes('[COMPLETAR')));
}

export const DOCUMENTOS: Record<DocLegal, Documento> = {
  terminos: {
    titulo: 'Términos y condiciones',
    resumen: 'Las reglas para usar Tuki como cliente, comercio o repartidor.',
    secciones: [
      { titulo: '1. Quiénes somos', parrafos: [`Tuki es una plataforma operada por ${TITULAR}. Contacto: ${EMAIL_CONTACTO} o la sección Ayuda de la app.`, 'Al usar Tuki aceptás estos términos. Si no estás de acuerdo, no uses la plataforma.'] },
      { titulo: '2. Qué hace Tuki', parrafos: ['Tuki es un intermediario: conecta a personas de Rafaela con comercios, prestadores de servicios y repartidores independientes. Tuki no elabora productos ni presta los servicios publicados.', 'Cada comercio es el vendedor y responde por la calidad, el estado, la información y el precio de lo que ofrece, conforme a la Ley 24.240. Tuki responde por el funcionamiento de la plataforma y por la información que publica como propia.'] },
      { titulo: '3. Cuenta y uso', parrafos: ['Podés usar Tuki sin registrarte; para recuperar tus pedidos en otro dispositivo, creá tu cuenta con email. Tenés que ser mayor de 18 años o usar Tuki con autorización de tus padres o tutores.', 'No está permitido usar Tuki para fines ilícitos, hacer pedidos falsos, suplantar a otra persona ni intentar acceder a datos ajenos. Podemos suspender cuentas que lo hagan, informando el motivo.'] },
      { titulo: '4. Pedidos, precios y pago', parrafos: ['Los precios están en pesos argentinos e incluyen impuestos, salvo que el comercio indique otra cosa. El total se calcula en el servidor con los precios vigentes al confirmar, y se muestra completo (productos y envío) antes de que confirmes.', 'El pedido queda hecho cuando la app muestra su número. Por ahora el pago es en efectivo al recibir o retirar; el comprobante fiscal lo emite el comercio.', 'El tiempo de entrega es una estimación del comercio, no una garantía.'] },
      { titulo: '5. Cancelaciones, arrepentimiento y reclamos', parrafos: ['Podés revocar una compra hecha a distancia dentro de los 10 días corridos (art. 34 de la Ley 24.240 y art. 1110 del CCyC) usando el botón "Arrepentimiento" del pie de la página. Este derecho no aplica a productos perecederos ni a los elaborados a pedido, como comidas preparadas (art. 1116 del CCyC).', 'Si falta algo o llegó mal, abrí un reclamo desde el pedido. Atención Tuki lo gestiona con el comercio y te informa la solución en la app. Esto no limita tu derecho a reclamar ante Defensa del Consumidor.'] },
      { titulo: '6. Turnos', parrafos: ['Los turnos se reservan con el prestador. Podés cancelarlos sin costo hasta una hora antes. Si el prestador no puede atenderte, debe avisarte y reprogramar o cancelar.'] },
      { titulo: '7. Comercios y repartidores', parrafos: ['Para vender o repartir hay que pedir el alta. Tuki verifica la titularidad del comercio y los datos del repartidor antes de habilitarlos, y puede rechazar o suspender cuentas con motivo informado.', 'Los repartidores son independientes: no tienen relación laboral con Tuki por el solo uso de la plataforma, y son responsables de cumplir las normas de tránsito y de contar con la documentación de su vehículo.'] },
      { titulo: '8. Disponibilidad y responsabilidad', parrafos: ['Tuki está en etapa de prueba en Rafaela. Hacemos lo razonable para que funcione sin interrupciones, pero puede haber cortes o errores. No respondemos por daños indirectos ni por hechos de terceros ajenos a la plataforma, sin perjuicio de los derechos que la ley te reconoce como consumidor.'] },
      { titulo: '9. Propiedad intelectual', parrafos: ['La marca Tuki, su logo y el diseño de la app pertenecen a su titular. Las fotos, logos y textos de cada comercio son de ese comercio, que autoriza su uso en Tuki.'] },
      { titulo: '10. Cambios y ley aplicable', parrafos: ['Si cambiamos estos términos, lo avisamos en la app con anticipación razonable. Se aplican las leyes de la República Argentina. Para conflictos con consumidores es competente el juez del domicilio del consumidor; en los demás casos, los tribunales ordinarios de Rafaela, Santa Fe.'] },
    ],
  },
  privacidad: {
    titulo: 'Política de privacidad',
    resumen: 'Qué datos usamos, para qué, con quién se comparten y tus derechos (Ley 25.326).',
    secciones: [
      { titulo: '1. Responsable', parrafos: [`Responsable de la base de datos: ${TITULAR}. Consultas sobre privacidad: ${EMAIL_CONTACTO}.`] },
      { titulo: '2. Qué datos usamos', parrafos: ['Una sesión que se crea al abrir Tuki, sin nombre ni email. Si creás tu cuenta: nombre, apellido, celular, email, una contraseña (guardada cifrada, nadie de Tuki puede verla) y la fecha en que aceptaste estos términos. Si querés, una foto de perfil y tu fecha de nacimiento: son opcionales y no se comparten con los comercios.', 'Tus pedidos (productos, importes, comercio y, si elegís envío, calle, altura, referencia y barrio), reclamos, turnos y favoritos.', 'Si pedís ser repartidor: nombre, teléfono y vehículo. Si pedís el alta de un comercio: datos del local y del titular.', 'No usamos tu ubicación, contactos ni micrófono. A tus fotos solo accedemos si elegís una para tu perfil. No guardamos datos de tarjetas.'] },
      { titulo: '3. Para qué', parrafos: ['Para procesar pedidos, turnos y entregas, resolver reclamos, verificar comercios y repartidores, prevenir fraude y cumplir obligaciones legales. No vendemos tus datos ni los usamos para publicidad de terceros.', 'La base legal es la ejecución del servicio que pedís y tu consentimiento al usar Tuki (art. 5 de la Ley 25.326).'] },
      { titulo: '4. Quién los ve', parrafos: ['El comercio de cada pedido ve lo necesario para prepararlo. Si reservás un turno, el negocio ve tu nombre y tu celular para confirmarlo. El repartidor ve la dirección solo después de tomar la entrega. Atención Tuki ve reclamos y solicitudes.', 'Proveedores técnicos que procesan datos por cuenta de Tuki: Supabase (base de datos y autenticación, con servidores en Estados Unidos) y Vercel (sitio web). Para ubicar tu envío en el mapa de Atención, la calle y la altura de entrega (sin tu nombre ni tu teléfono) se consultan en el servicio público Nominatim de OpenStreetMap. La transferencia internacional se hace con proveedores que ofrecen niveles de protección adecuados y bajo obligación de confidencialidad.', 'Solo entregamos datos a autoridades cuando una ley u orden judicial lo exige.'] },
      { titulo: '5. Cuánto tiempo', parrafos: ['Los pedidos y reclamos se conservan diez años por obligaciones de registración comercial (art. 328 del CCyC), anonimizados si borrás tus datos. Las solicitudes rechazadas se conservan un año. Los favoritos y la sesión se borran cuando eliminás tu cuenta.'] },
      { titulo: '6. Tus derechos', parrafos: ['Podés acceder, rectificar, actualizar y suprimir tus datos (arts. 14 a 16 de la Ley 25.326). Desde Ayuda → Borrar mis datos lo hacés al instante; también podés escribirnos (ver Eliminar tu cuenta). El acceso es gratuito cada seis meses.', 'La AGENCIA DE ACCESO A LA INFORMACIÓN PÚBLICA, en su carácter de Órgano de Control de la Ley N° 25.326, tiene la atribución de atender las denuncias y reclamos que interpongan quienes resulten afectados en sus derechos por incumplimiento de las normas vigentes en materia de protección de datos personales.'] },
      { titulo: '7. Seguridad y cambios', parrafos: ['Aplicamos las medidas descritas en la página de Seguridad. Si cambiamos esta política, lo avisamos en la app.'] },
    ],
  },
  seguridad: {
    titulo: 'Seguridad',
    resumen: 'Cómo protegemos tu cuenta y tus datos.',
    secciones: [
      { titulo: 'En tránsito', parrafos: ['Toda la comunicación viaja cifrada (HTTPS) y el sitio envía cabeceras que impiden insertarlo en otras páginas.'] },
      { titulo: 'En el servidor', parrafos: ['Cada persona solo puede leer sus datos; el personal de un local, los de su local; un repartidor, las entregas que tomó. Precios, totales, estados y permisos se validan en el servidor, nunca en tu teléfono.'] },
      { titulo: 'Tu cuenta', parrafos: ['Entrás con tu email y una contraseña de 8 caracteres o más (se guarda cifrada) o con un enlace que llega a tu email. Los accesos de Atención y de comercios se activan con códigos de un solo uso que vencen.'] },
      { titulo: 'Nunca te vamos a pedir', parrafos: ['Contraseñas, códigos que te lleguen por email o datos de tarjeta por WhatsApp, teléfono o redes. Si alguien te los pide en nombre de Tuki, no los des y avisanos.'] },
      { titulo: 'Si encontrás un problema', parrafos: [`Si ves algo que parece un fallo de seguridad, escribinos a ${EMAIL_CONTACTO} o desde Ayuda. No accedas a datos de otras personas para probarlo.`] },
    ],
  },
  arrepentimiento: {
    titulo: 'Botón de arrepentimiento',
    resumen: 'Cómo revocar una compra hecha en Tuki (Res. SCI 424/2020).',
    secciones: [
      { titulo: 'Tu derecho', parrafos: ['Tenés 10 días corridos desde que recibiste el producto para revocar la compra, sin costo ni explicación (art. 34 de la Ley 24.240 y art. 1110 del CCyC).', 'No aplica a productos perecederos, comidas preparadas ni productos hechos a pedido (art. 1116 del CCyC).'] },
      { titulo: 'Cómo hacerlo', parrafos: ['Abrí el pedido en Actividad y usá "Falta algo o llegó mal", indicando que querés revocar la compra. Te damos un número de gestión y coordinamos con el comercio la devolución del producto y del dinero.', `También podés escribir a ${EMAIL_CONTACTO} con el número de pedido.`] },
    ],
  },
  'eliminar-cuenta': {
    titulo: 'Eliminar tu cuenta',
    resumen: 'Cómo borrar tu cuenta de Tuki y qué datos se eliminan.',
    secciones: [
      { titulo: 'Desde la app', parrafos: ['Entrá a Ayuda y tocá "Borrar mis datos". Confirmás una vez y la cuenta se elimina al instante, en el teléfono o en la web.'] },
      { titulo: 'Sin la app', parrafos: [`Escribí a ${EMAIL_CONTACTO} desde el email de tu cuenta con el asunto "Eliminar mi cuenta". La borramos dentro de los 10 días hábiles (art. 16 de la Ley 25.326) y te respondemos cuando esté hecho.`] },
      { titulo: 'Qué se borra', parrafos: ['Tu cuenta y tu sesión, nombre, apellido, celular, email, contraseña, foto de perfil, fecha de nacimiento, direcciones guardadas, favoritos y avisos.', 'De tus pedidos y reclamos se quitan la dirección, la referencia y lo que escribiste.'] },
      { titulo: 'Qué se conserva', parrafos: ['El registro de cada pedido (productos, importes, comercio y fecha), sin nada que te identifique, durante diez años por obligaciones de registración comercial (art. 328 del CCyC). Los turnos pasados quedan sin tu nombre.'] },
      { titulo: 'Si trabajás en un local o en Atención', parrafos: ['Primero pedí que te desvinculen del local o de Atención; después podés borrar tu cuenta.'] },
    ],
  },
};
