# Calidad de código

| Objetivo | Estado | Evidencia |
|---|---|---|
| Errores de TypeScript | 0 | `npm run typecheck` con `strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`. |
| Imports y variables sin uso | 0 | Garantizado por el compilador desde esta noche. |
| `any`, `@ts-ignore`, `@ts-nocheck` | 0 | Búsqueda en `packages/core/src` y `apps/vecino/src`. |
| `console.log` / `console.debug` | 0 | Misma búsqueda. |
| Código muerto confirmado | Eliminado | `Divisor`, `sumarMinutos`, `horaDe`, alias `ZONAS`. |
| Archivos sin importar | 0 | `almacenSesion.native.ts` aparece sin import directo pero Metro lo resuelve por plataforma. |
| ESLint | No configurado | Pendiente (ver `NEXT_STEPS.md`). |
| Errores de consola en la app | 0 | e2e 17/17 registra `pageerror`. |

## Dependencias revisadas
Sin import directo pero **necesarias** (no se eliminan): `react-dom` y `react-native-web` (web), `react-native-screens`, `expo-linking`, `expo-constants` y `expo-system-ui` (Expo Router y configuración nativa), `expo-dev-client` (builds de desarrollo). `react-native-get-random-values` no se importa en ningún archivo: candidata a eliminar cuando se retome la app nativa, verificando antes el build de Android.
