# Tuki

Turnos y reservas para Rafaela, Santa Fe: fútbol 5 y 7, pádel, tenis, básquet, lavaderos y servicios por horario. Una sola app web para cliente, comercio y administración. Estado y pendientes en [`docs/ESTADO.md`](docs/ESTADO.md).

Los comercios, precios y personas son ficticios; las referencias geográficas son reales.

## Stack
Expo SDK 58, Expo Router, React Native Web, npm workspaces, Supabase (Postgres + RLS + RPC).

## Estructura
- `apps/vecino/`: la app (`src/app/` solo pantallas).
- `packages/core/`: dominio, backend, sistema de diseño.
- `supabase/migrations/`: esquema versionado.
- `supabase/tests/`: entorno stub y pruebas SQL.
- `docs/`: estado, arquitectura y diseño.

## Comandos
```bash
npm install
npm run typecheck          # tipos de core y vecino
npm test                   # pruebas de dominio (packages/core)
cd apps/vecino && npx expo-doctor
cd apps/vecino && npx expo export --platform web
```

Pruebas SQL (Postgres 16 local, base vacía):
```bash
psql -v ON_ERROR_STOP=1 -f supabase/tests/entorno_local.sql
psql -v ON_ERROR_STOP=1 -f supabase/migrations/20261205000000_pivot_reservas_limpieza.sql
psql -v ON_ERROR_STOP=1 -f supabase/migrations/20261205010000_reservas_esquema.sql
psql -v ON_ERROR_STOP=1 -f supabase/migrations/20261205020000_reservas_funciones.sql
psql -v ON_ERROR_STOP=1 -f supabase/tests/reservas.sql
```

La migración `20261205000000` es destructiva: borra el esquema de delivery. No se aplica a un proyecto con datos sin respaldo previo.
