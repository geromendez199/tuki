# Refactorización

## Esta noche
- Quitado el import de `React` en los archivos donde el runtime automático de JSX no lo necesita. Se mantiene donde se usa `React.ReactNode`, `React.Children`, etc.
- Eliminado código sin referencias (ver `CODE_QUALITY.md`).
- `COLUMNAS_CATALOGO` centraliza las columnas del catálogo en `packages/core/src/backend/api.ts`.

## Ya hecho en sesiones previas (contexto)
- App única: `apps/comercio` integrada en `/comercio`.
- `FormularioDeAlta`, `SelectorBarrio`, `TarjetaComercio`, `TarjetaProducto` y `PieLegal` como componentes compartidos en `packages/core/src/ui`.
- Lógica pura con pruebas en `packages/core/src/domain` (barrios, reparto, repetir, totales, horario).

## Candidatos detectados (no tocados por riesgo/beneficio)
- `apps/vecino/src/app/local/[id].tsx` (~350 líneas): se podría extraer `InfoLocal` y `Accion` a `packages/core/src/ui`. Funciona y está probado; separarlo no cambia el comportamiento.
- `packages/core/src/backend/api.ts` (más de 700 líneas): conviene dividirlo por dominio (catálogo, pedidos, casos, reparto, cuenta) en una sesión con pruebas de contrato.
