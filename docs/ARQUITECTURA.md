# Arquitectura de Tuki

## Plataforma
**Expo SDK 58 + Expo Router + React Native Web**, monorepo con npm workspaces. Una base de código para web y nativo. Backend en Supabase (PostgreSQL 17, RLS, funciones RPC, pg_cron).

## Carpetas
- `apps/vecino/`: la app. Rutas en `src/app/` (solo pantallas). Hoy hay una pantalla provisoria.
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
- **Pagos:** `registrar_pago_mercadopago` solo lo ejecuta service_role, es idempotente por identificador de evento y confirma la reserva únicamente si el monto coincide con la seña y la reserva sigue vigente.
- **Tiempo:** `timestamptz` en UTC. Rafaela es UTC-3 fijo.
- **Dinero:** `bigint` en centavos. Nunca flotantes en el cliente.

## Jobs (pg_cron)
- `tuki-expirar-reservas` (cada minuto): libera holds y señas vencidos.
- `tuki-outbox-colgadas` (cada 5 minutos): devuelve a pendiente los avisos que un worker dejó en proceso más de 10 minutos.

## Seguridad
- RLS en todas las tablas. Los clientes no escriben tablas directamente: todo pasa por RPC `security definer` con `search_path` vacío.
- Helpers internos en el esquema `privado`: `es_super_admin`, `es_miembro`, `es_titular`, `puede_administrar`, `local_visible`, `liberar_vencidas`.
- Funciones de pago y de avisos: solo `service_role`.
- Clave en el cliente: solo la publicable. Secretos (token de Mercado Pago, service role, SMTP) solo en el servidor. Ver `.env.example`.
- Sesiones en almacenamiento seguro del sistema en nativo.

## Pruebas
- Dominio: `npm test` (`packages/core`).
- SQL: `supabase/tests/reservas.sql` y `supabase/tests/fase_1_1.sql` sobre la cadena de migraciones, en PostgreSQL 17.
- Concurrencia: `supabase/tests/concurrencia_hold.sh`. Dos sesiones reales compiten por el mismo horario.
- Tipos: la CI regenera `database.types.ts` y falla si no coincide con la base.
- App: `npm run typecheck`, `npx expo-doctor`, `npx expo export --platform web`.
