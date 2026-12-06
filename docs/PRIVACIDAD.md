# Política de privacidad de Tuki · BORRADOR

> Borrador técnico para revisión legal. No publicar sin completar los campos marcados con **[COMPLETAR]** y sin la revisión de un abogado. Marco de referencia: Ley 25.326 de Protección de los Datos Personales (Argentina) y autoridad de control AAIP.

**Responsable:** [COMPLETAR: razón social, CUIT y domicilio]
**Contacto para privacidad:** [COMPLETAR: email]

## Qué datos usamos

- **Cuenta.** Nombre, apellido y email al registrarte; teléfono si lo cargás. El rol (cliente, equipo de un local, plataforma).
- **Reservas.** Local, recurso, horario, estado, monto de la seña y, si lo cargás, nombre, teléfono, email y notas. Quien reserva sin cuenta deja un teléfono de contacto.
- **Pagos de seña.** Monto, estado y el identificador del pago que devuelve Mercado Pago. **Tuki no guarda datos de tarjeta:** el pago lo procesa Mercado Pago.
- **Avisos.** Qué aviso se envió (confirmación, recordatorio, cancelación) y cuándo. Guardamos la intención de avisar, no el contenido del mensaje.
- **Historial de clientes del local.** Cantidad de reservas, no-shows y última reserva de cada cliente, visible solo para el equipo de ese local.
- **Auditoría.** Qué cambió, quién lo hizo y cuándo, para la seguridad del servicio. El titular de cada local ve solo la de su local.

- **Identidad (Fase 2).** DNI (único por cuenta, para ingresar), nombre, apellido, teléfono y, si lo cargás, un email de contacto. El DNI no se muestra en listados públicos; sólo lo ve la administración de plataforma, para moderar y resolver cuentas. [COMPLETAR: base legal del tratamiento del DNI]
- **Publicaciones de buscadores.** Tu publicación de equipo o rival (deporte, fecha, franja, nivel, cupos y un texto de hasta 280 caracteres). Se publica con tu nombre y la inicial del apellido. Tu teléfono **no** se publica: sólo se entrega a la otra parte cuando ambos aceptan el contacto. Expira el día del partido.
- **Intereses en buscadores.** Quién se interesó en tu publicación y si fue aceptado o rechazado.
- **Inscripciones de torneo.** Nombre del equipo y un WhatsApp de contacto. Lo ve el equipo del local que organiza el torneo.
- **Reportes de contenido.** Qué contenido reportaste y el motivo. Sólo lo ve la administración de plataforma.
- **Enlaces de turno compartido.** Un enlace que guarda sólo su huella criptográfica y vence al terminar el turno. El enlace público muestra complejo, cancha, deporte, horario y estado; **nunca** tu nombre, teléfono, email ni código de reserva.
- **Fotos y logo del local.** Imágenes que sube el equipo del local. Las fotos nuevas quedan ocultas hasta que la plataforma las aprueba.

No usamos tu ubicación, contactos, fotos ni micrófono.

## Para qué los usamos

Para reservar turnos, cobrar la seña, avisarte de tu reserva, que el local sepa a quién atiende y resolver conflictos. No los vendemos ni los usamos para publicidad.

## Con quién se comparten

- **El local de tu reserva** ve tu nombre, teléfono y los datos de la reserva para atenderte.
- **Mercado Pago** procesa el pago de la seña. [COMPLETAR: confirmar base legal y transferencia internacional]
- **Proveedores técnicos:** Supabase (base de datos y autenticación, servidores en Estados Unidos) y el proveedor de email o WhatsApp que se configure para los avisos. [COMPLETAR: confirmar transferencia internacional y su base legal]
- **Tuki** (plataforma) administra los locales, modera publicaciones y reportes, y ve la auditoría.
- **Otra persona de un buscador** ve tu nombre y la inicial del apellido en la publicación. Recibe tu WhatsApp sólo si aceptaste su interés, o si vos aceptaste el suyo.

## Cuánto tiempo los guardamos

[COMPLETAR: plazo de conservación de reservas, pagos y auditoría según obligaciones comerciales y fiscales]

## Tus derechos

Podés pedir acceso, rectificación o supresión de tus datos escribiendo a [COMPLETAR: email]. Respondemos dentro de los plazos de la Ley 25.326. También podés reclamar ante la Agencia de Acceso a la Información Pública (AAIP).

## Seguridad

Las comunicaciones viajan cifradas (HTTPS). En Android e iOS la sesión se guarda cifrada en el dispositivo. En el servidor, cada persona solo lee sus propios datos, el equipo de un local solo los de su local, y las escrituras pasan por funciones del servidor con control de permisos.

**Pendiente técnico antes de publicar:** implementar el borrado de datos a solicitud de la persona (anonimizar nombre, teléfono y email de las reservas de una persona, conservando lo que exija la ley) y la exportación de los datos de una cuenta.
