# Checklist de 250 requisitos

**Fuente:** `docs/FEATURE_MATRIX.md` y `packages/core/src/config/requisitos.ts`. Es una **reconstrucción** hecha a partir de la directiva V11 y del estado real del código: el catálogo original con sus textos no se encontró en el repositorio, el historial ni la documentación accesible. No se inventaron requisitos adicionales.

| Estado | Cantidad | Criterio |
|---|---|---|
| IMPLEMENTED | 79 | Código y backend en el repo, probado al menos en web emulada. |
| IN_PROGRESS | 38 | Implementado en parte (falta UI, backend o una prueba real; por ejemplo, login con email sin probar con un correo real). |
| NOT_STARTED | 121 | Sin implementar. |
| BLOCKED | 12 | Requieren proveedor pago, credenciales o app nativa: Mercado Pago, push, seguros, facturación, GPS en segundo plano. |
| VERIFIED | 0 | Ninguno: no hubo pruebas en dispositivos reales. |
| DEFECTUOSO | 0 conocidos | Las pruebas e2e y de dominio pasan. |

Esta noche no cambió el estado de ningún requisito: el trabajo fue de calidad interna, rendimiento y documentación. La tabla completa por requisito está en `docs/FEATURE_MATRIX.md`.
