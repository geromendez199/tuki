---
name: tuki-sql-revertida-verificacion
description: Usar al cambiar funciones RPC, políticas RLS o disparadores de Supabase de Tuki. Prueba el comportamiento en la base real dentro de una transacción que se revierte con un RAISE que devuelve el registro.
---
# Verificación SQL revertida (local)

**Origen:** local. **Aplica a:** migraciones en `supabase/migrations/` (por ejemplo `20261125260000_codigo_entrega.sql`, `20261125290000_comercio_portal.sql`, `20261125320000_equipo_comercio.sql`).

## Procedimiento
1. Escribir un bloque `do $$ ... $$` que use `set_config('request.jwt.claims', ...)` para cambiar de persona y `set_config('role', ...)` cuando haga falta.
2. Probar casos válidos e inválidos y registrar cada resultado en una variable `log`.
3. Cerrar con `raise exception E'RESULTADO\n%', log;` para que la transacción se revierta y el resultado quede visible.
4. No usar `delete` ni `drop`; si hay que revertir datos, usar el mismo bloque.

## Criterio de aceptación
- Todos los casos inválidos devuelven el error esperado; los válidos cambian el estado esperado.
- Evidencia registrada en `docs/ESTADO.md` (secciones de código de entrega, comercio, cupones y equipo).
