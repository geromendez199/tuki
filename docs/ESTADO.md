# Estado de TukiApp

Última actualización: 24/11/2026. Rama de trabajo: `claude/dreamy-fermi-mlfaj3`.

## Bloqueos externos (necesitan una acción fuera del código)

| Bloqueo | Efecto | Qué hacer |
|---|---|---|
| ~~Sesiones anónimas desactivadas en Supabase~~ | **Resuelto 24/11:** activado por el dueño y verificado con una llamada real a `auth/v1/signup`. | — |
| Email sin SMTP propio | El servicio de email por defecto de Supabase solo envía a miembros del equipo: no sirve para cuentas reales de vecinos o comercios. | Configurar SMTP (Resend, SES, etc.) antes de sumar login con email. |
| Sin proveedor de pagos | El único medio es **efectivo al recibir o retirar**, que es real. No hay tarjeta ni Mercado Pago. | Elegir proveedor y definir quién cobra (ver decisiones del piloto). |
| Sin cuentas de Apple Developer / Google Play | No hay builds firmadas ni distribución. | Crear cuentas, configurar EAS (`eas build`) con las credenciales del dueño. |
| Proxy del entorno de desarrollo sin WebSocket | El tiempo real de Supabase no se pudo probar desde el contenedor (en dispositivos y en Vercel funciona por WebSocket normal). | Probar en un dispositivo o navegador fuera del contenedor. |
| Vercel con protección SSO | Los deploys de rama piden iniciar sesión en Vercel con el equipo `tuki18`. | Decidir si la revisión se comparte con personas fuera del equipo. |

## Qué está hecho y verificado

- **Retiro por defecto.** En Administración → Comercios → Entrega, la cuenta del superadministrador principal puede habilitar el envío propio de un local. Hace falta cobertura configurada. Los pedidos de envío propio los gestiona el comercio. El alta de repartidores de Tuki está pausada.

- **Marketplace web (26/11).** Inicio destaca seis rubros con recuentos del catálogo y permite explorar la taxonomía completa. Farmacias, Joyerías y Deportes ya tienen filtros y estados vacíos. Los primeros comercios visibles corresponden a Comidas y Mascotas.

- **Compra web (26/11).** Inicio abre el catálogo de Rafaela con dirección predeterminada, acceso al carrito, precio de envío y filtro por comercios abiertos. La búsqueda abre la ficha del producto. La prueba de compra simula recarga, vuelta atrás, stock agotado, corte de red y reintento con el mismo identificador.


- **Rubros (24/11):** taxonomía completa de 14 categorías y 75 subcategorías (`packages/core/src/domain/rubros.ts`), espejo en la tabla `public.rubros` con claves foráneas desde `locales.rubro` y `solicitudes_alta.rubro` (migración `20261124080000_rubros.sql`, aplicada). Las pruebas de backoffice (16/16) pasan con el nuevo catálogo. El alta de comercio elige categoría y después subcategoría, con ejemplos.

- **Primer restaurante real: Tu Forma (25/11).** Local `loc-tu-forma` con 61 productos del catálogo entregado por el local (pizzas, box, individuales, combos y pastas). Los 20 productos sin rendimiento (tartas, crema, ravioles, sorrentinos, raviolones) están en la carta con **porciones = 0**: no aparecen en la cena para varios (`porciones > 0`, con prueba de dominio). La restricción de la base pasó a `porciones >= 0` (migración `20261125000000`). Queda **fuera** "Pizza mitad y mitad" (precio $1, a definir). Local: 81 productos en carta, 61 en cena. Pendiente de confirmar con el local: envío ($2.000 provisorio), demora (30–40 min provisorio), barrio (Centro, tomado por defecto), días de atención (se cargaron todos los días con el horario 09:30–13:30 y 16:30–22:30), marcas vegetarianas, rendimiento de las tartas y pastas rellenas, y la restricción "lunes a jueves" y "20 hs" de los boxes y pizzas, que la app todavía no aplica por producto. Las fotos no se importaron: vienen de un CDN de terceros.

- **Fotos y limpieza de demos (25/11).** Se borraron los 4 negocios demo (Pizzería, Cocina Yrigoyen, Rotisería Oeste y Librería Roca) con sus productos e invitaciones; no tenían pedidos ni personal. Respaldo en `/tmp/claude-0/-home-user-tuki/4385afdf-1eba-51de-b205-13df4910752c/scratchpad/respaldo-negocios-demo.json`. Tu Forma queda como único local. Cada producto tiene `imagen_url` (migración `menu_imagen_url`): 78 de 81 con foto del catálogo entregado. Las fotos apuntan al CDN de PedidosYa: si se caen, hay que subirlas a Supabase Storage. Los tests SQL `operaciones.sql` y `backoffice.sql` usan los locales borrados y necesitan adaptarse a Tu Forma (pendiente).

- **Mapa del local (25/11).** La ficha muestra un mapa con teselas de OpenStreetMap (© OpenStreetMap contributors) y el punto del local; sin coordenadas, sigue la portada generativa. Coordenadas de Tu Forma tomadas del lugar de Google Maps (-31.2455955, -61.4998467), en `locales.lat/lng` (migración `locales_ubicacion`). Enlace "Cómo llegar" a OpenStreetMap. Pendiente: confirmar el punto con el local y, si el tráfico de teselas crece, usar un proveedor con cuota propia.

- **Segundo local: El Yagua Hospital Veterinario (25/11).** Local `loc-el-yagua`, rubro Veterinarias, con 347 productos de la planilla de precios (314 disponibles; 33 sin stock). Logo oficial (`elyagua.com/apple-touch-icon.png`), mapa en Bv. Lehmann 609 (OpenStreetMap), horario lunes a viernes 08:00–20:00 y sábados 08:00–12:00. Pendiente de confirmar: envío ($2.000 provisorio) y demora (30–40 min provisorios), barrio Centro (tomado por defecto). Decisión abierta: 178 productos son medicamentos o antiparasitarios, algunos con receta (antibióticos, cardíacos, antiinflamatorios). Están publicados igual que en su tienda online; confirmar con el local si se venden sin receta en la app. Los productos no tienen porciones, así que no aparecen en la cena para varios. Fotos de producto tomadas de su tienda online (`elyagua.com`, bucket de productos): 345 de 347 con foto; Maxi Adulto y Old Prince Gato Equilibrium quedan sin foto.

- **Turnos (26/11).** Servicios con turno por local (tabla `servicios`) y reservas (`turnos`). Horarios libres calculados desde el horario del local (`turnos_libres`, hora de Rafaela, 30 min de anticipación), reserva validada en servidor con índice único (`reservar_turno`), cancelación con 1 hora de anticipación y máximo 5 turnos activos por persona (`cancelar_turno`). Clientes ven sus turnos; el personal, los de su local. Migración `20261126000000_turnos_servicios`, pruebas `supabase/tests/turnos.sql` (pasan). Pendiente: duración y precio reales de la consulta de El Yagua (cargada como 30 min y precio a consultar), y profesionales múltiples por servicio (hoy un turno por horario y servicio).

### Backend (Supabase, proyecto `Tuki`)
- Tablas: locales, menú, pedidos, líneas, eventos, reclamos, ítems, eventos de reclamo, operadores, miembros de local, invitaciones (solo hash), intentos de canje, solicitudes de alta.
- RLS: el catálogo es público; cada vecino ve solo lo suyo; el personal ve solo su local; Atención ve los reclamos. Funciones auxiliares de permisos en esquema `privado` (no expuesto por la API).
- Escrituras solo por funciones `security definer`: `crear_pedido` (precios y totales del servidor, horario, cobertura, disponibilidad, idempotencia por intento, límite de 10 pedidos por hora), `avanzar_pedido` (máquina de estados con control de doble toque), `abrir_caso`, `tomar_caso`, `aplicar_solucion` (una sola vez, nunca más de lo cobrado), `confirmar_reposicion`, `registrar_reintegro`, `reabrir_caso`, `canjear_invitacion` (límite de 10 intentos por hora), `solicitar_alta` (máximo 3 pendientes), `mis_roles`.
- **28 pruebas SQL** con usuarios impersonados, todas pasan (`supabase/tests/operaciones.sql`): totales $28.000 / $26.000 retiro / $31.000, idempotencia, aislamiento entre vecinos, personal sin acceso a otro local, doble toque, reclamo antes de la entrega, cantidad mayor a la comprada, reintegro único, reapertura, anónimo sin acceso.
- Asesor de seguridad de Supabase: quedan solo avisos esperados (RLS sin políticas en tablas internas a propósito; las 11 RPC públicas son intencionales y validan rol internamente).

### Apps (Expo SDK 58, monorepo)
- `apps/vecino`: inicio con catálogo real y búsqueda, ficha de local con portada generativa, ¿Qué pedimos? (propuestas armadas desde el menú real), carrito con dirección y propina, pedido con progreso e historial, reclamo, caso con reapertura, Actividad y Ayuda.
- `apps/comercio`: vincular con código, cola del local en tiempo real con la acción de cada estado, reclamos del local, Atención (solo operadores), cuenta y alta de comercios contra el servidor.
- Sesión cifrada en Android/iOS (clave AES-256 en SecureStore, sesión cifrada en AsyncStorage); localStorage en web.
- Carrito persistente con identificador de intento estable: reintentar tras un corte no duplica el pedido.

### Pruebas y mediciones (reales)
| Verificación | Resultado |
|---|---|
| TypeScript (core, vecino, comercio) | sin errores |
| Pruebas de dominio (`npm test`) | 18/18 |
| Pruebas SQL del backend | 28/28 |
| `expo-doctor` vecino y comercio | 20/20 |
| Bundle Android (Hermes) vecino / comercio | se genera; vecino 3,7 MB |
| Desborde horizontal en Inicio a 320–2560 px (18 anchos) | 0 px en todos |
| Lighthouse móvil (Inicio, build local) | Performance 39 · Accesibilidad 100 · Buenas prácticas 96 · LCP 11,7 s · CLS 0,01 |
| Lighthouse escritorio (Inicio) | Performance 87 · Accesibilidad 100 · LCP 2,1 s |
| Lighthouse accesibilidad en `/local/loc-roca` y `/cena` | 100 y 100 |
| Bundle web común | 2,75 MB → 528 KB (131 KB gzip) al importar los íconos uno por uno |

### Estado por plataforma
- **Android:** **APK release compilado localmente con Gradle** (BUILD SUCCESSFUL, 995 tareas): `ar.rafaela.tuki` 1.0.0, minSdk 24 (Android 7), targetSdk 36, ABIs arm64-v8a, armeabi-v7a, x86 y x86_64, 100 MB universal (el AAB de Play entrega solo el ABI del teléfono). Firmado con clave de depuración: la firma de producción la hace EAS / Play App Signing. Permisos efectivos: `INTERNET` y `VIBRATE` (se bloquearon los biométricos que agregaba SecureStore). **No se instaló en un dispositivo ni emulador** (sin hardware en este entorno).
- **iOS:** `expo prebuild` genera el proyecto Xcode sin advertencias (iPhone + iPad, tema automático, cifrado exento, manifiesto de privacidad). **No se compiló**: requiere macOS/Xcode o EAS y una cuenta de Apple.
- **Web:** probado en Chrome con datos reales: anchos, modo oscuro, flujo hasta el bloqueo de sesión, accesibilidad. Desplegado en Vercel desde la rama.

## Hecho en esta etapa (backoffice, privacidad, CI)
- **Backoffice en Tuki Comercio (pestaña Atención):** Atención gestiona altas (documentación, verificación, rechazo con motivo) y precios/disponibilidad de todos los locales; el personal edita solo su local. Todo queda en `auditoria_admin`.
- **Borrado de datos a pedido** (vecino, pestaña Ayuda): quita dirección y textos personales, borra la cuenta y conserva pedidos sin datos personales. Bloqueado para personal y Atención (primero hay que desvincularlos).
- **CI** (`.github/workflows/ci.yml`): tipos, pruebas de dominio, `expo-doctor` y bundle web de ambas apps en cada push.
- **Pruebas SQL del backoffice** (`supabase/tests/backoffice.sql`): 16/16 pasan.
- **Verificado con datos reales:** sesión anónima activada, EAS vinculado a los dos proyectos (`c5d3a573…` y `a86c8685…`).
- **No verificado todavía:** la pantalla de Atención y el borrado de datos en navegador o teléfono. Con sesión anónima no hay cuenta de personal que las muestre; hace falta probarlas con un código de invitación real.

## Pendiente, por prioridad
1. Probar el circuito completo real (ya activadas las sesiones anónimas): pedido del vecino → cola del comercio en tiempo real → entrega → reclamo → Atención → reintegro.
2. Probar en un Android de gama baja y en un iPhone (navegación, teclado, márgenes, TalkBack/VoiceOver, texto grande).
3. Performance móvil web: **render estático revertido (25/11).** Dejaba la página en blanco en el iPhone y en Chromium con JS activo: los contenedores de pantalla quedaban en 0 px de alto. Se vuelve a la app de una sola página, que se ve bien (verificado con capturas en iPhone emulado). El LCP queda como antes (~4,5 s móvil). Pendiente: rehacer el render estático solo después de corregir la altura de los contenedores, y verificarlo con capturas, no solo con texto.
4. Notificaciones push para cambios de estado del pedido (expo-notifications + tokens en Supabase).
5. Login con email cuando haya SMTP; vincular la sesión anónima a la cuenta.
6. Capturas para tiendas con la skill `app-store-screenshots`: requiere comercios reales, pantallas reales y aprobación del guion antes de diseñar.
7. Backoffice de catálogo y de solicitudes de alta (hoy se gestionan por SQL).

## Puntaje de calidad (honesto, con evidencia)
| Categoría | Hoy | Evidencia | Qué falta para 98 |
|---|---|---|---|
| Identidad visual | 85 | Paleta del logo, Figtree, marcador amarillo, portadas generativas "Cuadras", sin plantilla genérica | Fotografía real de comercios, ilustración de estados vacíos propia, revisión con un diseñador |
| Originalidad | 85 | Portadas por local, propuestas de cena con presupuesto, lenguaje local | Más rasgos propios en microinteracciones |
| UX | 82 | Resultados de cena arriba, estados vacíos/carga/error/bloqueo, reintentos, idempotencia | Probar con vecinos reales; onboarding de primera visita |
| UI | 84 | Auditoría con capturas en claro/oscuro y 18 anchos; defectos corregidos | Pulido de movimiento y transiciones |
| Experiencia Android | 55 | Compila y pasa doctor | Probar en dispositivo real, predictive back, TalkBack |
| Experiencia iOS | 50 | Misma base y configuración | Probar en iPhone, VoiceOver, Dynamic Type |
| Responsive web | 90 | 0 px de desborde en 18 anchos, riel lateral en escritorio | Probar teclado abierto y plegables en dispositivos |
| Frontend | 85 | Tipado estricto, capas separadas, React Query, frontera de errores | Tests de componentes y e2e automatizados en CI |
| Backend | 85 | RPC con validación, idempotencia, concurrencia, 28 pruebas | Logs estructurados del servidor, rate limit global, backups definidos |
| Seguridad | 82 | RLS, helpers privados, códigos con hash, sesión cifrada | Auth real con email, revisión externa, MFA para Atención |
| Rendimiento | 60 | Bundle −80% medido; LCP móvil 4,5 s → 1,6 s (mediana); render estático | Reducir JS del entry (TBT ~750 ms); medición nativa en gama baja |
| Accesibilidad | 88 | Lighthouse 100 en tres pantallas, roles y estados correctos, 48 px | Pruebas con lectores de pantalla reales |
| Funcionalidad | 70 | Todo conectado al servidor, sin simulaciones | Bloqueado por la sesión anónima; pagos con tarjeta |
| Mantenibilidad | 85 | Monorepo, dominio puro probado, design system centralizado, docs | CI con typecheck, tests y doctor en cada push |
| Preparación para producción | 50 | Backend listo, apps compilan | Builds firmadas, tiendas, monitoreo, política de privacidad |

## Administración (primera versión)

- `/admin` (vecino): entra con código de Atención (`canjear_invitacion`). Pestañas: **Altas** (lista `listar_altas`, verificar / documentos recibidos / rechazar con motivo) y **Precios** (catálogo de todos los locales con `catalogo_editable`, precio y disponibilidad con `actualizar_producto`).
- `/admin/negocio` (vecino): cualquier persona con sesión pide el alta de su comercio con el mismo formulario de la app comercio (`FormularioDeAlta` en `packages/core/src/ui/FormularioAlta.tsx`) y ve el estado de sus solicitudes.
- Verificado: typecheck limpio, `npm test` 0 fallos, render en iPhone 13 emulado sin errores de consola. Pendiente: probar el flujo de Atención y de Precios con un operador real (no hay código de prueba cargado en esta sesión).
- Pendiente: carga de fotos a Supabase Storage, edición de datos del local por su dueño, y el resto del paso a 50 locales.

## Categorías de productos (veterinarias)

- Nueva columna `menu_items.categoria` (migración `20261127000000_menu_items_categoria.sql`), con valores fijos: Medicamentos, Antiparasitarios, Alimento, Higiene y cuidado, Accesorios y juguetes, Suplementos, Otros.
- El Yagua: 347 productos clasificados por nombre. Quedan 23 en "Otros" (por ejemplo BRO-K, Bonzo, Tiu, Sacanudos, Galmetrin, Fit, Formula Macdonald, Cardina Con Boton) porque no pude identificarlos con certeza. Corregir desde la base o desde admin cuando esté el editor de categorías.
- La ficha del local muestra un filtro por categoría cuando hay más de una. Verificado en iPhone 13 emulado con datos reales.

## Super App · estado de la directiva (bloqueos)

- **Catálogo de 250 requisitos:** no está en el repositorio ni en la conversación. No se pueden conservar sus IDs (001–250) hasta que lo tengamos. No se inventó.
- **Arquitectura de una sola app con 4 modos:** pendiente de decisión y del catálogo. Hoy existen dos apps (vecino y comercio).
- **Hosting comercial:** Vercel Hobby no permite uso comercial. Bloqueo para cobrar.
- **Mediciones de cuota:** sin medir. Ver `docs/FREE_TIER_BUDGET.md`.
- **Hecho:** Tuki Economy Engine (niveles y umbrales) y feature flags con pruebas (`packages/core/src/config/`).

## Auditoría de infraestructura y responsive (noviembre 2026)

Medido:
- Supabase: proyecto `Tuki` en estado ACTIVE_HEALTHY, región us-west-2, Postgres 17.
- Supabase logs (últimas 24 h, conteo de eventos, no bytes): edge 901, auth 400, postgres 148, postgrest 105, pgbouncer 100, realtime 89, storage 15.
- Vercel: 5 deployments recientes en estado READY (dos de producción desde `main`).
- Responsive: sin scroll horizontal en vecino (/, /local, /actividad, /admin, /admin/negocio) en anchos 320, 360, 390, 768, 1024, 1280, 1920 y 2560 px.

No medido:
- Vercel costos y uso: la API de cargos devuelve 404 `costs_not_found`. Hay que leerlo en el dashboard de facturación.
- Egress y almacenamiento de Supabase: no se leyeron desde la API en esta sesión.

Hallazgos de seguridad (Supabase advisors, sin cambios aplicados):
- `turnos_libres` es SECURITY DEFINER y ejecutable por `anon`. Puede ser intencional (disponibilidad pública); confirmar.
- Protección de contraseñas filtradas (HaveIBeenPwned) desactivada en Auth.
- Políticas RLS para `anon` en varias tablas (pedidos, turnos, casos…): revisar que sean las previstas.
- 19 funciones SECURITY DEFINER ejecutables por `authenticated`: cada una debe validar auth.uid() internamente.
- Tablas `auditoria_admin`, `intentos_codigo` e `invitaciones` con RLS sin políticas (solo accesibles por funciones). Es el diseño previsto.
- Rendimiento: 6 claves foráneas sin índice cubridor y una política permisiva duplicada en `turnos`.

Cambios de responsive:
- Contenedor de lectura: 640 px por debajo de 1280 px de ventana, 960 px desde 1280 px (`packages/core/src/ui/tokens.ts`, `Estructura.tsx`).

Pendiente: layout de dos columnas para escritorio (catálogo y feed) en vecino.

## Revisión de funciones SECURITY DEFINER (confirmada)

- Las 23 funciones públicas `SECURITY DEFINER` validan `auth.uid()` o los permisos `es_operador()` / `es_staff()` dentro del cuerpo. Revisado en `pg_proc` el 26/11/2026.
- `turnos_libres` queda **público a propósito**: devuelve solo inicio y fin de horarios libres de servicios activos, sin datos de clientes. Aprobado por el dueño.
- Pendiente manual (dashboard de Supabase, Auth → protección de contraseñas): activar "Leaked password protection". No se puede activar desde esta sesión.
- Pendiente: el dueño debe pasar egress y almacenamiento medidos del dashboard para `docs/FREE_TIER_BUDGET.md`.

## Matriz de requisitos (250)

- `docs/FEATURE_MATRIX.md` y `packages/core/src/config/requisitos.ts`: 250 entradas con rangos Cliente 001–080, Repartidor 081–145, Comercio 146–210, Administración 211–250.
- **Aviso:** es una reconstrucción a partir de la directiva V11 y del estado del repo. No es el catálogo original; los nombres deben reemplazarse cuando esté disponible.
- Resumen actual: 56 IMPLEMENTED, 34 IN_PROGRESS, 148 NOT_STARTED, 12 BLOCKED, 0 VERIFIED.
- Ningún requisito está VERIFIED: no hubo pruebas en Android ni iOS.

## Bienvenida y modo (requisitos 073–074, parcial)

- `/bienvenida` (app vecino): tres opciones (pedido, comercio y repartir sin botón, con aviso de no disponible). Primera visita sin modo guardado redirige ahí desde la raíz.
- El modo se guarda en localStorage solo en web (`packages/core/src/state/modo.ts`). Es preferencia de vista, no permiso. En nativo no persiste todavía.
- Pendiente: acceso para iniciar sesión, selector de modo dentro de la app, y que el modo recordado defina la pantalla de entrada.

## Selector de modo (requisitos 005, 074, 075)

- `/modo` (acceso desde Ayuda → Tu cuenta): Cliente, Comercio y, solo si `mis_roles()` confirma operador en el servidor, Administración. Repartidor con aviso de no disponible.
- La app recuerda el último modo (web) y al reabrir entra a su pantalla: comercio → `/admin/negocio`, administración → `/admin` (que vuelve a verificar el permiso).
- Verificado en iPhone 13 emulado: bienvenida → comercio → reabrir en `/` entra a `/admin/negocio` → cambiar a cliente → recargar queda en `/`. Cuenta común no ve Administración. Sin errores de consola.
- No verificado en Android ni iOS. En nativo el modo no persiste todavía.

## Favoritos, compartir y repetir pedido (031, 034, 077)

- Favoritos: tabla `favoritos` con RLS (cada usuario ve solo los suyos) y escritura solo por `alternar_favorito` (máx. 200). Prueba SQL `supabase/tests/favoritos.sql`: agregar, aislamiento entre usuarios, quitar y bloqueo de `anon`, todo correcto. En la ficha: botón Guardar / Guardado en favoritos; en el inicio, sección "Tus favoritos".
- Compartir: hoja nativa del sistema en Android/iOS; en web, Web Share o copia el enlace al portapapeles con aviso.
- Repetir pedido: desde un pedido cerrado vuelve al carrito lo que sigue disponible y avisa lo que falta. Los precios los recalcula el servidor al confirmar. Lógica con prueba unitaria; flujo completo no probado en navegador para no crear pedidos reales en producción.
- Verificado en iPhone 13 emulado: guardar, ver en inicio, compartir con enlace copiado y quitar. Sin errores de consola. No verificado en Android ni iOS.

## Filtro vegetariano (017)

- Chip "Solo vegetariano" en la ficha, solo si el local tiene platos vegetarianos. Verificado en iPhone 13 emulado: Tu Forma pasa de 81 a 21 productos; El Yagua no muestra el chip.

## App única: Repartidor, Comercio integrado, login con email y admin en PC

- **Una sola app**: `apps/comercio` eliminada; Comercio vive en `/comercio` dentro de la app vecino. CI y scripts actualizados.
- **Modo Repartidor**: solicitud (nombre, teléfono, vehículo) con aprobación manual en Administración → Repartidores; disponibilidad; ofertas cada 30 s solo mientras está disponible; toma atómica (máx. 3 en curso); retiro y entrega; liberar antes de retirar; navegación con Google Maps. Sin GPS ni seguimiento (solo web por decisión del dueño).
- Prueba SQL `supabase/tests/repartidores.sql`: sin aprobación no puede estar disponible; cliente no lista ni se autoaprueba; oferta sin dirección; pedido visible solo tras tomarlo; el segundo repartidor no puede tomarlo ni verlo; no se retira antes de listo; termina entregado y cobrado. Todo correcto.
- **Login con email** (`/cuenta`): "Crear mi cuenta" convierte la sesión sin cuenta en cuenta con email (mismo usuario); "Ya tengo cuenta" envía enlace de acceso; "Cerrar sesión" limpia caché y carrito.
  - **Paso manual pendiente (dueño)**: en Supabase → Authentication → URL Configuration, poner como Site URL el dominio de Vercel y agregarlo a Redirect URLs (`https://<dominio>/cuenta`). Sin eso el enlace del email no vuelve a la app.
  - El SMTP incluido en Supabase Free tiene un límite muy bajo de emails por hora; para uso real hace falta un SMTP propio (costo o cuenta gratuita de un proveedor: decisión del dueño).
  - No probado con un email real (no envié correos a direcciones inventadas para no dañar la reputación del proyecto).
- **Administración solo en computadora**: debajo de 1024 px muestra "Abrila desde una computadora". Es restricción de interfaz; los permisos siguen en el servidor.
- Verificado en navegador (iPhone 13 emulado y 1280 px): bienvenida con "Iniciar sesión", solicitud de repartidor en revisión, `/comercio`, `/cuenta`, bloqueo de admin en celular y acceso en PC; sin overflow de 320 a 2560 px en las rutas nuevas; sin errores de consola. Solicitud de prueba borrada.
- Matriz: 79 IMPLEMENTED, 38 IN_PROGRESS, 121 NOT_STARTED, 12 BLOCKED, 0 VERIFIED.

## Barrios de Rafaela

- Lista oficial de 39 barrios (38 numerados + Microcentro) del plano de la Municipalidad de Rafaela (Obras Públicas y Planeamiento Urbano): `packages/core/src/domain/barrios.ts`, con búsqueda sin acentos y pruebas.
- Selector con buscador (`packages/core/src/ui/SelectorBarrio.tsx`) en: alta de comercio, "¿Qué pedimos?" y carrito (barrio de entrega obligatorio, entre los que cubre el local; ya no se elige solo).
- Cobertura de envío de El Yagua y Tu Forma: los 39 barrios (antes figuraba la zona genérica "Centro"). **Confirmar con cada local** si llegan a toda la ciudad; se ajusta en `locales.barrios_envio`.
- `locales.barrio` sigue diciendo "Centro" para los dos locales: no confirmé a qué barrio oficial corresponde cada dirección.
- Corrección de navegación: Comercio y Repartidor pasaron a `Stack` + grupo `(tabs)`. Antes `/comercio/alta`, `/comercio/vincular` y `/repartidor/entrega/[id]` no abrían (estaban como pestañas ocultas). Verificado: los enlaces directos y el botón "Todavía no estoy en Tuki" abren el alta.
- Verificado en iPhone 13 emulado: buscar "guemes" selecciona Martín Güemes en el alta; en el carrito ningún barrio viene elegido y "fatima" selecciona Fátima. Sin errores de consola.

## Ficha de local rediseñada

- Encabezado compacto, acciones en una fila, buscador, filtros deslizables y grilla de productos con foto (ver `docs/DISENO.md`). Carga de a 24 productos (El Yagua tiene 347).
- Verificado en iPhone 13 emulado: búsqueda "bravecto" deja 10 productos; agregar muestra "Ver pedido · 1 producto"; "Horario e info" abre el bloque bajo las acciones; sin overflow de 320 a 2560 px; sin errores de consola.
- Información del local ("Horario e info") en un panel compacto: horario en renglones, envío/retiro/pago en una línea cada uno, contactos en filas de una línea (48 px táctiles) y mapa de 140 px. Verificado en iPhone 13 emulado y 320 px sin overflow.

## Skills del marketplace y mejoras web (Safari iOS, Chrome Android, admin en PC)

- Instaladas 150 skills en `.claude/skills/` (solo instrucciones; instalador revisado: sin red ni sobrescritura; 150 nuevas, 0 conflictos).
- Aplicadas en esta etapa:
  - `web-security-headers`: cabeceras en `vercel.json` (nosniff, Referrer-Policy, X-Frame-Options DENY, Permissions-Policy, HSTS). CSP pendiente: hay que relevar orígenes (Supabase, teselas de mapa, imágenes externas) antes de activarla.
  - `ios-safari`: `index.html` con `lang="es-AR"`, `viewport-fit=cover` (áreas seguras en iPhone) y `theme-color` de marca, vía `apps/vecino/scripts/ajustar-html.mjs` en `build:web`.
  - `responsive-navigation`: un enlace compartido ya no se pierde en la bienvenida; solo se muestra al entrar por `/`.
- Limitación: en este entorno solo hay Chromium. Safari (WebKit) no se probó; hace falta revisión en un iPhone real.

## Etapas 1–3 (diseño y accesibilidad, inicio por modo, seguridad)

- Accesibilidad: axe-core (WCAG 2.2 AA) sin violaciones en 13 rutas: bienvenida, inicio, ficha, carrito, ¿Qué pedimos?, actividad, ayuda, cuenta, modo, repartidor (entregas y cuenta) y comercio (pedidos y alta).
- Inicio Cliente: filas de comercio con logo, rubro, envío, estado escrito y demora (`TarjetaComercio`), también en "Tus favoritos". Inicios de Repartidor y Comercio revisados: estados vacíos claros, sin cambios.
- Seguridad: advisors de Supabase sin hallazgos nuevos. Advertencias de acceso anónimo = sesiones sin cuenta que solo ven sus filas (cubierto por pruebas SQL de aislamiento). Pendiente manual: protección de contraseñas filtradas.
- Pruebas: 33 de dominio en verde; Safari (WebKit) sin probar en este entorno.

## Etapa 4: pruebas por modo y admin en iPhone

- Administración vuelve a abrirse desde el celular (pedido del dueño para aprobar comercios desde el iPhone). Permisos siguen en el servidor.
- `apps/vecino/e2e/modos.mjs` (`npm run e2e` con el build servido): 17 pruebas de humo en iPhone, Android y PC — cliente (inicio, ficha, agregar), bienvenida y enlace directo, repartidor, comercio, admin en iPhone y PC, sin overflow ni errores de JS. Resultado: 17/17. No envía formularios.
- Se generó un código de Atención de un solo uso, 24 h, para el dueño (solo se guarda el hash).

## Marca y pie legal

- Logo de Tuki en bienvenida, cuenta, ingreso de Administración y pie de página.
- Pie (`PieLegal`): logo, "Pedidos, turnos y servicios de Rafaela", enlaces a Términos, Privacidad, Seguridad y Ayuda, "© año Tuki · Rafaela, Santa Fe, Argentina · Versión de prueba". En inicio, ayuda, cuenta, bienvenida y páginas legales.
- `/legal/terminos`, `/legal/privacidad`, `/legal/seguridad` (textos en `packages/core/src/domain/legal.ts`). **Borradores**: la app lo avisa; faltan razón social, CUIT, domicilio, emails y plazo de conservación ([COMPLETAR]) y revisión de un abogado (Ley 25.326, Defensa del Consumidor).
- Verificado: enlaces del pie, documento inexistente con estado vacío, axe sin violaciones, e2e 17/17.
- Textos legales completos sobre Ley 24.240, CCyC (arts. 328, 1110, 1116), Ley 25.326 (con la leyenda obligatoria de la AAIP) y Res. SCI 424/2020. Nueva página `/legal/arrepentimiento` y enlace "Arrepentimiento" en el pie. Solo faltan razón social, CUIT, domicilio y email del titular ([COMPLETAR]); la app avisa únicamente eso. Recomendado: validación por abogado matriculado.
- Datos del titular cargados: Tuki, CUIT 20-41601961-5, Rafaela (Santa Fe), contacto geromendez199@gmail.com (publicación autorizada por el dueño). Sin calle por decisión del dueño: recomendable agregar un domicilio para notificaciones antes de operar comercialmente (Ley 24.240).

## Panel de administración (rediseño)

- Secciones: Resumen, Pedidos, Comercios (altas), Repartidores, Reclamos, Precios y stock, Auditoría. En escritorio (≥1024 px) con menú lateral; en celular, fila de secciones deslizable.
- Resumen con cifras del servidor (`admin_resumen`): pedidos y ventas del día (zona horaria de Rafaela), pedidos en curso, pedidos sin repartidor, reclamos abiertos, altas y solicitudes pendientes, comercios activos. Sin dato, muestra "—".
- Lecturas nuevas: `admin_pedidos`, `admin_reclamos`, `admin_auditoria`. Solo para Atención; verificado que vecinos y usuarios anónimos reciben "no permitido".
- Verificado: typecheck, 33 pruebas de dominio, e2e 17/17, pantalla de ingreso en celular y PC sin errores.
- **No verificado con sesión de Atención** (no se usó el código de un solo uso para no gastarlo). Pendiente: revisar visualmente el panel logueado.
- **Pendiente de producto (no existe en la base):** suspender o dar de baja un comercio (falta estado de local), detalle de reclamo con resolución, edición de datos del local y métricas de tiempos de preparación/entrega.

## Incidente: código de Atención usado en prueba (26/11/2026)

- Al probar el panel, el código de Atención de un solo uso se canjeó desde un navegador de prueba y creó un operador "Dueño" asociado a esa sesión anónima. El dueño autorizó quitar ese rol; se quitó el único operador de la tabla `operadores`, que ya no tiene ninguno. El código quedó consumido.
- Sin operadores activos: nadie puede entrar a `/admin` hasta que se genere un código nuevo (no se generó: el dueño lo pidió así).
- Sin verificar: el panel con sesión de Atención. Pendiente de revisión por el dueño con un código nuevo.

## Edición completa de cada negocio (panel de Atención)

- Pestaña por negocio, y dentro: **Datos** (nombre, rubro, barrio, referencia, punto de retiro, logo), **Entrega** (costo, demora, barrios que cubre), **Horario** (día por día), **Contacto** (teléfonos, WhatsApp, web), **Productos** (alta, edición, precio, disponible/agotado, categoría, vegetariano, porciones, foto por URL) y **Servicios** con turno.
- Escritura solo por funciones del servidor (`admin_guardar_local`, `admin_guardar_producto`, `admin_eliminar_producto`, `admin_guardar_servicio`, `admin_eliminar_servicio`). Validan rol, datos y registran auditoría. Un producto o servicio con pedidos o turnos se oculta/desactiva en lugar de borrarse.
- Verificado en transacción de base (revertida): usuario común bloqueado; Atención edita, crea, borra, rechaza un producto ajeno y una URL de logo insegura.
- Build, e2e 17/17, axe sin violaciones. **No verificado visualmente con sesión de Atención**: Gero puede revisarlo entrando a `/admin`.
- Pendiente: subida de fotos a Storage (hoy se pega una URL https); alta de un negocio nuevo desde el panel (hoy solo edición).
- Editor de negocios: formularios en dos columnas en escritorio (≥ 900 px) y el panel usa hasta 1180 px de ancho en pantallas de 1024 px o más. Build, e2e 17/17, axe sin violaciones y pruebas de dominio en verde.
- No se pudo capturar el panel logueado desde este entorno: la revisión visual la hace el dueño en producción.
- Comercios: lista con buscador y paginación de 20 (`admin_locales_lista`, solo Atención). Al elegir uno se abre su editor con secciones. Preparado para cientos de comercios: nunca se cargan todos con sus productos a la vez.
- Verificado: usuario común bloqueado en la búsqueda del servidor; build, e2e 17/17, axe sin violaciones, pruebas de dominio en verde. Revisión visual con sesión de Atención: pendiente del dueño.

## Consola de administración (rediseño completo)

- Barra superior con logo de Tuki, cuenta (email) y botón Salir. Menú lateral agrupado (Operación: Resumen, Pedidos, Reclamos · Red: Comercios, Altas, Repartidores · Sistema: Auditoría) con contadores de pendientes; en celular, pestañas deslizables con los mismos contadores.
- Resumen: "Requiere atención" con acceso directo a cada tema, cifras del día, gráfico de ventas de 7 días y ranking de comercios (`admin_semana`, datos reales; sin ventas muestra vacío, no inventa).
- Verificado: typecheck, pruebas de dominio, e2e 17/17 y axe sin violaciones (pantallas públicas).
- **No verificado visualmente con sesión de Atención.** Intenté hacerlo con una sesión de prueba con rol temporal; el permiso fue denegado y el rol temporal se revocó de inmediato (solo queda Gero como operador). La revisión visual la hace Gero en producción.

## Backoffice v2 · Fase 1 (2026-11-25)
- Esquema `ops` aplicado en Supabase (46 tablas, RLS en todas, auditoría inmutable, libro mayor de partida doble, PostGIS). `pedidos` suma `zone_id`, `surge_multiplier`, `service_fee`, `customer_location`. Operadores actuales → `super_admin`.
- Decisiones del dueño: seguir con Expo/React Native Web y usar MapLibre + OpenStreetMap.
- Sin escrituras de cliente todavía: las RPC llegan en la Fase 3. Clima, Mercado Pago/Stripe/POS bloqueados por credenciales.
- Próximo: Fase 2 (estructura de `/admin`, menú por permisos, componentes compartidos), luego Live Ops y Finanzas.

## Backoffice v2 · Fase 2 (2026-11-25)
- `/admin` ahora tiene una ruta por módulo (marco común en `app/admin/_layout.tsx`): `/admin`, `pedidos`, `merchants`, `altas`, `riders`, `support`, `settings` (funcionan con datos reales) y `live-ops`, `finance`, `marketing`, `pricing`, `dispatch-config`, `webhooks`, `feature-flags` (pantalla honesta "Pronto", sin datos inventados).
- Menú por permisos: RPC `admin_mis_permisos` (aplicada) + `domain/admin.ts` (con pruebas). El servidor sigue validando cada acción; ocultar un menú es solo comodidad. Un operador histórico sin fila en `ops.staff` se trata como `super_admin`.
- Componentes compartidos nuevos en `apps/vecino/src/admin/ui/`: `TablaDatos` (tabla ordenable en pantalla ancha, fichas en celular, con carga, error, vacío y paginación) e `InsigniaEstado` (pedido, KYB, presencia, liquidación). `Metrica` hace de tarjeta de KPI. `Pedidos` ya usa la tabla.
- Verificación: typecheck 0 errores, 37 pruebas de dominio, e2e 29/29 (incluye acceso directo a cada ruta sin sesión). Consola con sesión: verificada con red simulada en el navegador (sin tocar la base) en 1280 y 390 px, como superadministración y como soporte: sin desborde horizontal ni errores de JavaScript. **No** verificada con una sesión de Atención real.
- Límite conocido: los roles que no son `super_admin` ven su menú, pero las consultas heredadas (`admin_resumen`, `admin_pedidos`…) siguen exigiendo ser operador; se abren por permiso en la Fase 3 junto con cada módulo.

## Backoffice v2 · Fase 3a · Operación en vivo (2026-11-25)
- `/admin/live-ops` funciona con datos reales: KPIs, mapa MapLibre + OpenStreetMap HOT (sin costo ni clave; el módulo se carga solo en esta pantalla, 1,1 MB aparte, y el worker/CSS se sirven desde `public/vendor`), alertas de "Fuegos" (más de 5 min sin aceptar, más de 10 sin repartidor, repartidor detenido más de 7), tabla de pedidos en curso, flota y **reasignar repartidor** con motivo obligatorio (queda en el pedido, en Auditoría y en `ops.audit_logs`).
- Servidor (migraciones `ops_live`, `ops_live_flota`, aplicadas): `reportar_ubicacion`, `dejar_de_compartir_ubicacion`, `ops_live_snapshot`, `ops_reasignar_repartidor`, `privado.puede_admin` y perfiles `ops.rider_profiles` para repartidores aprobados. Probado en transacción revertida: ubicación, estado libre/ocupado, ruta, alerta sin repartidor, reasignación, auditoría; repartidor sin permiso y latitud inválida bloqueados.
- Repartidor: nuevo interruptor opcional "Compartir ubicación con Atención" (apagado por defecto; solo web; el servidor guarda la posición solo si está disponible o con una entrega y se pierde la frescura a los 5 min).
- Verificación: typecheck 0, 40 pruebas de dominio, e2e 29/29, y la pantalla con red simulada en 1280 y 390 px (marcadores, alertas, panel de reasignación, sin desborde ni errores JS). **No verificado**: ubicación real desde un teléfono, ni la pantalla con una sesión de Atención real.
- Pendiente de Live Ops (necesita decisión): cancelar pedido con motivo y responsable (no existe el estado "cancelado" en `pedidos`: hay que agregarlo y recorrer todas las pantallas), reembolso (solo hay efectivo: sería un registro sin pasarela), cierre forzado de comercio (`crear_pedido` debe respetarlo), edición de zonas/recargos (hay que dibujar polígonos). Destinos de pedidos en el mapa: la dirección del cliente es texto; falta geocodificar.

## Estado "cancelado" (2026-11-25)
- `pedidos.estado` admite `cancelado` (migración `estado_cancelado`, aplicada). Cancela Atención con `ops_cancelar_pedido` (permiso `orders.cancel`): motivo y responsable obligatorios ("otro" exige nota), solo desde confirmado, preparación, listo o en camino. Registra en `ops.order_cancellations` (base de las métricas de falla), avisa al cliente en la línea de tiempo del pedido y deja constancia en Auditoría y en `ops.audit_logs`.
- No hay dinero que devolver: el pago es en efectivo y se cobra al entregar (el pedido muestra "No se cobró nada"). El reembolso sigue pendiente hasta que exista una pasarela.
- Revisado en cada pantalla: cliente (título, sin barra de progreso, sin botón de reclamo, sí "Repetir este pedido"), comercio y actividad (pasa a los cerrados), repartidor (no puede avanzar un pedido cancelado), admin (insignia "Cancelado", fuera de "en curso" y de las ventas) y `etiqueta_estado_pedido`.
- Panel "Cancelar el pedido" en Operación en vivo (desde la alerta o la tabla).
- Verificado: SQL en transacción revertida (cancelación, doble cancelación, pedido entregado, motivo inválido, "otro" sin nota, soporte sin permiso, repartidor sin poder avanzar, jefe de operaciones con permiso, fuera del tablero y de las ventas); typecheck 0, 41 pruebas de dominio, e2e 29/29; pantalla del cliente y panel admin con red simulada. No verificado: con una sesión real de Atención ni desde el comercio.

## Backoffice v2 · Fase 3b · Finanzas con efectivo (2026-11-25)
- `/admin/finance` con datos reales: resumen por período (hoy, 7 y 30 días), efectivo de repartidores con registro de depósitos, saldos de comercios con ajustes manuales, lotes de liquidación (crear, pasar a en proceso, marcar pagada con referencia, marcar fallida, descargar CSV para planilla con ";" y coma decimal) y libro mayor con búsqueda por pedido.
- Servidor (migraciones `finanzas_tipos`, `finanzas_efectivo`, aplicadas): cada pedido entregado o retirado genera un asiento de partida doble inmutable (trigger en `pedidos`; si falla, no frena la entrega: queda en Auditoría como `ledger_post_failed` y en "pedidos sin asiento"). RPC: `ops_finanzas_resumen`, `ops_registrar_deposito`, `ops_ajuste_manual`, `ops_crear_liquidacion`, `ops_liquidacion_detalle`, `ops_actualizar_liquidacion`, `ops_libro_mayor`. Un repartidor que supera su tope de efectivo (30.000 por defecto) no puede tomar entregas hasta depositar (`tomar_entrega`).
- **Modelo de efectivo asumido, a confirmar con el negocio** (vive en `ops.post_order_ledger`): en un envío el repartidor cobra el total, se queda con el envío y la propina, y deposita el resto; Tuki le paga al comercio la comida menos la comisión. En un retiro el comercio cobra y le debe la comisión a Tuki. La comisión por comercio sale de `ops.merchant_kyb` (requiere razón social y CUIT válido): hoy ningún comercio la tiene cargada, así que es 0 %. Falta la pantalla para cargarla.
- Los lotes de liquidación son solo para comercios: los repartidores se quedan con sus ganancias al cobrar. Un lote fallido se reintenta (el asiento queda en el lote, no se libera).
- Verificado: SQL en transacción revertida con 2 pedidos (asientos cuadrados, importes del resumen, comisión 10 %, saldo del comercio, depósito parcial y total, bloqueo y desbloqueo del repartidor, lote, saltos de estado y pago sin referencia rechazados, pago deja el saldo en 0, ajuste manual, soporte sin permisos, libro mayor inmutable); typecheck 0, 46 pruebas de dominio, e2e 29/29, pantallas con red simulada en 1280 y 390 px. **No verificado**: con una sesión de Atención real ni con pedidos reales (hoy no hay ninguno entregado).
- Fuera de alcance por falta de pasarela: contracargos y reembolsos.

## Comisión y CUIT por comercio (2026-11-25)
- Modelo de efectivo confirmado por el dueño (envío: el repartidor se queda con envío y propina y deposita el resto; retiro: el comercio cobra y debe la comisión).
- Nueva pestaña "Fiscal y comisión" en cada comercio (`/admin/merchants`): razón social, CUIT (se valida el dígito verificador en la pantalla y en el servidor) y comisión de Tuki en %. RPC `ops_obtener_fiscal` y `ops_guardar_fiscal` (migración `fiscal_comercio`, aplicada); permiso `merchants.edit_commission` (Alta de comercios y superadministración). Quien solo tiene `merchants.view` ve los datos y no puede guardar.
- La comisión nueva aplica a los pedidos que se entreguen desde que se guarda; los asientos ya generados no cambian (libro mayor inmutable). Queda en Auditoría y en `ops.audit_logs`.
- Verificado: SQL en transacción revertida (guardar con CUIT con guiones, CUIT inválido, comisión 120, razón social vacía y rol de finanzas bloqueados; un pedido entregado después aplica 12,5 % y un cambio posterior a 20 % no toca el asiento viejo; auditoría); typecheck 0; 47 pruebas de dominio; pantalla con red simulada (alta nueva, CUIT inválido con error, guardado, rol solo lectura). No verificado con una sesión de Atención real.
- Pendiente de KYB: la verificación sigue en "Por revisar" (aprobar/rechazar/suspender comercio, documentación y CBU/alias todavía no tienen pantalla).

## Verificación (KYB) y datos bancarios (2026-11-25)
- Pestaña "Fiscal y comisión" del comercio ahora tiene tres bloques: **Verificación** (por revisar → aprobar o rechazar con motivo; aprobado → suspender con motivo; suspendido → reactivar; rechazado → volver a revisar), **Datos fiscales y comisión** y **Datos bancarios** (titular, CBU con sus dos dígitos verificadores y/o alias). Nueva vista "Verificación" en `/admin/merchants` con la cola (por revisar primero) y cuántos comercios todavía no tienen razón social ni CUIT.
- Migración `kyb_banco` (aplicada): `ops_guardar_banco`, `ops_resolver_kyb`, `ops_kyb_lista`, `ops_comercios_cobro`, `ops_obtener_fiscal` ampliada. Permisos: aprobar/rechazar = `merchants.approve`; suspender y reactivar = `merchants.suspend` (jefe de operaciones); datos bancarios = `merchants.edit_bank`. Quien no tiene `edit_bank` solo ve si están cargados, nunca el CBU.
- **Reglas con efecto real**: no se aprueba sin CBU o alias; las liquidaciones solo incluyen comercios aprobados con datos bancarios (el resto queda abierto y Finanzas muestra por qué: "No entra: verificación pendiente / suspendido / sin CBU ni alias"); un comercio **suspendido no puede recibir pedidos** (`crear_pedido` lo rechaza con "no está tomando pedidos por ahora"). Todavía se lo ve en el listado del cliente: el rechazo ocurre al confirmar el pedido.
- Cada cambio de datos bancarios borra la verificación de la cuenta (`verified_*` quedan vacíos); el CBU viaja en `ops.audit_logs` (visible solo con `settings.audit.view`, es decir superadministración).
- Verificado: SQL en transacción revertida (CBU válido e inválido en cada bloque, alias malo, sin datos, finanzas sin permiso de banco, CBU oculto para finanzas, aprobar sin fiscal o sin banco, doble aprobación, transiciones y permisos, suspensión que bloquea `crear_pedido`, lote que no incluye comercios no aprobados y sí los aprobados); typecheck 0; 50 pruebas de dominio; e2e 29/29; pantalla con red simulada (cola, errores de CBU y CUIT, rechazo con motivo, aprobación). No verificado con una sesión real de Atención.
- Pendiente: subir documentación del comercio (hace falta Storage), ocultar de la lista del cliente a los suspendidos, y la verificación propia de la cuenta bancaria (hoy solo se valida el formato).

## Soporte (2026-11-25)
- `/admin/support`: cola de reclamos (abiertos, resueltos, todos) con antigüedad y aviso de cliente con reclamos repetidos, y vista 360° de cada reclamo: reclamo y su historial, pedido con línea de tiempo exacta (hora y tiempo entre pasos), repartidor con el recorrido real en mapa (si compartió ubicación) y antecedentes del cliente. Acciones del servidor: tomar, aprobar solución (reposición o reintegro), confirmar reposición, registrar reintegro con quién devolvió el dinero.
- Migración `soporte` (aplicada): los roles del equipo ya pueden atender (antes solo el operador histórico): `tomar_caso`, `aplicar_solucion`, `confirmar_reposicion` → `support.resolve`; `registrar_reintegro` → `support.compensate`; `admin_reclamos` → `support.view`; `admin_pedidos` → `live.view`; `admin_resumen` y `admin_semana` → cualquier integrante del equipo. Nuevas RPC `ops_casos_lista` y `ops_caso_360`. Esto cierra el "límite conocido" de roles que no son superadministración para estas pantallas; siguen pendientes `listar_repartidores`, `listar_altas`, `resolver_*` y la edición de comercios (solo superadministración).
- Fuera de alcance por falta de base: cupón de compensación (Marketing), reintegro a billetera o tarjeta (pasarela), foto de entrega y ruta esperada (no se guardan), alertas por varias cuentas en un dispositivo (no se registran dispositivos). La pantalla lo dice.
- Verificado: SQL en transacción revertida (lista, 360 con recorrido y tiempos, ciclo completo tomar → aplicar → reintegro y reposición → confirmar, finanzas sin acceso a reclamos, soporte con resumen, ajeno bloqueado); typecheck 0; 53 pruebas de dominio; e2e 29/29; pantalla con red simulada en 1280 px (lista, 360, flujo completo y rol solo lectura). No verificado con una sesión real de Atención ni con reclamos reales.

## Marketing: cupones (2026-11-25)
- `/admin/marketing`: crear, editar, activar y pausar promociones. Tipos: porcentaje, monto fijo y envío gratis. Reglas: compra mínima, solo primer pedido, usos por persona, comercios elegidos (vacío = todos), vigencia, **presupuesto máximo** (al llegar se apaga solo) y cofinanciación (qué % paga Tuki y cuánto el comercio). Una promoción en uso solo admite cambiar nombre, fecha de fin y presupuesto.
- Cliente: en el carrito hay un campo "¿Tenés un cupón?" (vista previa con `validar_cupon`); el descuento definitivo lo calcula y valida `crear_pedido` (nuevo parámetro `p_cupon`, el viejo overload se reemplazó) y queda en `pedidos.descuento_centavos`, en el resumen del pedido y en `ops.promotion_redemptions`. El total, el efectivo del repartidor, la comisión del comercio y el libro mayor ya reflejan el descuento (Tuki y el comercio cada uno su parte).
- Migración `marketing_cupones` (aplicada). Probado en transacción revertida con un local y un producto de prueba: vista previa, pedido con cupón (total, descuento, reparto 70/30, presupuesto gastado), segundo uso bloqueado, solo primer pedido bloqueado para un cliente con pedidos, envío gratis solo con envío, presupuesto agotado, código inexistente, código duplicado, soporte sin permiso, asiento contable cuadrado (cobrado 800, descuento Tuki 140, descuento comercio 60) y edición parcial de una promoción en uso.
- Permisos: `marketing.manage` lo tiene hoy solo superadministración (ningún rol lo incluye). Hay que decidir si se crea un rol de Marketing.
- No disponible todavía: publicidad (banners del inicio y comercios destacados), segmentación por días, horarios y zona, y reintegro o crédito como cupón desde Soporte. No hay límite de intentos al probar códigos.
- Verificado: typecheck 0, 59 pruebas de dominio, e2e 29/29, y con red simulada el carrito (código inválido con error, cupón aplicado, total, confirmación enviando el código, pedido con descuento) y la administración (lista, validación, formulario, buscador de comercios, activar, edición parcial). No verificado con una sesión real.
- También: se cargaron por pedido del dueño los datos de El Yagua Hospital Veterinario (titular Damian Alberto de la Riva, CUIT, CBU y alias; comisión 3 %), directo en la base, con una marca en Auditoría. Sigue "Por revisar": falta aprobarlo desde su pestaña.

## Plataforma: interruptores, tarifas, despacho e integraciones (2026-11-25)
- Migración `plataforma_config` (aplicada y mergeada). Probada en transacción revertida: tarifa de servicio 5 % con mínimo $50 y máximo $200 (total y tope correctos), recargo por lluvia ×1,5 sobre el envío, interruptores que bloquean `crear_pedido` (envío apagado, efectivo apagado) y excepción por comercio que lo permite, asiento contable con tarifa de servicio (cobrado 1350 = comida 1000 + envío 300 + servicio 50; efectivo del repartidor 1050; asientos cuadrados), rol de finanzas sin acceso a interruptores, nueva versión de despacho con una sola activa, y tope de entregas simultáneas aplicado en `tomar_entrega`.
- **Interruptores** (`/admin/feature-flags`): encender y apagar con confirmación para apagar, y excepciones por comercio. Con efecto real hoy: pagos en efectivo (apagarlo pausa todos los pedidos), envío a domicilio, cupones y modo lluvia. Los demás (Mercado Pago) se marcan "sin efecto todavía".
- **Tarifas** (`/admin/pricing`): tarifa de servicio (porcentaje con mínimo y máximo, la suma `crear_pedido` al total) y recargo por lluvia manual (multiplicador del envío + interruptor). El carrito del cliente consulta `config_pedido`, muestra servicio y recargo, y bloquea la confirmación si el envío o el efectivo están apagados. No disponible: tarifa por kilómetro (las direcciones son texto), planes Plus/One (sin cobro recurrente) y clima automático (sin proveedor).
- **Motor de despacho** (`/admin/dispatch-config`): parámetros versionados. Tiene efecto hoy solo el máximo de entregas simultáneas por repartidor (antes fijo en 3). Radios, tiempos, agrupación y penalizaciones quedan guardados "para el motor automático", que no existe.
- **Integraciones** (`/admin/webhooks`): estado de Mercado Pago, Stripe, cajas POS y clima (todas no conectadas, con lo que falta) y el registro de llamadas con filtro y detalle del contenido. Está vacío porque no hay ninguna integración. El reintento manual no está: necesita una integración que pueda reenviar.
- Verificado: typecheck 0, 63 pruebas de dominio, e2e 29/29, pantallas con red simulada (flags con apagado confirmado, tarifa, despacho, integraciones) y el carrito con envío con recargo + servicio y con envío apagado. No verificado con una sesión real.
- Nota: la primera prueba SQL se detuvo porque el servidor pidió una confirmación sin respuesta (sentencia `delete` en la prueba); se rehízo sin sentencias destructivas.

## Zonas de reparto por barrio (2026-11-25)
- `/admin/zones` (permiso `zones.manage`, jefe de operaciones y superadministración): crear zonas con recargo, asignar barrios, apagar un barrio o una zona entera. Sin polígonos: las direcciones son texto, la zona se decide por el barrio elegido.
- `crear_pedido` rechaza envíos a barrios o zonas apagados ("Podés retirar en el local") y suma el recargo de la zona al de lluvia (tope 5×); guarda `pedidos.zone_id`. El carrito consulta `config_pedido(local, barrio)` (función reemplazada) y avisa antes de confirmar.
- Probado en transacción revertida: soporte sin acceso, zona duplicada y recargo 9 rechazados, envío con recargo 1,5 (envío 30000, zona asignada), barrio apagado bloqueado, barrio sin zona sin recargo, lluvia ×1,5 y zona ×1,5 = 2,25 (envío 45000), zona apagada bloquea el envío pero no el retiro, reasignación de barrios. Pantalla con red simulada. No verificado con sesión real.
- Aclaración sobre "Pronto": los cuatro módulos que se veían así (Tarifas, Despacho, Integraciones, Interruptores) están activos desde el despliegue 9b49077; en el menú ya no queda ninguno.

## Cupones por día y horario, compensación, publicidad y documentos (2026-11-25)
- **Cupones por día y horario**: el editor de promociones suma días de la semana y franja horaria (hora de Argentina; admite franjas que cruzan la medianoche). `cupon_calcular` rechaza fuera de horario con el mensaje "Este cupón no vale hoy" o "vale de HH:MM a HH:MM hs".
- **Cupón de compensación desde Soporte**: en la vista 360° de un reclamo, "Regalar un cupón de compensación" crea un cupón personal (monto fijo hasta $50.000, un solo uso, 30 días, lo paga Tuki). El código le llega al cliente en el historial de su reclamo; solo lo puede usar esa persona. No aparece en la lista de promociones. Permiso `support.compensate`.
- **Publicidad** (`/admin/marketing` → Publicidad): banners del inicio (imagen por dirección https) y comercios destacados, con vigencia, prioridad, encendido y estadísticas (vistas, toques y % de toques por día en `ops.ad_stats`). El inicio de los clientes los muestra ("Publicidad" rotulada; sección "Destacados"). Un comercio suspendido no se promociona. Límite: cualquiera con sesión puede sumar vistas/toques; no hay antifraude de clics.
- **Documentos de comercios** (pestaña "Fiscal y comisión"): subir y abrir PDF o imágenes (hasta 10 MB) en un bucket **privado** de Storage (`kyb-docs`); solo ve y sube quien puede aprobar comercios; el registro verifica que el archivo exista y esté en la carpeta del comercio; el enlace para abrir vence a los 60 segundos. No se pueden borrar desde la app. Solo web.
- Migraciones `cupones_avanzados`, `publicidad`, `documentos_comercio` (aplicadas). Probadas en transacción revertida: días y horarios (hoy, mañana, otro horario, validaciones), compensación (finanzas sin permiso, monto alto rechazado, ajeno no la usa, el dueño la aplica una vez), publicidad (soporte sin acceso, http rechazado, destacado sin comercio rechazado, vencido sin estadísticas, suspendido oculto, contadores) y documentos (finanzas no sube ni ve, onboarding sí, archivo inexistente o de otra carpeta rechazado).
- Verificado: typecheck 0, 70 pruebas de dominio, e2e 29/29; inicio con banner y destacado con red simulada (vistas y toque contados). No verificado en pantalla con sesión real: la subida real de archivos desde el navegador (solo probé las reglas y el servidor).
- Sigue sin existir: pasarela de pago y todo lo que depende de ella (reembolsos a billetera o tarjeta, Mercado Pago, Stripe), cajas POS, clima automático, tarifa por kilómetro (direcciones sin geolocalizar), planes Plus/One, motor automático de despacho, foto de entrega, alertas por varias cuentas en un dispositivo.

## Código de entrega (2026-11-25)

Decisión del dueño: sin foto de entrega; el cliente recibe un código y el repartidor se lo pide.

- Migración `20261125260000_codigo_entrega` (**aplicada**): tabla privada `ops.delivery_codes` (sin acceso desde la API), código de 4 dígitos generado en `crear_pedido` solo para envíos.
- `mi_codigo_entrega`: solo el cliente dueño lo ve, mientras el pedido está en preparación, listo o en camino.
- `entregar_con_codigo`: el repartidor confirma con el código; un código incorrecto devuelve `ok: false` (el intento queda contado); a los 5 fallos se bloquea. `avanzar_entrega` ya no permite pasar de "en camino" a "entregado".
- `ops_forzar_entrega` (permiso `live.intervene`): Atención confirma la entrega sin código, con motivo, en `auditoria_admin` y `ops.audit_logs`. Botón "Entregar sin código" en Operación en vivo.
- Verificado: prueba SQL revertida (código oculto en `confirmado` y para el repartidor, `avanzar_entrega` bloquea, 5 intentos y bloqueo, entrega correcta → `entregado/cobrado`), typecheck, 72 tests de dominio, e2e 29/29.
- **No verificado:** pantallas nuevas (campo del repartidor, código del cliente, panel de Atención) con una sesión real; `ops_forzar_entrega` no se probó en SQL. Los pedidos en curso creados antes de esta migración no tienen código: el repartidor debe pedir ayuda a Atención.

## Clima automático y geocodificación (2026-11-25)

Sin cuentas ni claves: `pg_cron` + `pg_net` llaman desde la base (migraciones `clima_geocodificacion`, `geocodificacion_abreviaturas`, `tarifas_clima_auto`).

- **Clima · MET Norway** (gratis, uso comercial permitido, identificado con User-Agent del sitio): cada 10 min lee el pronóstico de la próxima hora para Rafaela y lo guarda en `ops.weather_observations`. Con el interruptor `weather.auto` encendido, prende `weather.rain_mode` con ≥ 0,5 mm/h y lo apaga con < 0,1 mm/h. **`weather.auto` queda apagado**: se enciende desde Tarifas → Lluvia automática.
- **Direcciones · Nominatim/OSM**: cada minuto toma un envío activo sin ubicar, consulta calle + altura + "Rafaela, Santa Fe, Argentina" (nunca nombre, teléfono ni referencia), guarda el punto en `pedidos.customer_location` si cae dentro de Rafaela, con caché y hasta 3 intentos. Normaliza bv/av/pje/gral. La Política de Privacidad lo declara.
- Verificado: lectura real de MET Norway (0,0 mm, 26,3 °C) guardada como observación; Nominatim resolvió "Boulevard Lehmann 609" a la misma coordenada que el local; typecheck, 72 tests, e2e 29/29, pantalla de Tarifas con red simulada.
- Verificado con pedido real (PED-000018, dirección pública del local, cancelado después): `geocodificar_tick` lo ubicó en ~1 minuto y la instantánea de Operación en vivo lee ese punto; el envío nació con código de entrega.
- **No verificado:** el cambio automático del interruptor con lluvia real, ni las pantallas con sesión real. Nominatim puede no encontrar calles mal escritas: el pedido queda sin punto en el mapa (no falla el pedido).
- El plan de Nominatim público es "uso liviano": si el volumen crece hay que pasar a un servicio propio o pago.

## Se quitó "¿Qué pedimos?" (2026-11-25)

A pedido del dueño se retiró la cena armada por presupuesto: banner del inicio, pantalla `/cena`, botones "Armar una cena" (ahora "Ver comercios"), enlace en Revisión, `propuestas.ts`, `resolverCena`/`evaluarPropuesta` y sus tests. El requisito 048 queda como retirado en la matriz. `CriteriosCena` se mantiene porque guarda entrega, barrio y dirección del carrito; sus campos de personas, presupuesto, vegetariano y espera quedaron sin uso y se pueden limpiar más adelante. Verificado: typecheck, 66 tests, e2e 29/29, y la cadena "Qué pedimos" ya no está en el bundle.

## Portal de Comercio: Resumen, Historial y Reportes (2026-11-25)

Referencia: capturas del portal de PedidosYa (Tablero, Reportes, Pedidos). Se tomó la estructura, no la estética ni los textos.

- Migración `comercio_portal` (**aplicada**): `comercio_resumen`, `comercio_pedidos` y `comercio_reporte`, solo lectura, con permiso por local (`privado.puede_ver_local` = miembro del local u operador). Días en hora de Rafaela; rango máximo de un año; páginas de hasta 50.
- **Resumen** (nueva pestaña): pedidos, ventas, ticket y cancelados de hoy, ayer, 7 y 30 días (hoy se compara con ayer); alertas en vivo (pedidos sin aceptar > 5 min, con demora, reclamos abiertos); pedidos por hora de hoy.
- **Historial** (`/comercio/historial`): rango (hoy, 7, 30, 90 días), estado, búsqueda por número, paginado, con marcas Cancelado / Con demora / Con reclamo.
- **Reportes** (`/comercio/reportes`): ventas, pedidos y ticket contra el período anterior de igual largo, serie día por día, envíos / retiros / cancelados y demora media. Sin base de comparación no se inventa un porcentaje.
- Ventas = importe de los productos, sin envío ni propina (eso no es del comercio). Los cancelados no cuentan.
- Verificado: prueba SQL revertida (miembro ve datos, ajeno rechazado, rango inválido rechazado), 72 tests de dominio, typecheck, e2e 29/29 y las tres pantallas con red simulada en 390 y 1280 px sin scroll horizontal ni errores de JavaScript.
- **No verificado:** con una sesión real de comercio (solo hay un pedido cancelado de prueba, sin ventas), con volumen real, con lector de pantalla, ni en nativo.
- **Pendiente:** calificaciones de 1 estrella (falta confirmar que la app las recolecte), selector de fechas libre, Horarios editables por el comercio, Finanzas y Publicidad del comercio.

## Calificaciones (2026-11-25)

Pedido del dueño: que Tuki tenga lo que tiene PedidosYa, dentro de lo posible sin cuentas externas. Primer bloque: calificaciones.

- Migración `calificaciones` (**aplicada**): `calificar_pedido` (solo el cliente del pedido, solo entregado o retirado, una vez, comercio 1–5, repartidor 1–5 solo en envíos, comentario ≤ 500), `mis_calificaciones`, `comercio_calificaciones` (promedio, cantidad, bajas y las de 3 estrellas o menos con comentario, sin identidad del cliente).
- Cliente: formulario "¿Cómo estuvo?" en el pedido entregado (estrellas accesibles de 48 px, comentario opcional) y tarjeta en Inicio para el último pedido cerrado de los últimos 7 días sin calificar.
- Comercio: sección "Calificaciones, 30 días" en el Resumen.
- Verificado: prueba SQL revertida (antes de entregar, 0 estrellas, repartidor en retiro, duplicado, cliente ajeno y comercio ajeno rechazados; el comercio ve el promedio), 76 tests, typecheck, e2e 29/29, y el flujo con red simulada (la tarjeta aparece, el envío manda `p_comercio`, `p_repartidor` y comentario, el Resumen muestra el promedio) sin errores de JavaScript.
- **No verificado:** con una sesión real y un pedido real entregado, con lector de pantalla ni en nativo. El repartidor todavía no ve su propia calificación.

## Repetí tu pedido y direcciones guardadas (2026-11-25)

- Migración `direcciones_guardadas` (**aplicada**): tabla `public.direcciones` con RLS (cada persona lee solo las suyas), sin escritura directa; `guardar_direccion` (valida, máximo 10, una sola predeterminada) y `borrar_direccion`.
- **Mis direcciones** (`/direcciones`, desde Cuenta y desde el carrito): lista, alta, edición, predeterminada y borrado con confirmación. El barrio se elige del selector de Rafaela.
- **Carrito:** chips con las direcciones guardadas; si el local no entrega en ese barrio, avisa en vez de aplicarla; propone la predeterminada una vez cuando el carrito está vacío de dirección; "Guardar esta dirección" con nombre.
- **Inicio:** sección "Repetí tu pedido" con el último pedido cerrado de cada local (hasta 6), solo con productos que siguen disponibles; avisa cuántos ya no están. Vuelven productos y cantidades: el servidor recalcula precios y totales al confirmar.
- Verificado: prueba SQL revertida (predeterminada única, límite de 10, validaciones, aislamiento entre personas, alta directa bloqueada), 81 tests de dominio, typecheck, e2e 29/29 y el flujo completo con red simulada (repetir, chips, aviso fuera de zona, alta con errores y guardado) sin errores de JavaScript.
- **No verificado:** con una sesión real, con lector de pantalla ni en nativo. Falta mostrar la dirección activa en el encabezado de Inicio (no se hizo: el carrito es por local y no hay una dirección "actual" global).

## Mis cupones y notificaciones (2026-11-25)

- Migración `cupones_notificaciones` (**aplicada**):
  - **Cupones:** columna `visible_en_app` en las promociones (apagada por defecto: un código privado nunca se lista). El editor de promociones del panel tiene "Dónde se ve: Solo con el código / En Mis cupones". `mis_cupones()` devuelve los visibles y los asignados a esa persona que siguen vigentes, con presupuesto, con cupo por persona y, si son de primer pedido, solo a quien todavía no pidió; más los últimos 20 usados.
  - **Notificaciones:** tabla `public.notificaciones` (lectura propia, sin escritura directa, en Realtime) con disparadores: cambios de estado del pedido al cliente (aceptado, listo, en camino, entregado, listo para retirar, retirado, cancelado), pedido nuevo y cancelado a quienes atienden el local, cupón asignado y reclamo resuelto. Se guardan 60 días (tarea diaria de limpieza con `pg_cron`).
- **Mis cupones** (`/cupones`): tarjetas con descuento, condiciones, vigencia y código; "Usar en mi pedido" (lleva el código al carrito) y copiar; los que hoy no valen quedan visibles pero no se pueden usar. Carrito: chips con los cupones aplicables a ese local.
- **Notificaciones** (`/notificaciones`): campana con contador (dicho con palabras para lectores de pantalla) en Inicio y en Pedidos del comercio; al abrir se marcan como leídas y las nuevas siguen con "Nuevo" mientras se mira la lista.
- Verificado: prueba SQL revertida (el cupón privado y el agotado no se listan, el personal lo ve solo su dueño, un cambio de estado genera su aviso, el comercio recibe "Nuevo pedido", aislamiento entre personas, alta directa bloqueada), 88 tests de dominio, typecheck, e2e 29/29 y el flujo con red simulada sin errores de JavaScript.
- **No verificado:** con una sesión real ni con pedidos reales; la entrega en tiempo real de la campana con un cambio hecho por otra persona; lector de pantalla; nativo.
- **Límite honesto:** son avisos dentro de la app, no notificaciones push del teléfono. Para push hace falta app nativa o un servicio con cuenta; queda bloqueado.

## Horarios, pausa y Finanzas del comercio (2026-11-25)

- Migración `comercio_horarios_finanzas` (**aplicada**):
  - `comercio_guardar_horario`: valida franjas del mismo día (desde < hasta, máximo 14, horas `HH:MM`, días 0–6), guarda normalizado y deja registro en `ops.audit_logs`.
  - `comercio_pausar`: pausa de 30 min, 1 h, 2 h o hasta mañana, o reanudar. Nunca queda pausado para siempre. `crear_pedido` rechaza pedidos durante la pausa; columna `locales.pausado_hasta`.
  - `comercio_finanzas`: saldo sin liquidar, ventas, descuentos propios, comisión, neto, pedidos del período (hasta 200) y liquidaciones del local, todo desde el libro mayor. Importes en centavos.
- **Horarios y pausa** (`/comercio/horarios`): semana de lunes a domingo, editor de franjas con días y horas, errores en lenguaje claro, pausa con reanudar. El cliente ve "Pausado un rato" en la tarjeta del comercio, en el local y en el carrito (que explica y guarda el pedido). Pedidos del comercio muestra un aviso con "Reanudar".
- **Finanzas** (`/comercio/finanzas`): saldo con su explicación según el signo, cifras del período, liquidaciones con estado, pedidos con neto y planilla CSV (web). Avisa qué falta para cobrar (datos fiscales, revisión, cuenta bancaria).
- Verificado: prueba SQL revertida (horario normalizado, 5 casos inválidos rechazados, ajeno rechazado al editar, pausar y ver finanzas, pausa que bloquea `crear_pedido` y se levanta, finanzas de un retiro de $12.600 con 3 % → comisión $378 y saldo −$378), 97 tests de dominio, typecheck, e2e 29/29 y los flujos con red simulada sin errores de JavaScript ni scroll horizontal.
- **No verificado:** con una sesión real; con liquidaciones reales (todavía no hay); el CSV abierto en Excel; lector de pantalla; nativo.
- **Decisión pendiente:** los vínculos por código nacen como `staff` y no hay forma de ascender a `encargado`. Por eso hoy cualquier miembro del local puede editar horarios, pausar y ver Finanzas (igual que pedidos y catálogo). Conviene definir quién ve el dinero cuando haya equipos de más de una persona.
- **Limitación:** no hay cierres excepcionales por fecha (feriados, vacaciones); el horario es semanal fijo y la pausa dura hasta un día.

## Equipo del comercio: encargado y staff (2026-11-25)

- Migraciones `equipo_comercio` y `equipo_comercio_arreglo_canjear` (**aplicadas**). La primera rompió `canjear_invitacion` (mi `on conflict (user_id, local_id)` chocaba con la columna de salida `local_id`); la segunda la arregló usando el nombre de la restricción. Hubo una ventana corta con el canje roto, sin códigos en uso ni miembros cargados.
- **Roles reales:** `encargado` y `staff`. Las invitaciones llevan rol (`invitaciones.rol`) y quién las creó. Canjear con un código de encargado sube de rol a alguien que ya era staff. `mis_roles` devuelve el rol por local.
- **Permisos:** Finanzas, cambiar el horario y el equipo son del encargado (o de Atención). Pausar pedidos, ver pedidos, resumen, reportes y catálogo siguen abiertos a todo el equipo. El servidor lo exige (`privado.puede_gestionar_local`); la pantalla además oculta lo que no corresponde.
- **Equipo** (`/comercio/equipo`): personas con su rol (email o "Cuenta sin email"), hacer encargado / pasar a staff, sacar del equipo (con confirmación) o salirse; siempre queda al menos un encargado. Códigos de acceso de staff (vale 7 días, un solo uso, máximo 5 sin usar, equipo de hasta 10): se muestran una sola vez y en el servidor solo queda el hash. Se pueden anular. El staff ve su rol y puede salirse.
- **Panel (Administración → Comercios → "Equipo y acceso"):** Atención ve el equipo y genera códigos de encargado o de staff (14 días) con el permiso `merchants.approve`. Es la forma de dar el primer acceso a un comercio.
- Todo cambio queda en `ops.audit_logs` (sin guardar nunca el código).
- Verificado: prueba SQL revertida de todo el ciclo (código de Atención → encargado → invita staff → permisos del staff rechazados → ascender y degradar → el único encargado no baja ni se va → anular invitación → código anulado no canjea → salirse), 100 tests de dominio, typecheck, e2e 29/29 y los flujos del encargado y del staff con red simulada sin errores de JavaScript.
- **No verificado:** la pestaña "Equipo y acceso" del panel con una sesión real (solo typecheck y el servidor); con personas reales; lector de pantalla.
- **Pendiente para que alguien use esto:** hoy ningún local tiene miembros. El primer código de encargado de El Yagua hay que generarlo desde el panel y pasárselo a la persona; después ella invita al resto.
- **Límites:** Atención no cambia roles ni saca gente desde el panel (si un encargado se va sin dejar reemplazo, se genera un código de encargado nuevo). No hay aviso a la persona sacada.

## Catálogo bajo demanda, talles y precio por talle (2026-11-26)
- **Problema:** cada apertura de la app bajaba la carta de todos los locales (≈1,2 MB con 2969 productos). Con Red Sport (6462 productos) no era viable.
- **Cambio:** la lista de locales (`catalogo_locales`) va sin carta: solo datos del local, cantidad de productos, una foto y turnos (≈10 KB). La carta se pide por página (`menu_de_local`, 24 por vez) con filtros en el servidor (categoría con subcategorías, texto, vegetarianos). La búsqueda de productos va al servidor (`buscar_productos`, índice trigram). Carrito, plato y pedido para repetir piden solo sus productos (`productos_por_id`).
- **Talles:** `menu_items.talles`, `precios_talle` (precio por talle) y `talles_agotados`. `pedido_lineas.talle` guarda el talle. `crear_pedido` exige talle si el producto lo tiene, rechaza talles agotados y cobra el precio del talle elegido. El carrito agrupa por producto + talle.
- **Guía de talles:** `locales.guia_talles` (columnas y filas). Se muestra junto al selector solo si el local tiene una cargada.
- **Migraciones aplicadas en producción:** `20261202000000_catalogo_bajo_demanda.sql` y `20261202010000_talles_precio_guia.sql`.
- **Verificado:** 106 tests de dominio (incluye `menuLocal.test.ts`), typecheck, build web, e2e compra 18/18 y modos 29/29 (con el mock actualizado a los RPC nuevos). Contra la base real: inicio 10 KB de catálogo; ficha de Farmacia Dardati pide 24 productos de 2541 (≈11 KB).
- **No verificado:** flujo de talles en navegador y `crear_pedido` con talle. No hay productos con talles en la base todavía. Las pruebas e2e no cubren talles.
- **Red Sport cargado (2026-11-26):** 6461 productos con foto, 18 categorías, 5559 con talles (5149 con algún talle agotado), 965 con precio distinto por talle. Talle único ("UNI") va sin selector. Logo en `apps/vecino/public/logos/redsport.svg` (servido desde Vercel; `logo_url` exige https).
- **Cómo se cargó:** `scripts/importar-redsport.mjs` baja la API pública de VTEX desde fuera de la base y escribe de a 200 con pausas. Como no se usó la clave de servicio, escribió por una función temporal `importar_productos_lote` protegida con un token de un solo uso (2 h); al terminar se borraron la función y la tabla de tokens. Para actualizar precios/stock: repetir con una función/token nuevos o con `SUPABASE_SECRET_KEY`.
- **Incidente:** pg_net desde la base (140 pedidos a VTEX con timeout de 60 s) coincidió con que Postgres dejó de responder ~10:33 UTC; la app en producción no cargó datos hasta que el dueño reinició el proyecto. No volver a importar catálogos grandes con pg_net.
- **Verificado en producción y local:** ficha de Red Sport (6461, filtros, 11 KB por página), logo, producto con talles reales (orden 30–34, agotados marcados, precio por talle, "talle 30" en el carrito). No se confirmó un pedido real con talle.
- **Pendiente Red Sport:** tabla de equivalencias de calzado (cm → talle) y guía de ropa; envío (hoy solo retiro); precios y stock quedan fijos hasta la próxima importación.
- **Límite conocido:** la búsqueda del inicio compara sin acentos del lado del cliente; en el servidor es `ilike` (distingue acentos). Se puede agregar `unaccent` si hace falta.
- **Límite conocido:** la carta del panel de administración (`obtenerLocal`) sigue trayendo toda la carta; con Red Sport hay que paginarla.

## Crear cuenta de cliente (2026-11-26)
- **Causa de que nadie pudiera crear cuenta (verificado con emails de prueba reales en mailinator):** (1) la Site URL de Supabase Auth es `http://localhost:3000`, así que el enlace de confirmación lleva a localhost; (2) el correo de Supabase de fábrica devolvió `email rate limit exceeded` al segundo envío. Solo existía 1 cuenta con email (el dueño) contra 682 sesiones anónimas.
- **Hecho:** formulario de cuenta con nombre, apellido, celular (normalizado a +549…), email, contraseña (8+) y aceptación de términos; "Ya tengo cuenta" con email y contraseña, y enlace por email como alternativa; botón "Tu cuenta" en el inicio. Tabla `public.perfiles` (RLS: solo la persona) y RPC `guardar_perfil`/`mi_perfil`/`normalizar_celular`. Mensajes honestos para límite de emails y errores de Auth. Privacidad y Seguridad actualizadas. Investigación de Uber Eats/PedidosYa/Rappi en `docs/REGISTRO.md`.
- **Verificado:** 116 tests, typecheck, e2e 18/18 y 29/29, formulario en iPhone contra la base real (validaciones y error de límite de emails), perfil guardado en la base.
- **Resuelto (2026-11-26):** el dueño cambió Site URL/Redirect URLs y apagó "Confirm email" (`mailer_autoconfirm: true`). La cuenta se crea al instante con `signUp`; lo hecho sin cuenta pasa con `preparar_traspaso`/`completar_traspaso` (token de un solo uso, 15 min; migración `20261202040000_traspaso_sesion.sql`). Si la confirmación se vuelve a prender, la app usa el enlace por email (ya apunta a producción).
- **Verificado en producción (iPhone):** favorito sin cuenta → crear cuenta ("Listo, creaste tu cuenta") → favorito en la cuenta → cerrar sesión → entrar en otro dispositivo con contraseña (favorito visible) → contraseña mala ("no coinciden") → email repetido ("Ya hay una cuenta…"). Sin errores de JavaScript. En la base: no anónima, confirmada, perfil y traspaso auditado.
- **Pendiente:** "Olvidé mi contraseña" (necesita SMTP propio; el correo de fábrica tiene límite por hora). Con "Confirm email" apagado no se comprueba que el email sea de la persona.
- **Datos de prueba:** quedaron 3 sesiones anónimas de prueba con perfil "Prueba Tuki" (celular +5493492123456) y emails @mailinator.com pendientes.

## Dominio tuki-app.com.ar y emails por Brevo (2026-11-28)
- **Dominio:** `tuki-app.com.ar` (NIC Argentina, delegado a `ns1/ns2.vercel-dns.com`, zona DNS en Vercel). `www` y `http` redirigen al dominio principal (`vercel.json`). `tukiapp-gamma.vercel.app` sigue funcionando.
- **Emails de Auth:** SMTP propio de Brevo (`smtp-relay.brevo.com:587`), remitente `no-responder@tuki-app.com.ar`. Dominio autenticado en Brevo con brevo-code, DKIM (`brevo1/2._domainkey`), DMARC (`p=none`) y subdominios de marca (`send`, `r.send`, `img.send`), cargados en el DNS de Vercel. Plan gratis: 300 emails/día.
- **Supabase Auth:** Site URL `https://tuki-app.com.ar`; Redirect URLs incluyen `https://tuki-app.com.ar/**` y la de vercel.app. "Confirm email" apagado (cuentas al instante).
- **Verificado (prueba real):** recuperar contraseña → email desde `no-responder@tuki-app.com.ar` → enlace (con seguimiento de clics de Brevo) → `https://tuki-app.com.ar/nueva-clave`. Cuentas de prueba borradas.
- **Pendiente:** textos de los emails de Auth en español (Supabase → Authentication → Email Templates).

## Turnos: aviso por WhatsApp y panel del comercio (2026-11-28)
- Tuki no envía WhatsApp automático. Al reservar, el cliente ve "Avisar a <negocio> por WhatsApp" con el mensaje escrito (servicio, día, hora y su nombre) y lo envía él.
- Modo Comercio → Resumen → **Turnos** (`/comercio/turnos`): próximos y últimos 7 días, con nombre y celular del cliente (si creó cuenta) y botón para escribirle por WhatsApp. RPC `comercio_turnos` (migración `20261202050000_comercio_turnos.sql`), solo equipo del local o Atención. Privacidad actualizada.
- Actividad del cliente: "Cancelar" dentro de la tarjeta del turno, con confirmación; bajada "Tus pedidos y turnos, y en qué están."
- Verificado con agente y pruebas en producción/local: crear cuenta → cerrar sesión → entrar → reservar Eventos de Desde Arriba → enlace de WhatsApp con mensaje → turno en Actividad → cancelar con confirmación; cliente reserva + encargado canjea código + panel muestra el turno con nombre y celular. Datos de prueba borrados.
- Desde Arriba: código de encargado de un solo uso generado para el dueño (vence 2026-12-05).
- **Actualización:** Desde Arriba no toma turnos online (`locales.reserva_turnos = false`, migración `20261202060000_locales_sin_turnos.sql`). Sus servicios se listan para consultar por WhatsApp con mensaje escrito; `turnos_libres` no ofrece horarios y `reservar_turno` rechaza para esos locales; la pantalla de turno muestra "no toma turnos por Tuki"; el panel del comercio oculta "Turnos". El encabezado ya no dice "Solo retiro" en locales sin productos.

## Auditoría 28/11/2026
- **Base de datos (advisors de Supabase):** 48 índices nuevos para claves foráneas sin índice; políticas de lectura duplicadas de `servicios` y `turnos` unificadas (mismo acceso, una evaluación por fila); clave primaria en `ops.metrics_15m`; `search_path` fijo en 4 funciones de `ops`. Migración `20261203000000_auditoria_indices_politicas.sql`. Quedan solo avisos informativos (índices aún sin uso, tablas internas de `ops` sin políticas a propósito).
- **Pendiente del dueño (panel de Supabase → Authentication):** activar "Leaked password protection" (rechaza contraseñas filtradas; puede requerir plan Pro).
- **Aceptado a propósito:** `turnos_libres` se puede consultar sin sesión (muestra horarios libres, sin datos personales); `pg_trgm` y `pg_net` siguen en `public` (moverlos puede romper la búsqueda; sin riesgo real).
- **Expo:** `expo` 58.1.0, `expo-router` 58.0.33, `expo-dev-client` 58.0.22, `expo-splash-screen` 58.0.15; dependencias duplicadas eliminadas; `expo-doctor` 20/20. `npm audit`: 3 moderadas en `minimatch` dentro de herramientas de compilación de Expo (no llegan a la app).
- **Búsqueda sin acentos:** "botín" daba 0 resultados porque los productos están cargados sin tilde (y al revés con "cafe" / "Café"). Ahora el servidor compara sin acentos ni mayúsculas (`public.sin_acentos` + índices trigram de expresión): "botín" → 173 en Red Sport; la consulta bajó de 127 ms a 1 ms. Migración `20261203010000_busqueda_sin_acentos.sql`.
- **Cuenta:** borrado completo verificado; página pública `/legal/eliminar-cuenta`.
- **Pruebas:** dominio 119/119, typecheck OK, e2e compra 18/18 y modos 29/29, bundle Android y web OK.

## Rubros del inicio rediseñados (28/11/2026)
- Antes: seis tarjetas pastel fijas (varias decían "Sin locales") y una lista larga de 14 categorías con guiones grises. Ahora: título "Rubros" y una fila deslizable (grilla en tablet y escritorio) con **solo los rubros que tienen locales**, ícono Lucide propio por rubro y nombre corto ("Comidas", "Ropa y calzado", "Eventos y fotos"). El elegido queda en azul marino; tocarlo de nuevo quita el filtro. Lector de pantalla: nombre completo y cantidad de locales.
- "Fotografía y Video" pasó de Tecnología a **Eventos y Turismo** (cliente y tabla `rubros`). Desde Arriba aparece en "Eventos y fotos".
- e2e de compra actualizado al comportamiento nuevo (18/18); modos 29/29; sin desborde a 320, 390 y 1280 px.

## Revisión visual del inicio y las tiendas (28/11/2026)
- **Barra inferior:** las etiquetas Inicio/Actividad/Ayuda salían cortadas abajo (el alto por defecto le dejaba 7 px a una línea de 16 px). Alto explícito 68 px + zona segura; medido: la etiqueta ocupa sus 16 px.
- **Íconos:** Comidas pasa de porción de pizza a cubiertos; Eventos y fotos, de entrada a cámara; el carrito, de caja con tilde (que significa "retiro") a bolsa. Revisados todos los rubros: canasta (Almacén), corazón con pulso (Salud), tijera (Belleza), remera (Ropa), sillón (Hogar), llave (Arreglos), auto, huella, celular, pesa, birrete (Cursos), maletín (Profesionales).
- **Carrito del encabezado:** sin productos es un ícono más; con productos se resalta en azul marino con la cantidad.
- **Tarjetas de comercio:** de tarjetas de ~280 px de alto (entraban dos por pantalla, unas con logo y otras con foto de un producto) a filas compactas de 96 px con miniatura cuadrada pareja (logo sobre blanco, logo redondo recortado o foto de comida).
- **Red Sport:** abría con barbijos porque la carta se ordenaba de menor a mayor precio. En catálogos de más de 60 productos ahora sale lo disponible y con foto primero, en orden variado y estable (zuecos, vestidos, zapatillas…). Las cartas chicas siguen por precio. Migración `20261203030000_orden_menu_variado.sql`.
- **Desde Arriba:** los servicios muestran su descripción en lugar de repetir "Consultar precio" con el mismo ícono en cada fila; la indicación de WhatsApp va antes de la lista.
- Pruebas: typecheck OK, e2e 18/18 y 29/29, sin errores de JavaScript.

## Perfil y direcciones (30/11/2026)
- **Error al guardar una dirección nueva:** la app no mandaba `p_id` (iba `undefined`) y el servidor exige ese parámetro, así que crear siempre fallaba ("Algo falló de nuestro lado"); editar sí andaba. Ahora se manda `null` explícito. El mismo error estaba en Administración al crear anuncios, promociones y zonas: corregido. Revisadas todas las llamadas con parámetros opcionales: el resto tiene valor por defecto en el servidor.
- **"Sí / No" sin explicación:** el control segmentado ocultaba su etiqueta. En direcciones ahora es una casilla "Usarla como dirección principal" con su aclaración; en Administración los Sí/No muestran la etiqueta (`etiquetaVisible`). Nuevo componente `Casilla` (checkbox accesible, 48 px), también usado para aceptar términos al crear la cuenta.
- **Perfil (`/perfil`):** foto opcional, nombre, apellido, celular y fecha de nacimiento opcional (DD/MM/AAAA con máscara). Se entra desde "Tu cuenta" (encabezado con foto o iniciales) y el avatar aparece arriba en el inicio. Validación en el servidor: `actualizar_perfil` (crea el perfil si la cuenta entró con enlace, pidiendo aceptar términos) y `guardar_foto_perfil`.
- **Fotos:** bucket `avatares` (lectura pública, 1 MB, JPEG/PNG/WebP); cada cuenta con email solo escribe `{su id}/perfil.jpg` (las sesiones sin cuenta no pueden subir). La app recorta al cuadrado y comprime a 400 px JPEG (~6–40 KB). Galería del sistema sin pedir permiso; sin cámara ni micrófono (`app.json`). Al borrar la cuenta se borra la foto.
- Privacidad, página de eliminación y tabla de seguridad de datos de las tiendas actualizadas.
- **Pruebas:** dominio 122/122 (fechas e iniciales), e2e compra 18/18 y modos 29/29, `expo-doctor` 20/20, bundle Android OK. Recorrido real `e2e/perfil.cjs` contra producción: crear cuenta → perfil → foto (5,7 KB, pública 200) → dirección nueva guardada → avatar en el inicio → borrar cuenta (la foto deja de existir). Cuentas de prueba eliminadas.

## Android: APK de prueba (30/11/2026)
- Primera compilación nativa con EAS Build (plan gratis), perfil `prueba` (APK de distribución interna, sin Play Console). Cuenta Expo `experiencia-tukis-team`, proyecto `tuki-bdt191cufrclzrx-i6yny` (slug y dueño alineados en `app.json`). Keystore generado y guardado por Expo.
- Build `c34e9bc9-0f16-4314-90a2-fbe8f526c96c`: terminado. Nueva versión: `cd apps/vecino && npx eas-cli@latest build --platform android --profile prueba`.
- Pendiente: probarla en el teléfono del dueño (primera prueba nativa real).
