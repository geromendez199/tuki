---
name: tuki-doble-toque-confirmar
description: Usar al tocar, revisar o probar el botón "Confirmar pedido" del carrito de Tuki (apps/vecino/src/app/carrito.tsx). Evita que un doble toque cree dos pedidos.
---
# Doble toque en Confirmar pedido (local)

**Origen:** local. **Aplica a:** `apps/vecino/src/app/carrito.tsx` → `confirmar()` y el botón `testID="confirmar-pedido"`.

## Procedimiento
1. Leer `confirmar()`: debe tener una guarda síncrona (`useRef`) además de `crear.isPending`, porque React no re-renderiza entre dos toques del mismo tick.
2. Liberar la guarda solo en `onError`; en `onSuccess` se navega a `/pedido/:id`.
3. Probar con `npm run e2e:compra`: el paso "doble toque" dispara dos `click()` en el mismo tick y cuenta las llamadas a `crear_pedido`.
4. El servidor ya deduplica por `p_intento_id`; la prueba de cliente controla que no se envíen dos llamadas.

## Criterio de aceptación
- `e2e/compra.mjs` → "doble toque: se envía un solo pedido (envíos=1)".
- Con la versión anterior del archivo, la misma prueba falla con `envíos=2` (verificado).
