# Informe nocturno — rama `nightly/full-app-perfection`

**Estado:** rama lista para revisar. No se fusionó a `main` ni se tocó producción. Typecheck estricto sin errores, 33 pruebas de dominio y 17 pruebas de humo por modo en verde.

## Resumen ejecutivo
- **Código:** se eliminó código muerto confirmado y todos los imports sin uso; el typecheck ahora falla si aparecen locales o parámetros sin usar.
- **Rendimiento e infraestructura:** catálogo con columnas explícitas, caché inmutable de un año para JS y fuentes con hash, `preconnect` a Supabase y meta description. SEO de Lighthouse pasó de 82 a 91.
- **Calidad verificada:** axe (WCAG 2.2 AA) sin violaciones en 13 rutas; Lighthouse accesibilidad 100.
- **Costos:** con 100 usuarios y 10 locales, el egress estimado de Supabase ronda el 7% del límite gratuito (ver `INFRASTRUCTURE_COSTS.md`). El bloqueo real no es técnico: Vercel Hobby no permite uso comercial.

## Commits (sobre `main` al iniciar)
| Commit | Tipo | Qué hace |
|---|---|---|
| a78aa9e | Clean code | Elimina `Divisor`, `sumarMinutos`, `horaDe`, alias `ZONAS` e imports sin uso; activa `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`. |
| 133d334 | Rendimiento | Catálogo con columnas explícitas; meta description y preconnect en el HTML. |
| fd708de | Vercel | Caché inmutable para `/_expo/static` y `/assets`. |
| (este) | Documentación | Informes `docs/nightly/`. |

## Qué se probó (con evidencia)
- `npm run typecheck`: 0 errores (con reglas nuevas más estrictas).
- `npm test`: 33/33.
- `npm run e2e` sobre el build: 17/17 (cliente iPhone y Android, bienvenida, enlace directo, repartidor, comercio, admin en iPhone y PC, sin overflow ni errores de JS).
- axe-core: 0 violaciones en 13 rutas. Lighthouse: ver `PERFORMANCE.md`.

## Qué no se pudo hacer
- **knip** (análisis automático de código muerto): la ejecución fue denegada por los permisos de esta sesión. Se reemplazó por un análisis propio con `tsc --noUnusedLocals` y búsqueda de referencias.
- **ESLint:** el repo no tiene configuración; agregarla es una decisión de estilo pendiente (ver `NEXT_STEPS.md`).
- **Safari real (WebKit):** no disponible en este entorno.
- **Catálogo original de 250 requisitos:** no existe en el repo ni en las conversaciones accesibles; se usa la matriz reconstruida (ver `CHECKLIST_250.md`).

## Cómo revertir
Cada commit es independiente: `git revert <hash>`. Para descartar todo, no fusionar la rama.
