# Estado de Tuki (turnos y reservas)

Última actualización: 05/12/2026. Rama de trabajo: `claude/tuki-saas-booking-pivot-1yn0bm`.

Tuki pasó de delivery a un SaaS de turnos y reservas para Rafaela (fútbol 5/7, pádel, tenis, básquet, lavadero de autos, servicios por horario). Esta entrega es la **Fase 1**: base de datos, lógica de dominio y estructura de carpetas. La interfaz de reservas es la Fase 2.

## Resultados de verificación

| Qué | Cómo | Resultado |
|---|---|---|
| Tipos (core + vecino) | `npm run typecheck` | Sin errores |
| Pruebas de dominio | `npm test` en `packages/core` | 23/23 pasan |
| Salud de la app Expo | `npx expo-doctor` en `apps/vecino` | 20/20 checks |
| Bundle web | `npx expo export --platform web` en `apps/vecino` | Exporta sin errores |
| Esquema y RPC | Postgres 16 local, base vacía, `entorno_local.sql` + 3 migraciones + `reservas.sql` | "todas las pruebas pasaron" |
| Limpieza de delivery | Base sintética con objetos de delivery | Elimina tablas, enums, vistas y funciones de delivery; conserva `pg_trgm` y `pgcrypto` |

El job `base-datos` de `.github/workflows/ci.yml` repite la secuencia SQL sobre Postgres 16 en cada push.

**No verificado:** ejecución en Android, iOS o navegador real (no hay emulador, simulador ni Playwright en esta entrega), y la UI de reservas, que todavía no existe.

## Por plataforma

- **Web (Safari iPhone, Chrome Android, escritorio):** la app muestra una pantalla provisoria "Turnos en Rafaela". Bundle web compila.
- **Android / iOS nativo:** sin probar en dispositivo.
- **Administración (`/admin`):** eliminada con el módulo de delivery. Se rehace en la Fase 2.

## Base de datos

- Migraciones nuevas: `20261205000000_pivot_reservas_limpieza.sql` (destructiva), `20261205010000_reservas_esquema.sql`, `20261205020000_reservas_funciones.sql`.
- Pruebas SQL por rol: `supabase/tests/reservas.sql`.
- Anti-solapamiento por `EXCLUDE USING gist`: reservas por recurso (estados activos), horarios por recurso y turnos fijos.

## Bloqueos (necesitan acción fuera del código)

| Bloqueo | Efecto | Qué hace falta |
|---|---|---|
| Migración de limpieza no aplicada al proyecto Supabase "Tuki" | El remoto sigue con el esquema de delivery | `pg_dump` completo y autorización explícita del dueño antes de aplicarla |
| Pagos de seña (Mercado Pago) | Las reservas nacen en `pending_payment` y vencen a los 15 min; no hay cobro | Token en Vault o Edge Function; hasta entonces la UI debe decir que la seña no se cobra en línea |
| pg_cron, pg_net y PostGIS | No se pudieron verificar localmente | Confirmar en el proyecto remoto. `expirar_reservas_pendientes` no tiene grant: lo llama el cron |
| Textos legales | No redactados | Los redacta el dueño |
| Buckets de storage viejos (`documentos_comercio`, `perfil`) | Quedan sin limpiar | Decisión del dueño sobre datos existentes |

## Pendientes

- Fase 2: UI de reservas (grilla de disponibilidad, reserva, consulta por código, panel del comercio, caja, turnos fijos).
- `CLAUDE.md` y `PROMPT_TUKI.md` todavía describen delivery.
- Skills restantes con descripciones de "marketplace de pedidos y delivery" (los flujos específicos ya se eliminaron).
- Revisar `docs/PRIVACIDAD.md` y `docs/FREE_TIER_BUDGET.md`.
- `docs/CONTENIDO.md` (motor de contenido e-commerce) se conserva porque `CLAUDE.md` lo referencia; revisar si aplica.
- Las migraciones anteriores del repo no se tocaron. Un proyecto nuevo que aplique todas en orden ejecuta primero el esquema viejo y luego la limpieza.

## Decisiones tomadas

- Stack Expo se mantuvo (el pedido original mencionaba Next.js y Tailwind, pero el repo es Expo SDK 58 + Expo Router + Supabase).
- `venue_payment_accounts` es tabla separada de `venues` para que el RLS proteja datos bancarios.
- Dinero en centavos `bigint`; minutos desde medianoche (0..1440) para horarios.
- Zona horaria fija: `America/Argentina/Buenos_Aires` (UTC-3, sin horario de verano).
- No se mergeó a `main` ni se abrió PR: `main` despliega producción en Vercel y el dueño no lo autorizó en esta entrega.
