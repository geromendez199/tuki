---
name: tuki-hora-apertura-formato
description: Usar al tocar textos de horarios de apertura o cierre (proximaApertura, textoHorario, estaAbierto) en packages/core/src/domain/clock.ts. Asegura el formato HH:MM con cero adelante.
---
# Formato de hora de apertura (local)

**Origen:** local. **Aplica a:** `packages/core/src/domain/clock.ts` → `proximaApertura`; se muestra en `carrito.tsx`, `local/[id].tsx` y `TarjetaComercio.tsx`.

## Procedimiento
1. Toda hora mostrada usa `pad` en horas y minutos ("00:00", no "0:00").
2. Probar con `npm test` (archivo `packages/core/src/domain/clock.test.ts`): medianoche y una hora de tarde.
3. Revisar que la zona horaria sea la de Rafaela (UTC-3) en las pruebas.

## Criterio de aceptación
- `npm test` pasa con 102 pruebas (incluidas las dos de `clock.test.ts`).
- Antes del cambio, la captura del carrito cerrado mostraba "Abre mañana a las 0:00" (observado).
