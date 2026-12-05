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

No usamos tu ubicación, contactos, fotos ni micrófono.

## Para qué los usamos

Para reservar turnos, cobrar la seña, avisarte de tu reserva, que el local sepa a quién atiende y resolver conflictos. No los vendemos ni los usamos para publicidad.

## Con quién se comparten

- **El local de tu reserva** ve tu nombre, teléfono y los datos de la reserva para atenderte.
- **Mercado Pago** procesa el pago de la seña. [COMPLETAR: confirmar base legal y transferencia internacional]
- **Proveedores técnicos:** Supabase (base de datos y autenticación, servidores en Estados Unidos) y el proveedor de email o WhatsApp que se configure para los avisos. [COMPLETAR: confirmar transferencia internacional y su base legal]
- **Tuki** (plataforma) administra los locales y ve la auditoría.

## Cuánto tiempo los guardamos

[COMPLETAR: plazo de conservación de reservas, pagos y auditoría según obligaciones comerciales y fiscales]

## Tus derechos

Podés pedir acceso, rectificación o supresión de tus datos escribiendo a [COMPLETAR: email]. Respondemos dentro de los plazos de la Ley 25.326. También podés reclamar ante la Agencia de Acceso a la Información Pública (AAIP).

## Seguridad

Las comunicaciones viajan cifradas (HTTPS). En Android e iOS la sesión se guarda cifrada en el dispositivo. En el servidor, cada persona solo lee sus propios datos, el equipo de un local solo los de su local, y las escrituras pasan por funciones del servidor con control de permisos.

**Pendiente técnico antes de publicar:** implementar el borrado de datos a solicitud de la persona (anonimizar nombre, teléfono y email de las reservas de una persona, conservando lo que exija la ley) y la exportación de los datos de una cuenta.
