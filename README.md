# Tuki

Turnos y reservas para Rafaela, Santa Fe: fútbol 5 y 7, pádel, tenis, básquet, lavaderos y servicios por horario. Estado, pendientes y bloqueos en [`docs/ESTADO.md`](docs/ESTADO.md).

Los locales, precios y personas son ficticios; las referencias geográficas son reales.

## Stack
Next.js (App Router) + TypeScript + Tailwind CSS, web responsive mobile-first, npm workspaces, Supabase (PostgreSQL 17, RLS, RPC, pg_cron).

## Estructura
- `apps/web/`: la app web (App Router; `src/app/` solo rutas y pantallas).
- `packages/core/`: dominio, backend tipado, sistema de diseño.
- `supabase/migrations/`: esquema versionado.
- `supabase/tests/`: entorno stub, pruebas SQL y prueba de concurrencia.
- `docs/`: estado, arquitectura, diseño, privacidad y presupuesto.

## Configuración
Copiar `.env.example` a `.env`. Las variables `NEXT_PUBLIC_*` van al cliente; los secretos (Mercado Pago, service role, SMTP) van solo al servidor.

## Comandos
```bash
npm install
npm run typecheck                       # tipos de core y web
npm test                                # pruebas de dominio (packages/core)
npm run build                           # compila apps/web
```

Base de datos (PostgreSQL 17, base vacía):
```bash
psql -v ON_ERROR_STOP=1 -f supabase/tests/entorno_local.sql
psql -v ON_ERROR_STOP=1 -f supabase/migrations/20261205000000_pivot_reservas_limpieza.sql
psql -v ON_ERROR_STOP=1 -f supabase/migrations/20261205010000_reservas_esquema.sql
psql -v ON_ERROR_STOP=1 -f supabase/migrations/20261205020000_reservas_funciones.sql
psql -v ON_ERROR_STOP=1 -f supabase/migrations/20261205030000_hold_pagos_extras.sql
psql -v ON_ERROR_STOP=1 -f supabase/migrations/20261205040000_plataforma_1_1.sql
psql -v ON_ERROR_STOP=1 -f supabase/tests/reservas.sql
psql -v ON_ERROR_STOP=1 -f supabase/tests/fase_1_1.sql
bash supabase/tests/concurrencia_hold.sh localhost 5432 postgres postgres
```

Tipos de la base (regenerar tras cada migración):
```bash
npx supabase gen types typescript --db-url "postgresql://..." --schema public > packages/core/src/backend/database.types.ts
```

La migración `20261205000000` es destructiva: borra el esquema anterior. No se aplica a un proyecto con datos sin respaldo previo.
