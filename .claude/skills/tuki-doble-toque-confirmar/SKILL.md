---
name: tuki-doble-toque-confirmar
description: Usar al tocar, revisar o probar el botón "Confirmar reserva" de la pantalla de confirmación de Tuki (se crea en la Fase 2; todavía no existe en el repo). Evita que un doble toque cree dos reservas.
---
# Doble toque en Confirmar reserva (local)

**Origen:** local. **Aplica a:** la pantalla de confirmación de la reserva (Fase 2) → `confirmar()` y el botón `testID="confirmar-reserva"`. La protección real contra dobles reservas es el servidor: `crear_hold` y la restricción EXCLUDE; el botón solo evita pedirlas dos veces.

## Procedimiento
1. Leer `confirmar()`: debe tener una guarda síncrona (`useRef`) además de `crear.isPending`, porque React no re-renderiza entre dos toques del mismo tick.
2. Liberar la guarda solo en `onError`; en `onSuccess` se navega a `/reserva/:id`.
3. Probar con `npm run e2e:compra`: el paso "doble toque" dispara dos `click()` en el mismo tick y cuenta las llamadas a `crear_reserva`.
4. El servidor ya deduplica por `p_intento_id`; la prueba de cliente controla que no se envíen dos llamadas.

## Criterio de aceptación
- `e2e/compra.mjs` → "doble toque: se envía un solo reserva (envíos=1)".
- Con la versión anterior del archivo, la misma prueba falla con `envíos=2` (verificado).
