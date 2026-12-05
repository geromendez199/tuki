# Arquitectura de Tuki

## Plataforma
**Expo SDK 58 + Expo Router + React Native Web**, monorepo con npm workspaces. Una sola base de código para web (Safari iPhone, Chrome Android, escritorio) y nativo. Backend en Supabase (Postgres, RLS, funciones RPC).

## Carpetas
- `apps/vecino/`: la app. Rutas en `src/app/` (solo pantallas). El resto fuera de `src/app/`.
- `packages/core/`: lógica compartida.
  - `src/domain/`: reglas puras (turnos, horarios, dinero, fechas) con pruebas `node --test`.
  - `src/backend/`: cliente Supabase, sesión, errores y wrappers de RPC (`reservas.ts`).
  - `src/ui/`: sistema de diseño (tokens, tema, íconos, estados).
- `supabase/migrations/`: migraciones versionadas. Nunca se edita una aplicada.
- `supabase/tests/`: entorno stub de Supabase y pruebas SQL.

## Modelo de datos (reservas)
- `profiles`: usuario y rol. Roles: `customer`, `merchant_owner`, `merchant_staff`, `super_admin`.
- `categories`: fútbol 5, fútbol 7, pádel, tenis, básquet, lavadero, servicio por horario.
- `venues` (locales), `venue_payment_accounts` (datos de cobro, tabla aparte por RLS).
- `resources` (canchas, puestos), `operating_hours` (franjas por día, sin solapamiento), `pricing_rules` (tarifas por franja).
- `bookings`: reservas. Estados `pending_payment`, `confirmed`, `completed`, `cancelled`, `no_show`. `expires_at` vence la seña pendiente.
- `recurring_bookings`: turnos fijos semanales.
- `venue_blocks`: bloqueos manuales de agenda.
- `pos_transactions`: caja del comercio.
- `reviews`: calificaciones posteriores al turno.

## Reglas que el servidor garantiza
- **Sin solapamientos:** `EXCLUDE USING gist` sobre `(resource_id, tstzrange)`. Reservas activas, horarios y turnos fijos tienen su propia restricción.
- **Precio y seña:** calculados en el servidor (`precio_turno`, `crear_reserva`). Seña = `(precio * sena_porcentaje) / 100`, división entera.
- **Pendientes:** una reserva en `pending_payment` tiene `expires_at` (15 min). Se expira con `expirar_reservas_pendientes`.
- **Tiempo:** `timestamptz` en UTC. Rafaela es UTC-3 fijo.
- **Dinero:** `bigint` en centavos, nunca `numeric` ni `float` en el cliente.

## Seguridad
- RLS en todas las tablas. Los clientes no escriben tablas directo: todo pasa por RPC `security definer` con `search_path` vacío.
- Helpers internos en el esquema `privado` (no expuesto por la API): `es_super_admin`, `es_miembro`, `es_titular`, `puede_administrar`.
- Grants por columna en `profiles`: el usuario solo cambia nombre, apellido y teléfono.
- La clave en el cliente es solo la publicable. Sesiones en almacenamiento seguro del sistema en nativo.

## Pruebas
- Dominio: `npm test` (node --test, `packages/core/src/domain/*.test.ts`).
- SQL: `psql -v ON_ERROR_STOP=1` sobre `entorno_local.sql`, las migraciones nuevas y `reservas.sql`. Corre en el job `base-datos` de CI.
- Bundle: `npx expo export --platform web` y `npx expo-doctor` en `apps/vecino`.
