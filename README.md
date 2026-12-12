# Tuki

Turnos y reservas: fútbol 5, pádel, tenis y servicios por horario. Opera en Argentina; las ciudades nacen de la dirección que cada local carga al registrarse, y cada una fija su moneda y su zona horaria. Estado, pendientes y bloqueos en [`docs/ESTADO.md`](docs/ESTADO.md).

Los locales, precios y personas de ejemplo son ficticios; las referencias geográficas son reales.

## Qué hay
- **Cliente** (`/`): explorar locales, reservar, consultar y cancelar o reprogramar por código, `/mis-turnos`, torneos y buscadores de equipo.
- **Equipo del local** (`/panel`): turnos, caja, clientes y ficha del local.
- **Administración de la plataforma** (`/admin`).
- Solo web (Safari en iPhone, Chrome en Android, escritorio). No hay app nativa.

## Cómo se cobra
**Mercado Pago está fuera de alcance.** La seña y el saldo se pagan por **transferencia o en efectivo** directamente al local, y el equipo los registra a mano desde `/panel/turnos`. Un turno con seña queda "esperando seña" **60 minutos** y después se libera.

## Stack
Next.js 16 (App Router) + TypeScript + Tailwind CSS, npm workspaces, Supabase (PostgreSQL 17, RLS, RPC `security definer`, `pg_cron`).

## Estructura
- `apps/web/`: la app (`src/app/` solo rutas y pantallas; `src/lib/api/panel/` servicios del panel).
- `packages/core/`: dominio, backend tipado, sistema de diseño.
- `supabase/migrations/`: 35 migraciones versionadas. Una migración aplicada no se edita.
- `supabase/tests/`: entorno stub, pruebas SQL y dos pruebas de concurrencia.
- `docs/`: estado, arquitectura, diseño, privacidad y presupuesto.

## Configuración
Copiar `.env.example` a `.env`. Las variables `NEXT_PUBLIC_*` van al cliente; los secretos (service role, SMTP, token de avisos) van solo al servidor.

## Comandos
```bash
npm install
npm run lint                            # core y web
npm run typecheck                       # tipos de core y web
npm test                                # pruebas de dominio (packages/core)
npm run build                           # compila apps/web
npm run e2e -w @tuki/web                # e2e y CSP con Playwright (build de producción) contra una PostgreSQL real con las migraciones (apps/web/e2e/supabase-pg.mjs; necesita PGHOST/PGPORT/PGUSER/PGPASSWORD y psql)
```

Base de datos (PostgreSQL 17, base vacía). La CI hace lo mismo:
```bash
psql -v ON_ERROR_STOP=1 -f supabase/tests/entorno_local.sql
for f in supabase/migrations/*.sql; do psql -v ON_ERROR_STOP=1 -q -f "$f"; done
for t in reservas fase_1_1 acceso_dni fase_2_producto clave_dni cuentas_dni_servidor ciudades_paises turnos_fijos limpieza_datos_prueba; do
  psql -v ON_ERROR_STOP=1 -f "supabase/tests/$t.sql"
done
bash supabase/tests/concurrencia_hold.sh localhost 5432 postgres postgres
bash supabase/tests/concurrencia_torneo.sh localhost 5432 postgres postgres
```

Tipos de la base (regenerar tras cada migración; la CI compara con el archivo commiteado):
```bash
npx supabase gen types typescript --db-url "postgresql://..." --schema public > packages/core/src/backend/database.types.ts
```

La migración `20261205000000` es destructiva: borra el esquema anterior. No se aplica a un proyecto con datos sin respaldo previo. Ninguna migración se aplica al proyecto remoto sin autorización del dueño.

## Despliegue
`main` despliega producción en Vercel (`tuki-app.com.ar`). No se mergea a `main` sin verificación completa y autorización explícita del dueño.
