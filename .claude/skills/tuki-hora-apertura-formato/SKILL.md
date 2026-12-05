---
name: tuki-hora-apertura-formato
description: Usar al tocar horarios de operación o de turnos (aMinutos, aHorario, formatHora, hoyRafaela) en packages/core/src/domain/clock.ts. Asegura el formato HH:MM con cero adelante, la medianoche 00:00 y el cierre 24:00 en hora de Rafaela (UTC-3).
---
# Formato de hora de turnos (Rafaela)

**Origen:** local. **Aplica a:** `packages/core/src/domain/clock.ts`. Los horarios de operación se guardan como minutos desde medianoche (0..1440) en `operating_hours`; la conversión a texto ocurre solo acá.

## Procedimiento
1. Horas en texto con `formatHora` / `aHorario` ("00:00", no "0:00"). El fin de día es "24:00" (1440), no "00:00".
2. Entradas de usuario con `aMinutos` ("HH:MM" → minutos). Rechaza valores fuera de rango.
3. Días y fechas de referencia con `hoyRafaela` y `sumarDias`, nunca con la zona del dispositivo.
4. Probar con `npm test` (`packages/core/src/domain/clock.test.ts`): medianoche, fin de día y un horario de tarde.

## Criterio de aceptación
- `npm test` pasa en `packages/core` y cubre medianoche (`00:00`), fin de día (`24:00`) y una hora de tarde.
- Una fecha del servidor (timestamptz) se muestra en Rafaela aunque el dispositivo esté en otra zona.
