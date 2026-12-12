# Tuki · instrucciones permanentes del proyecto

Estas directivas aplican a toda modificación de Tuki. Ante la duda, priorizá a la persona que usa la app, la seguridad y lo verificado.

## Producto
- Tuki es un SaaS de turnos y reservas: fútbol 5, pádel, tenis y servicios que se reservan por horario. Alcance: solo Argentina (decisión del dueño del 12/12/2026; España y Madrid se quitaron). Las ciudades nacen de la dirección que cada local carga al registrarse (autocompletado con Photon/OpenStreetMap, sin clave) y cada una fija su moneda (ARS) y su zona horaria. El selector de la persona muestra solo ciudades con locales publicados.
- **Una sola app** (`apps/web`) con tres modos previstos: Cliente (`/`), Equipo del local (`/local`) y Administración de la plataforma (`/admin`). Hoy solo existe una pantalla provisoria; los modos se construyen en la Fase 2. Lógica compartida en `packages/core`.
- Por ahora solo web: Safari en iPhone, Chrome en Android y navegador en computadora.
- Español argentino con voseo, sin forzar coloquialismos. Textos breves, humanos y específicos. Nada de frases comerciales vacías.
- Los datos de ejemplo (locales, personas, precios) son ficticios. Las referencias geográficas reales de Rafaela se usan solo como ubicación.

## Principios innegociables
1. **Funcionalidad real, cero simulaciones que parezcan reales.** Cada botón hace algo, cada formulario persiste y cada confirmación refleja un hecho del servidor. Si falta una integración externa (pagos, email, push), se documenta el bloqueo y la UI lo dice con honestidad.
2. **Mobile first real.** Android e iOS primero, después tablets, web móvil y escritorio. No es una web comprimida: safe areas, teclado, botón atrás, escalado de fuente y lectores de pantalla.
3. **Que no parezca hecha con IA.** Prohibido por defecto: degradados violetas, glassmorphism, tarjetas dentro de tarjetas, radios exagerados, sombras artificiales, neón, emojis como iconos, badges en exceso, estética de landing o de dashboard genérico. La sofisticación viene de la precisión: tipografía, ritmo, contraste y jerarquía.
4. **Seguridad.** No confiar en el cliente: precios, seña, totales, disponibilidad, estados y permisos se validan en el servidor con funciones `security definer` y RLS. Nunca exponer claves privadas: la clave publicable es la única que va al cliente. Nunca desactivar protecciones para resolver errores. Nada destructivo sin respaldo y autorización.
5. **Accesibilidad.** WCAG 2.2 AA en web, objetivos táctiles de al menos 48 px, foco visible, etiquetas accesibles, no comunicar solo con color y respetar movimiento reducido.
6. **Rendimiento.** Pensar en teléfonos económicos y redes inestables. Medir, no inventar métricas.

## Stack y comandos
- Next.js (App Router) + TypeScript + Tailwind CSS, monorepo con npm workspaces. Antes de tocar APIs de Next.js, consultar la doc de la versión instalada (`apps/web/node_modules/next/dist/docs/` si existe, o docs.nextjs.org).
- Instalar dependencias con `npm install` desde la raíz.
- Rutas en `apps/web/src/app/` (solo rutas y pantallas). La lógica va en `packages/core`.
- Backend: Supabase (proyecto "Tuki", PostgreSQL 17). Migraciones versionadas en `supabase/migrations/`. Toda escritura de clientes pasa por funciones RPC; las tablas tienen RLS.
- Comandos:
  - `npm run typecheck`
  - `npm test` (dominio, en `packages/core`)
  - `npm run build` en la raíz (compila `apps/web`)
  - Pruebas SQL: `psql -v ON_ERROR_STOP=1` sobre `supabase/tests/entorno_local.sql`, las migraciones en orden y `supabase/tests/reservas.sql`, `supabase/tests/fase_1_1.sql`. Concurrencia: `supabase/tests/concurrencia_hold.sh`.
- Tipos de la base: `packages/core/src/backend/database.types.ts`. Regenerar después de cada migración con `npx supabase gen types typescript --db-url <base> --schema public`. La CI verifica que coincidan.

## Base de datos
- Una migración aplicada no se edita. Los cambios van en una migración nueva.
- Ninguna migración se aplica al proyecto remoto sin **autorización explícita del dueño**.
- Las RPC de escritura son `security definer` con `search_path` vacío. Los helpers internos viven en el esquema `privado`.
- Dinero en centavos (`bigint`). Horarios en minutos desde medianoche (0..1440). Zona horaria por ciudad, en `cities.zona_horaria` (todas `America/Argentina/Buenos_Aires`). Moneda por ciudad, en `cities.moneda` (solo ARS).
- Las restricciones de solapamiento (`EXCLUDE`) son la fuente de verdad contra dobles reservas. No se reemplazan por validaciones del cliente.

## Diseño
- Sistema de diseño en `packages/core/src/ui/` (tokens en `tokens.ts`, tema claro y oscuro en `tema.tsx`). Colores de marca: azul marino `#002D69` y amarillo `#FFE374`. Tipografía Figtree.
- Grilla de 4/8 px. Máximo 4 tamaños tipográficos por pantalla.
- Estados completos en cada control: default, pressed, focus, disabled, loading, error y success.
- Íconos Lucide, centralizados en `Icon.tsx`. Sin emojis como iconografía.
- Diseñar también vacío, sin resultados, carga, error, sin conexión, sesión vencida, permisos negados y reintentos.

## Calidad y verificación
- Ciclo: comprender → investigar → diseñar → implementar → probar → inspeccionar → criticar → corregir → documentar.
- No declarar terminado algo que no se probó. Pegar la salida real de los comandos en los informes.
- No modificar tests para ocultar problemas. Reportar resultados reales, incluidos fallos y bloqueos.
- Auditoría visual con capturas en los anchos 320 a 2560 cuando exista la UI. Pruebas nativas con emulador o simulador cuando existan; si no, decirlo.

## Git y autonomía
- Trabajar en la rama asignada. Commits con atribución del proyecto.
- **Merge a `main` solo con todo verificado y con autorización explícita del dueño para ese cambio.** `main` despliega producción en Vercel.
- No crear PR sin solicitud explícita.
- Decidir de forma autónoma lo técnico y reversible. Pedir autorización para pérdida de datos, costos, publicación en producción, credenciales o cambios en el proyecto remoto.

## Documentación
- `docs/ESTADO.md`: estado por plataforma, migraciones, pendientes, resultados de pruebas y bloqueos. Se actualiza en cada cambio relevante.
- `docs/ARQUITECTURA.md`: stack, carpetas, modelo de datos y reglas que garantiza el servidor.
- `docs/DISENO.md`: dirección de arte y sistema de diseño.
- `docs/PRIVACIDAD.md` y `docs/FREE_TIER_BUDGET.md`: borradores con los datos pendientes marcados como [COMPLETAR] o "sin medir".
- Skills del proyecto en `.claude/skills/`. Los de terceros están fijados en `skills-lock.json` y no se editan.
