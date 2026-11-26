---
name: tuki-recorrido-compra-iphone
description: Usar para verificar la compra completa de Tuki en tamaño iPhone (local, plato, carrito, envío, confirmación) antes de cambiar la interfaz de compra, el carrito o el checkout.
---
# Recorrido de compra en iPhone (local)

**Origen:** local. **Aplica a:** `apps/vecino/e2e/compra.mjs` (`npm run e2e:compra`), rutas `/local/:id`, `/carrito`, `/pedido/:id`.

## Procedimiento
1. `npm run build:web` y servir `apps/vecino/dist` en `BASE` (por defecto `http://localhost:8103`).
2. `npm run e2e:compra`: usa `devices['iPhone 13']` de Playwright, backend simulado con `page.route` (no escribe en Supabase).
3. Revisar el resultado: cada prueba queda en OK o FALLA; el proceso termina con código distinto de cero si algo falla.

## Alcance honesto
- Es emulación de tamaño móvil en Chromium. No es Safari real ni WebKit en dispositivo.
- No cubre pagos: Tuki cobra solo en efectivo y no hay proveedor de pago de prueba integrado.

## Criterio de aceptación
- 9/9 pruebas OK con la versión actual.
- Con la versión anterior del carrito, 7/9 (fallan el aviso de envío y el doble envío).
