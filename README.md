# Tuki

App para vecinos, comercios y prestadores de Rafaela, Santa Fe. Expo + React Native + TypeScript + Expo Router, con salida web para revisión en Chrome.

Todos los comercios, precios y personas son ficticios. Las referencias geográficas son reales (Paseo Roca, Paseo Yrigoyen, Comercial Oeste).

## Correr la revisión en Chrome

```bash
npm install
npm run revision
```

Abrí **http://localhost:8081** en Google Chrome. En pantalla ancha se muestra un teléfono centrado y la herramienta **Revisión** a la derecha. En pantalla angosta, Revisión se abre con el botón flotante.

## Otros comandos

```bash
npm test          # reglas de cena, pedidos, reintegros, reloj y búsqueda
npm run typecheck # TypeScript
npx expo start    # Android e iPhone con Expo Go o build de desarrollo
```

## Estructura

- `src/app/`: rutas (Inicio, Actividad, Ayuda, cena, propuesta, pedido, reclamo).
- `src/domain/`: reglas puras en centavos enteros: totales, cena, pedidos, casos, reloj de Rafaela y búsqueda.
- `src/state/`: estado persistido localmente (`tuki.ops.v1`).
- `src/revision/`: herramienta de revisión (solo web). Notas en `tuki.revision.notas.v1`.
- `src/ui/`: tokens de color y espaciado, familia de íconos SVG propia y componentes compartidos.
