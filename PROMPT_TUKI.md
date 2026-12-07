# Tuki · Brief de producto

Tuki es un SaaS de turnos y reservas para Rafaela, Santa Fe, Argentina. Conecta a vecinos con canchas de fútbol 5, pádel, tenis y servicios que se reservan por horario. Los locales administran su agenda, cobran la seña y llevan su caja desde la misma app.

Este documento describe qué construir y en qué orden. Las reglas de cómo construirlo están en `CLAUDE.md`.

## Quién usa Tuki

- **Cliente (vecino).** Busca un servicio, ve la disponibilidad real de un recurso, bloquea un turno unos minutos, paga la seña y recibe un código. Puede consultar y cancelar con ese código o desde su cuenta.
- **Equipo del local.** Titular y personal. Ven la agenda del día, marcan asistencia o no-show, registran cobros y gastos en caja, bloquean horarios, cargan turnos fijos y extras, y ven el historial de sus clientes.
- **Plataforma (administración).** Activa o suspende locales, gestiona categorías, planes y comisiones, y audita la actividad.

## Flujo principal

1. El cliente elige categoría, local y fecha. `disponibilidad` muestra los horarios libres de cada recurso con su precio.
2. Elige un horario. `crear_hold` bloquea el turno 7 minutos. El reloj es el del servidor; el cliente solo muestra el contador.
3. Si el local cobra seña, `confirmar_hold` la deja en `pending_payment` durante 60 minutos. La seña se cobra por transferencia o en efectivo y la registra a mano el equipo del local desde `/panel/turnos`; Mercado Pago quedó fuera de alcance.
4. Si no hay seña, la reserva queda `confirmed` al confirmar.
5. Se encolan avisos: confirmación, recordatorio tres horas antes y cancelación. El envío lo hace un worker con service_role.
6. Si no se paga o no se confirma a tiempo, el bloqueo vence y el turno vuelve a estar libre.

## Reglas que no se negocian

- **Sin solapamientos.** Lo garantiza la base con restricciones de exclusión, no el cliente. Dos personas que piden el mismo horario al mismo tiempo: una gana y la otra recibe `turno_ocupado`.
- **Precios y seña en el servidor.** El cliente nunca envía un precio. La seña es `(precio × porcentaje) / 100`, en centavos.
- **Extras con precio congelado.** Al reservar se copia el precio y el nombre del extra. Cambiar el catálogo no altera lo ya reservado.
- **Turnos fijos.** Cancelar una fecha libera solo esa fecha.
- **Auditoría.** Cada cambio de estado de reserva, de local, de extra y de pago queda registrado con quién, qué, cuándo y sobre qué. Cada titular ve la auditoría de su local.
- **CRM.** El equipo del local ve sus clientes y los no-shows. Otros usuarios no.

## Cómo se ve

Ver `docs/DISENO.md`. Resumen: azul marino `#002D69` y amarillo `#FFE374`, tipografía Figtree, íconos Lucide, sin emojis, sin degradados ni vidrio. Cada pantalla tiene estados de vacío, carga, error, sin conexión, sesión vencida y permisos negados.

Textos en español argentino, con voseo. Breves y concretos: "Turno reservado hasta las 21:07" y no "¡Listo!". Un error dice qué pasó y qué hacer.

## Datos de ejemplo

Los locales, precios, personas y teléfonos son ficticios. Las referencias geográficas (Paseo Roca, Paseo Yrigoyen, Comercial Oeste) son reales y se usan solo como ubicación.

## Qué falta (y no se simula)

- Pagos reales con Mercado Pago: pendiente hasta tener la clave de servidor y el webhook desplegado. Hasta entonces la UI dice que la seña no se cobra en línea.
- Envío real de avisos (email, WhatsApp): el outbox existe; falta el worker.
- Textos legales: los redacta el dueño.

## Orden de trabajo

1. Base de datos y dominio (hecho en Fase 1 y 1.1).
2. Cliente: búsqueda, disponibilidad, hold, confirmación, consulta por código.
3. Equipo del local: agenda del día, caja, bloqueos, turnos fijos, CRM.
4. Plataforma: activación de locales, categorías, planes, auditoría.
5. Pagos y avisos reales, cuando estén autorizados.
