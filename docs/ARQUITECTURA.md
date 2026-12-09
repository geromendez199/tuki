# Arquitectura de Tuki

## Plataforma
**Next.js (App Router) + TypeScript + Tailwind CSS**, monorepo con npm workspaces. Web responsive, mobile-first. Backend en Supabase (PostgreSQL 17, RLS, funciones RPC, pg_cron).

## Carpetas
- `apps/web/`: la app. Rutas en `src/app/` (App Router). Hoy hay una pantalla provisoria. Tokens CSS generados en `src/app/tokens.css`.
- `packages/core/`: lógica compartida.
  - `src/domain/`: reglas puras (turnos, horarios, seña, dinero, fechas) con pruebas `node --test`.
  - `src/backend/`: cliente Supabase tipado (`cliente.ts`), tipos generados (`database.types.ts`), sesión, errores y wrappers de RPC (`reservas.ts`).
  - `src/ui/`: sistema de diseño (tokens, tema, íconos, estados).
- `supabase/migrations/`: migraciones versionadas. Una migración aplicada no se edita.
- `supabase/tests/`: entorno stub de Supabase, pruebas SQL y prueba de concurrencia.
- `.github/workflows/ci.yml`: dominio, app y base de datos (PostgreSQL 17).

## Modelo de datos

### Reservas
- `bookings`: estados `hold` (7 min), `pending_payment` (seña, 15 min), `confirmed`, `completed`, `cancelled`, `no_show`. Restricción `EXCLUDE` sobre `(resource_id, tiempo)` para estados activos.
- `recurring_bookings`: turnos fijos semanales. Cada fecha es una reserva propia; cancelar una la libera sin tocar las demás.
- `venue_blocks`: bloqueos manuales de agenda.
- `operating_hours`, `pricing_rules`, `resources`: horarios, tarifas y canchas, con restricciones de solapamiento.

### Pagos
- `payments`: un pago por proveedor e identificador externo (único).
- `webhook_events`: un evento por proveedor e identificador (único). Garantiza que un webhook repetido no tenga efecto dos veces.

### Extras
- `venue_extras`: catálogo con precio.
- `booking_extras`: copia de nombre y precio al reservar. Cambiar el catálogo no altera reservas existentes.

### Locales y plataforma
- `cities` (con FK desde `venues.ciudad_id`), `categories` (administrables por la plataforma).
- `plans`, `venue_subscriptions`, `commission_rules`: solo la plataforma escribe.

### Operación
- `audit_log`: auditoría global alimentada por triggers. Cada titular ve la de su local.
- `notification_outbox`: avisos pendientes (confirmación, cancelación, recordatorio de 3 horas). Un worker con service_role los reclama con `reclamar_notificaciones`.
- CRM: función `crm_clientes_local` por local, con alerta a partir de N no-shows.

## Reglas que garantiza el servidor
- **Sin solapamientos:** restricciones de exclusión. Dos holds o reservas no pueden ocupar el mismo horario.
- **Bloqueos vencidos:** un hold o una seña vencidos dejan de bloquear. Se liberan en `crear_hold`, en `confirmar_hold` y en el job de expiración. La restricción no depende de `now()` porque PostgreSQL no lo admite en predicados.
- **Precio y seña:** calculados en el servidor. Seña = `(precio × porcentaje) / 100`, división entera.
- **Pagos:** no hay cobro en línea. La seña y el saldo los registra el equipo del local (`registrar_sena`, cobros de caja), con permisos y auditoría en el servidor. La pantalla de Caja lee `caja_movimientos`, que une los cobros de `pos_transactions` con las señas cobradas a mano (la seña vive en `bookings`, no se duplica en `pos_transactions`). Mercado Pago no existe en el modelo: los medios de cobro son `transferencia` y `efectivo` (migración 42). Una seña sin `metodo_pago` se muestra en Caja como "Sin dato".
- **Reseñas y moderación:** una reseña por turno completado; `resenas_local` (público) excluye las ocultas del listado, del promedio y de la cuenta. `moderar_resena` oculta (titular del local o admin) o restaura (solo admin); ocultar es una columna (`oculta`, `oculta_en`, `oculta_por`), nunca un borrado, y resuelve los reportes abiertos. `reportar` admite `tipo = 'resena'` (una vez por persona, no la propia, límite diario).
- **Torneos:** el nombre del equipo es único entre inscripciones vigentes (pendiente o confirmada), sin distinguir mayúsculas; una cancelada o rechazada libera el nombre. `cancelar_inscripcion` (jugador o equipo del local) libera el cupo bajo bloqueo de fila; el WhatsApp se normaliza en el servidor y debe ser `+549…` o `+34…`.
- **Tiempo:** `timestamptz` en UTC. Rafaela es UTC-3 fijo.
- **Dinero:** `bigint` en centavos. Nunca flotantes en el cliente.

## Jobs (pg_cron)
- `tuki-expirar-reservas` (cada minuto): libera holds y señas vencidos.
- `tuki-outbox-colgadas` (cada 5 minutos): devuelve a pendiente los avisos que un worker dejó en proceso más de 10 minutos.

## Seguridad
- RLS en todas las tablas. Los clientes no escriben tablas directamente: todo pasa por RPC `security definer` con `search_path` vacío.
- Helpers internos en el esquema `privado`: `es_super_admin`, `es_miembro`, `es_titular`, `puede_administrar`, `local_visible`, `liberar_vencidas`.
- Torneos: `guardar_torneo` valida fechas, cupos y precio en el servidor; `listar_torneos_local` y `listar_inscriptos` solo para quien `puede_administrar` el local. Reseñas: la tabla `reviews` no se lee directo desde el público; la ficha usa `resenas_local` (promedio y últimas, autor como nombre e inicial).
- Funciones de pago y de avisos: solo `service_role`.
- Clave en el cliente: solo la publicable. Secretos (service role, SMTP, secreto de avisos) solo en el servidor. Ver `.env.example`.
- Sesiones en almacenamiento seguro del sistema en nativo.

## Pruebas
- Dominio: `npm test` (`packages/core`).
- SQL: `supabase/tests/reservas.sql` y `supabase/tests/fase_1_1.sql` sobre la cadena de migraciones, en PostgreSQL 17.
- Concurrencia: `supabase/tests/concurrencia_hold.sh`. Dos sesiones reales compiten por el mismo horario.
- Tipos: la CI regenera `database.types.ts` y falla si no coincide con la base.
- App: `npm run typecheck`, `npm run build`.
