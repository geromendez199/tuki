---
name: tuki-pedido-simulado-e2e
description: Usar al escribir pruebas de punta a punta que tocan pedidos, carrito o catálogo de Tuki sin tocar la base real. Simula Supabase con page.route y nunca cobra ni escribe.
---
# Pedidos simulados en pruebas e2e (local)

**Origen:** local. **Aplica a:** `apps/vecino/e2e/compra.mjs`; sesión de prueba en `localStorage` con la clave `sb-<ref>-auth-token`.

## Procedimiento
1. Interceptar `**/*.supabase.co/**`: responder `auth/v1/user`, `rest/v1/rpc/*` (`config_pedido`, `mis_roles`, `crear_pedido`) y `rest/v1/locales`, `rest/v1/pedidos`.
2. `rest/v1/pedidos` debe devolver objeto cuando el header pide `vnd.pgrst.object` (la app usa `maybeSingle`).
3. Registrar las llamadas a `crear_pedido` para contar envíos.
4. No usar credenciales reales ni datos de clientes; el usuario de prueba es `prueba@ejemplo.test`.

## Criterio de aceptación
- La prueba corre sin conexión a Supabase real y no crea filas (verificable: no aparecen pedidos nuevos).
- El contador de `crear_pedido` coincide con lo esperado.
