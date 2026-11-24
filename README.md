# Tuki

Monorepo de Tuki para Rafaela, Santa Fe. Todos los comercios, precios y personas son ficticios; las referencias geográficas son reales (Paseo Roca, Paseo Yrigoyen, Comercial Oeste).

## Estructura

- `apps/vecino`: app para vecinos (Expo, Expo Router). Incluye la herramienta Revisión, solo web.
- `apps/comercio`: Tuki Comercio, cola de pedidos del local y reclamos (Expo, Expo Router).
- `packages/core`: dominio compartido (totales, cena, pedidos, reclamos, reloj de Rafaela), estado persistido, componentes e íconos Lucide.
- `supabase/migrations`: modelo base de operaciones en Postgres (RLS activado, sin políticas todavía).

## Android primero

```bash
npm install
npm run vecino:android     # app de vecinos en un emulador o dispositivo Android
npm run comercio:android   # Tuki Comercio
```

Requiere Android Studio con un emulador o un teléfono con depuración USB. Para iPhone: `npm run vecino -- --ios`.

## Revisión en Chrome (vecino)

```bash
npm run vecino:revision
```

Abrí http://localhost:8081. En pantalla ancha se centra un teléfono y Revisión queda a la derecha.

## Otros comandos

```bash
npm test          # pruebas de dominio (packages/core)
npm run typecheck # TypeScript en los tres paquetes
```
