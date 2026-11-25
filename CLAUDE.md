# TukiApp · instrucciones permanentes del proyecto

Estas directivas aplican a toda modificación de TukiApp. Resumen fiel de la directiva "World-class product engineering" del fundador; ante la duda, priorizá al usuario real, la seguridad y la funcionalidad verificada.

## Producto
- Tuki conecta vecinos de Rafaela (Santa Fe, Argentina) con comercios, prestadores y lugares de la ciudad. **Una sola app** (`apps/vecino`) con cuatro modos: Cliente (`/`), Repartidor (`/repartidor`), Comercio (`/comercio`) y Administración (`/admin`, desde celular o computadora). Lógica compartida en `packages/core`. Por ahora solo web: Safari en iPhone, Chrome en Android y celular o computadora para la administración.
- Español argentino natural y voseo, sin forzar coloquialismos. Textos breves, humanos y específicos; nada de frases comerciales vacías.

## Principios innegociables
1. **Funcionalidad real, cero simulaciones que parezcan reales.** Cada botón hace algo, cada formulario persiste, cada confirmación refleja un hecho del servidor. Si falta una integración externa (pagos, email, push), se documenta el bloqueo y la UI lo dice con honestidad; nunca se finge.
2. **Mobile first real.** Android e iOS primero, después tablets, web móvil y escritorio. No es una web comprimida: safe areas, gestos, teclado, botón atrás, Dynamic Type/escalado de fuente, TalkBack/VoiceOver.
3. **Que no parezca hecha con IA.** Prohibido por defecto: degradados violetas, glassmorphism, tarjetas dentro de tarjetas, radios exagerados, sombras artificiales, neón, emojis como iconos, badges en exceso, estética de landing o dashboard genérico. La sofisticación viene de la precisión: tipografía, ritmo, contraste y jerarquía.
4. **Seguridad.** No confiar en el cliente: precios, totales, stock, estados y permisos se validan en el servidor (funciones `security definer` + RLS). Nunca exponer claves privadas; la clave publicable es la única que va en el cliente. Sesiones en almacenamiento seguro del sistema en nativo. Nunca desactivar protecciones para resolver errores. Nada destructivo sin respaldo y autorización.
5. **Accesibilidad.** WCAG 2.2 AA en web, objetivos táctiles ≥ 48 px, foco visible, etiquetas accesibles, no comunicar solo con color, respetar movimiento reducido.
6. **Rendimiento.** Pensar en teléfonos económicos y redes inestables. Medir, no inventar métricas.

## Stack y comandos
- Expo SDK 58 + Expo Router + React Native Web, monorepo npm workspaces. Antes de tocar APIs de Expo, leer la doc versionada (`https://docs.expo.dev/versions/v58.0.0/`) o `https://docs.expo.dev/llms.txt`; no confiar en la memoria.
- Instalar dependencias de Expo con `npx expo install` dentro de la app. Rutas en `apps/*/src/app/` (solo pantallas); el resto fuera de `src/app`.
- Backend: Supabase (proyecto `Tuki`). Migraciones versionadas en `supabase/migrations/`. Toda escritura de clientes pasa por funciones RPC; las tablas tienen RLS.
- Comandos: `npm test` (dominio), `npm run typecheck`, `npx expo-doctor` en cada app, `npx expo export --platform android|web` para verificar bundles.

## Diseño
- Design system en `packages/core/src/ui/` (tokens en `tokens.ts`, tema claro/oscuro en `tema.tsx`). Colores de marca del logo: azul marino `#002D69` y amarillo `#FFE374`. Grilla de 4/8 px, máximo 4 tamaños tipográficos por pantalla, estados completos (default, pressed, focus, disabled, loading, error, success).
- Iconos Lucide, centralizados en `Icon.tsx`. Sin emojis como iconografía.
- Diseñar también vacío, sin resultados, carga, error, sin conexión, sesión vencida, permisos negados y reintentos.

## Calidad y verificación
- Ciclo: comprender → investigar → diseñar → implementar → probar → inspeccionar → criticar → corregir → documentar.
- No declarar terminado algo que no se probó. Auditoría visual con Playwright/capturas en los anchos 320–2560; pruebas nativas con emulador/simulador cuando existan (si no hay, decirlo).
- No modificar tests para ocultar problemas. Reportar resultados reales, incluidos fallos y bloqueos.

## Autonomía y documentación
- **Git:** trabajar en la rama asignada y, al terminar cada cambio verificado, mergear a `main` y pushear siempre (lo pidió el dueño: Vercel despliega `main` en producción).
- Decidir de forma autónoma lo técnico y reversible; pedir autorización para pérdida de datos, costos, publicación en producción, credenciales o cambios sensibles.
- Mantener al día `docs/ESTADO.md` (estado por plataforma, pendientes, resultados de pruebas, bloqueos), `docs/ARQUITECTURA.md` y `docs/DISENO.md`.
- Skills del proyecto en `.claude/skills/`: `mobile-app-ui-design`, `react-native-architecture`, `app-store-screenshots`, `algorithmic-art` (portadas "Cuadras") y `motor-de-contenido-ecommerce` (plan en `docs/CONTENIDO.md`). Cuando una skill contradice estas directivas (por ejemplo, glassmorphism o emojis), mandan estas directivas.
