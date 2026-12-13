# Estado de Tuki (turnos y reservas)

Última actualización: 12/12/2026.

> **Cómo leer este archivo.** La sección "Estado vigente" es la única que describe el estado actual. Todo lo que está debajo es el **registro histórico** de cada etapa y puede contradecirla; ante una diferencia, vale "Estado vigente". Las secciones viejas que ya no se cumplen llevan la marca **(DESACTUALIZADO)** en el título.

## Cartel en todas las pantallas · fase 7: auditoría final (13/12/2026, rama `claude/determined-bell-vh0g7u`)

La fase 6 está en `main` desde `0c97674`.

### Cómo se midió
- Medición de laboratorio, no de campo. Script con Playwright sobre `next build` + `next start` y el mock de Supabase.
- Condiciones:
  - pantalla de 360x780 táctil;
  - CPU 4 veces más lenta;
  - red de 150 ms y 1,6 Mb/s de bajada;
  - caché fría en cada ruta.
- Qué se registra:
  - JS: bytes comprimidos de los scripts que bajó la ruta;
  - "Chunk GSAP/Lenis": si se pidió el chunk de la portada, si existe `window.gsap` o una clase `lenis`;
  - canvas: cantidad de elementos `<canvas>`;
  - INP: es aproximado. Es la interacción más larga después de un toque en el título y una tecla.
- Sin datos reales de personas usuarias: LCP, CLS e INP de campo **sin medir**.

### Ronda 1

| Ruta | JS (KB, comprimido) | Scripts | Chunk GSAP/Lenis | canvas | LCP (ms) | CLS | INP aprox. (ms) | Errores de consola |
|---|---|---|---|---|---|---|---|---|
| `/` | 329 | 17 | sí | 3 | 1004 | 0.000 | 88 | 0 |
| `/explorar` | 243 | 13 | no | 0 | 976 | 0.000 | 32 | 0 |
| `/reservar` | 243 | 13 | no | 0 | 808 | 0.000 | 24 | 0 |
| `/v/cancha-del-parque-escritorio` | 243 | 13 | no | 0 | 860 | 0.000 | 24 | 0 |
| `/reservar/turno?…` | 304 | 20 | no | 0 | 840 | 0.000 | 32 | 0 |
| `/reserva/[codigo]` | 250 | 13 | no | 0 | 860 | 0.000 | 32 | 0 |
| `/ingresar` | 278 | 16 | no | 0 | 800 | 0.000 | 32 | 0 |
| `/registro` | 245 | 13 | no | 0 | 836 | 0.000 | 24 | 0 |
| `/torneos` | 302 | 19 | no | 0 | 828 | 0.000 | 24 | 0 |
| `/buscar-equipo` | 245 | 13 | no | 0 | 828 | 0.096 | 24 | 0 |
| `/privacidad` | 241 | 12 | no | 0 | 828 | 0.000 | 24 | 0 |
| `/terminos` | 241 | 12 | no | 0 | 852 | 0.000 | 24 | 0 |
| `/registrar-local` | 261 | 13 | no | 0 | 2036 | 0.006 | 24 | 0 |
| `/no-existe` | 254 | 14 | no | 0 | 748 | 0.000 | 16 | Failed to load resource: the server responded with a status of 404 (Not Found) |
| `/mi-perfil` | 277 | 16 | no | 0 | 2236 | 0.638 | 24 | 0 |
| `/mis-turnos` | 307 | 20 | no | 0 | 2468 | 0.357 | 24 | 0 |
| `/panel` | 323 | 22 | no | 0 | 1792 | 0.004 | 24 | 0 |
| `/panel/turnos` | 323 | 22 | no | 0 | 2048 | 0.004 | 16 | 0 |
| `/panel/caja` | 323 | 22 | no | 0 | 2732 | 0.004 | 24 | 0 |
| `/panel/clientes` | 323 | 22 | no | 0 | 2740 | 0.004 | 24 | 0 |
| `/panel/torneos` | 323 | 22 | no | 0 | 2912 | 0.004 | 24 | 0 |
| `/panel/local` | 323 | 22 | no | 0 | 3172 | 0.026 | 32 | 0 |
| `/admin` | 275 | 15 | no | 0 | 2224 | 0.000 | 24 | 0 |

Hallazgos:
1. `/mi-perfil` (CLS 0,64) y `/mis-turnos` (0,36). Mientras el contenido del cliente revisaba la sesión, el pie quedaba a 282 px de arriba y después saltaba hacia abajo.
2. `/buscar-equipo` (CLS 0,086 con red lenta). El aviso de una línea "Revisando tu sesión…" se reemplazaba por la caja de 186 px de "Publicar una búsqueda".

### Correcciones
- `app/(cliente)/layout.tsx`: el contenido ocupa como mínimo la altura de la pantalla (`min-h-dvh`), así el pie nunca entra en la primera pantalla.
- `BuscarEquipo`: mientras revisa la sesión muestra la misma caja que sin sesión, con el lugar del botón reservado.

### Ronda 2 (después de las correcciones)

| Ruta | JS (KB, comprimido) | Scripts | Chunk GSAP/Lenis | canvas | LCP (ms) | CLS | INP aprox. (ms) | Errores de consola |
|---|---|---|---|---|---|---|---|---|
| `/` | 329 | 17 | sí | 3 | 976 | 0.000 | 136 | 0 |
| `/explorar` | 243 | 13 | no | 0 | 992 | 0.000 | 24 | 0 |
| `/reservar` | 243 | 13 | no | 0 | 844 | 0.000 | 24 | 0 |
| `/v/cancha-del-parque-escritorio` | 243 | 13 | no | 0 | 864 | 0.000 | 32 | 0 |
| `/reservar/turno?…` | 243 | 13 | no | 0 | 856 | 0.000 | 24 | 0 |
| `/reserva/[codigo]` | 250 | 13 | no | 0 | 880 | 0.000 | 24 | 0 |
| `/ingresar` | 245 | 13 | no | 0 | 824 | 0.000 | 24 | 0 |
| `/registro` | 245 | 13 | no | 0 | 836 | 0.000 | 24 | 0 |
| `/torneos` | 241 | 12 | no | 0 | 844 | 0.000 | 32 | 0 |
| `/buscar-equipo` | 245 | 13 | no | 0 | 828 | 0.086 | 24 | 0 |
| `/privacidad` | 241 | 12 | no | 0 | 836 | 0.000 | 24 | 0 |
| `/terminos` | 241 | 12 | no | 0 | 836 | 0.000 | 24 | 0 |
| `/registrar-local` | 261 | 13 | no | 0 | 2000 | 0.006 | 24 | 0 |
| `/no-existe` | 254 | 14 | no | 0 | 712 | 0.000 | 24 | Failed to load resource: the server responded with a status of 404 (Not Found) |
| `/mi-perfil` | 245 | 13 | no | 0 | 2248 | 0.000 | 24 | 0 |
| `/mis-turnos` | 246 | 13 | no | 0 | 2444 | 0.000 | 24 | 0 |
| `/panel` | 323 | 22 | no | 0 | 1912 | 0.004 | 24 | 0 |
| `/panel/turnos` | 323 | 22 | no | 0 | 1964 | 0.004 | 16 | 0 |
| `/panel/caja` | 323 | 22 | no | 0 | 2768 | 0.004 | 24 | 0 |
| `/panel/clientes` | 323 | 22 | no | 0 | 2800 | 0.004 | 24 | 0 |
| `/panel/torneos` | 323 | 22 | no | 0 | 3020 | 0.004 | 24 | 0 |
| `/panel/local` | 323 | 22 | no | 0 | 3228 | 0.026 | 24 | 0 |
| `/admin` | 275 | 15 | no | 0 | 2236 | 0.000 | 32 | 0 |

- Mediciones repetidas de CLS:
  - `/mi-perfil` y `/mis-turnos`: 0 en 4 de 4 corridas;
  - `/buscar-equipo` con red lenta: 0,009 en 3 de 3.
- GSAP, Lenis y canvas aparecen solo en `/`. El chunk `45cm9dwco0mmh.js` es el único del build que contiene GSAP o Lenis. Ninguna otra ruta lo pide.
- Las variaciones de LCP e INP entre rondas son ruido de la máquina: no se tocó nada que los afecte.
- El único error de consola es el 404 esperado del propio documento en `/no-existe`.

### Qué sigue pendiente (fuera del alcance de presentación)
- LCP del panel: 1,9 a 3,2 s en laboratorio.
  - El primer contenido útil se pinta a ~0,85 s.
  - El elemento de LCP final es un texto que llega después de que el navegador obtiene la sesión y los datos.
  - Bajarlo pide renderizar la sesión en el servidor: es un cambio de arquitectura.
- `/mi-perfil`, `/mis-turnos` y `/registrar-local` tienen el mismo patrón (2,0 a 2,4 s).
- JS común de ~241 KB comprimidos en todas las rutas.
  - Es el piso de Next.js, React y el cliente de Supabase.
  - La portada suma ~88 KB por GSAP y Lenis.
  - El panel suma ~80 KB.
- Aviso de compilación de Turbopack por lectura dinámica de archivos en `src/lib/legal.ts`. Viene de antes de esta serie; no rompe nada.

### Verificación
- typecheck ✓, lint ✓, build ✓, `npm test` 112/112 ✓.
- e2e completo: **61 pasaron, 1 omitida, 0 fallaron**.
- Capturas de las pantallas tocadas: `docs/capturas/cartel-final-*` (buscar equipo, mi perfil y 404 en 360 y 1440, claro y oscuro), sin desborde.

## Cartel en todas las pantallas · fase 6: administración, nivel C (12/12/2026, rama `claude/determined-bell-vh0g7u`)

La fase 5 está en `main` desde `dc391ab`. Solo presentación: sin cambios en rutas, RPC, permisos ni migraciones.
- `components/admin/comun.tsx`: `BOTON_ACCION` es ahora el botón secundario del kit y `TITULO_SECCION` pasa a 24 px.
- `PanelAdmin`:
  - título a 24 px;
  - "Volver a la web" y "Cerrar sesión" usan botones del kit;
  - secciones con radio de 4 px y transición de 150 ms.
- Filtros de `Clubes`: pasan a `ct-chip` con tilde, así el elegido no depende solo del color.
- Ajustes de escala:
  - `Inicio`: las métricas a 24 px y las acciones rápidas a 16 px;
  - `Auditoria`: los identificadores en mono a 14 px;
  - `Usuarios`: la clave temporal a 24 px, sin palabras gigantes en nivel C.
- Radios grandes a 4 px en tarjetas, el campo de motivo y la clave temporal.
- Verificación:
  - typecheck ✓, lint ✓, build ✓;
  - e2e completo: **61 pasaron, 1 omitida, 0 fallaron**.
- Capturas `docs/capturas/cartel-admin-*`: Inicio, Clubes, Usuarios y Ajustes de 360 a 1440 en claro y oscuro, más 320 y 2560 en Inicio. Medido en todas:
  - desborde 0;
  - tamaños 14/16/24 px;
  - sin controles de menos de 48 px;
  - sin sombras;
  - sin transiciones de más de 150 ms;
  - sin errores de consola.
- Para capturar se dio el rol `admin_general` a la persona de prueba en la base local `tuki_e2e`, igual que hace el e2e. El remoto no se tocó.

## Cartel en todas las pantallas · fase 5: panel del local, nivel C (12/12/2026, rama `claude/determined-bell-vh0g7u`)

La fase 4 está en `main` desde `70d31fb`. Solo presentación: sin cambios en rutas, RPC, validaciones ni migraciones.
- `components/panel/datos.ts`:
  - `CAMPO`, `ETIQUETA`, `BOTON_PRIMARIO` y `BOTON_SECUNDARIO` ahora apuntan a las clases del kit (`ct-campo`, `ct-etiqueta`, `ct-boton`), sin sombra;
  - `METRICA` pasa a borde de 2 px y radio de 4 px;
  - el admin usa las mismas constantes, así que se adelanta parte de la fase 6.
- Barrido del panel (sin `AltaLocal`, que ya estaba en fase 3):
  - botones con píldora a `ct-boton` (4 primarios y 2 secundarios);
  - 53 radios grandes a `rounded-sm`;
  - 20 transiciones de 300 ms a 150 ms;
  - títulos a 24 px y textos de 18 a 16 px;
  - las etiquetas de 12 px de la grilla de turnos y de la barra inferior pasan a 14 px.
- Acciones destructivas (borrar torneo, quitar inscripto, ocultar reseña): nueva variante `ct-boton--peligro-lleno`.
- Detalles:
  - `Controles`: el segmento elegido va en marca, sin sombra y sin transición con movimiento reducido;
  - el aviso flotante de `Shell` cambia la sombra por un anillo del color de fondo;
  - el título de `CabeceraVista` va a 24 px en negrita.
- Verificación:
  - typecheck ✓, lint ✓, build ✓;
  - e2e completo: **61 pasaron, 1 omitida, 0 fallaron**.
- Capturas `docs/capturas/cartel-panel*`: Hoy, turnos, caja, clientes, torneos y mi local, de 360 a 1440 en claro y oscuro, más 320 y 2560 en Hoy. Medido en todas:
  - desborde 0;
  - tamaños 14/16/24 px;
  - sin controles de menos de 48 px;
  - sin sombras;
  - sin transiciones de más de 150 ms;
  - sin errores de consola.
- Detalles a revisar:
  - en 320 las etiquetas de la barra inferior entran justas;
  - la grilla de turnos se desplaza a lo ancho dentro de su contenedor, igual que antes.

## Cartel en todas las pantallas · fase 4: estados, 404 y errores (12/12/2026, rama `claude/determined-bell-vh0g7u`)

La fase 3 está en `main` desde `71ace91`. Esta fase se publica con autorización del dueño.
- Ilustraciones de línea en `components/cartel/Ilustracion.tsx`, armadas solo con `PlanoCancha` y `Pelota`:
  - vacío: cancha de pádel con la pelota en un rincón;
  - error: la pelota quedó en la red de tenis;
  - 404: la pelota se fue de la cancha de fútbol 5;
  - sin personas, sin degradados, sin texto en el SVG y con `aria-hidden`.
- `PantallaEstado`: bloque de marca con antetítulo, título (24 px, 40 desde 640), texto, acciones del kit e ilustración. La usan:
  - `app/not-found.tsx` (con logo) y el nuevo `app/(cliente)/not-found.tsx`, dentro del menú y el pie. Los `notFound()` de `/v/[slug]` y `/torneos/[id]` ahora conservan la navegación;
  - `app/error.tsx` (con logo) y `app/(cliente)/error.tsx`;
  - `app/global-error.tsx` replica el mismo diseño sin depender del resto de la app. "Volver al inicio" es un enlace común a propósito, con la excepción de lint comentada: recarga todo.
- `app/panel/error.tsx` y `app/admin/error.tsx` siguen usando `EstadoError` (nivel C: sin bloque ni sombra).
- Componentes compartidos:
  - `EstadoVacio` y `EstadoError`: ilustración de línea, título a 16 px, botones del kit, borde de 2 px. Sirven en los tres niveles. `EstadoVacio` ya no recibe `icono`: se quitó de los 17 usos;
  - `Esqueleto`: radios de 4 px y borde de 2 px;
  - `EsqueletoCabecera` nuevo para la carga de `/v/[slug]`;
  - `mi-perfil` y `mis-turnos` cargan con su misma cabecera.
- e2e:
  - `e2e/estados.spec.ts` nuevo: la ruta inexistente y el local inexistente responden 404 real, con título, salidas e ilustraciones ocultas a lectores, y el local inexistente conserva el menú;
  - `base.ts` suma `esperar404(url)`: una prueba que visita un 404 a propósito declara la URL, y solo se ignora el aviso del navegador por el 404 de ese documento exacto.
- Verificación:
  - typecheck ✓, lint ✓, `npm test` 112/112 ✓, build ✓;
  - e2e completo: **61 pasaron, 1 omitida, 0 fallaron**. A esta hora también pasó "reseñas…".
- Capturas `docs/capturas/cartel-{404,404-local,error-ruta,error-raiz,estados}-*`:
  - de 320 a 2560 y claro/oscuro en el 404;
  - sin desborde, hasta 4 tamaños;
  - los errores y estados se capturaron con rutas temporales que lanzan un error, borradas antes del commit;
  - en consola solo aparecen el 404 o 500 del propio documento y el error lanzado a propósito.

## Cartel en todas las pantallas · fase 3: cuenta y comunidad (12/12/2026, rama `claude/determined-bell-vh0g7u`)

La fase 2 está en `main` desde `c992448`, y esta fase también se publica, ambas con autorización del dueño. Esta fase es solo presentación (nivel B): no cambiaron formularios, validaciones ni llamadas.
- Cabecera de bloque compacta, alineada a la columna del contenido, en:
  - `/ingresar` y `/registro` (`FormularioCuenta`);
  - `/mi-perfil` y `/mis-turnos`;
  - `/buscar-equipo`;
  - `/torneos` y `/torneos/[id]`, con volver dentro de la cabecera;
  - `/terminos` y `/privacidad`: el título sale de la primera línea `# ` del documento;
  - `/registrar-local`, con volver al inicio. Ahí el h1 es siempre "Registrar mi local"; el aviso sin sesión pasó a h2.
- Campos y botones del kit en `MiPerfil`, `MisTurnos`, `BuscarEquipo`, `AltaLocal`, `CalificarTurno` e `InscribirEquipo`. `AltaLocal` ya no usa las clases del panel, que es nivel C.
- `ReprogramarTurno` no se tocó, como pide la especificación.
- Tamaños: 18, 20 y 30 px pasaron a 16 o 24; los títulos de los documentos legales, a 24.
- `/torneos` tiene un `loading.tsx` propio con la misma cabecera.
- `/ciudad` es una redirección a `/reservar`: no tiene pantalla.
- Verificación:
  - typecheck ✓, lint ✓, build ✓;
  - e2e completo: 51 pasaron, 1 omitida, 4 no corrieron, 2 fallaron. Las fallas son "reseñas…", que depende de la hora;
  - después de los últimos ajustes, `alta-local` y `csp` sin "reseñas": 42/42 ✓.
- Capturas `docs/capturas/cartel-{ingresar,registro,mi-perfil,mis-turnos,buscar-equipo,torneos,torneo,terminos,privacidad,registrar-local}-*`:
  - de 320 a 2560 en las pantallas críticas, claro y oscuro;
  - sin desborde, consola limpia, ningún control de menos de 48 px;
  - hasta 4 tamaños de letra.
- La página 404 todavía usa un título de 48 px: se resuelve en la fase 4.

## Cartel en todas las pantallas · fase 2: listado y ficha del local (12/12/2026, rama `claude/determined-bell-vh0g7u`)

Las fases 0 y 1 están en `main` desde `9af2f6b`, con autorización del dueño. Esta fase es solo presentación: no cambiaron las consultas, los filtros ni los enlaces de reserva.
- `/reservar`, adonde redirige `/explorar`:
  - cabecera de bloque compacta alineada a la columna del contenido, con planos de fútbol 5 y pádel;
  - deportes y "Techada" como chips del kit, con `aria-pressed` o radio y una tilde visible (no solo color);
  - selects del kit; error y vacío con borde de 2 px;
  - tarjetas con el plano de línea del deporte sobre bloque, en lugar del logo a color;
  - `loading.tsx` con la misma cabecera, para que no salte.
- `/v/[slug]`:
  - cabecera de bloque con volver, nombre, logo, dirección, franja horaria, reseñas en amarillo, "desde" en amarillo y planos de los deportes del local;
  - acciones "Ver horarios" (ancla a los horarios) y WhatsApp del local;
  - "Cómo llegar" y "Compartir" como botones secundarios;
  - los horarios llevan el paso 1 de 3 (Horario) y casilleros `ct-turno`. Libre: borde marca, y al pasar se levanta con sombra dura; sin movimiento si se pidió movimiento reducido. Ocupado: punteado, fondo hundido, ícono y texto;
  - sin la banda con el logo del deporte cuando no hay foto;
  - el título del torneo pasó de 18 a 16 px, para no pasar de 4 tamaños.
- `CabeceraBloque`: el prop `lectura` pasó a `ancho: 'lectura' | 'escritorio'`.
- Verificación:
  - typecheck ✓, lint ✓, build ✓;
  - e2e completo: 51 pasaron, 1 omitida, 4 no corrieron, 2 fallaron. Las fallas son "reseñas…", en la línea 394, que depende de la hora; como el archivo es serial, deja sin correr las dos pruebas siguientes;
  - corridas aparte las pruebas de reserva y las de consola y CSP de todas las rutas: 40/40 ✓.
- Capturas `docs/capturas/cartel-{reservar,reservar-vacio,local}-*`:
  - anchos 320 a 2560, claro y oscuro;
  - sin desborde, consola limpia, hasta 4 tamaños (14/16/24/40);
  - sin GSAP, Lenis ni canvas;
  - el chequeo de 48 px solo marca radios y casillas ocultos dentro de etiquetas de 48 px: el objetivo táctil es la etiqueta.

## Cartel en todas las pantallas · fase 1: confirmar, comprobante y turno compartido (12/12/2026, rama `claude/determined-bell-vh0g7u`)

Solo presentación: no cambiaron rutas, RPC, validaciones, lógica de reserva ni la leyenda de seña.
- `/reservar/turno`, `/reserva/[codigo]` y `/t/[token]` (nivel A): cabecera de bloque alineada a la columna de lectura, campos y botones del kit.
- `Progreso` pasó a tres pasos visibles: Horario, Datos, Confirmar. Cada paso tiene número o tilde y texto, y el actual lleva `aria-current="step"`.
- `/reserva/[codigo]` usa `ComprobanteReserva` en modo real, sin sello de ejemplo:
  - etiquetas de estado reales: Esperando seña, Confirmada, Completada, Cancelada, No se presentó, Pendiente de confirmar;
  - el código va a 40 px (se achica hasta 24 px por debajo de 400 px de ancho para no cortarse) con `copiar.tsx`;
  - `ReprogramarTurno`, `CalificarTurno` y cancelar no cambiaron.
- `/t/[token]`: es el enlace público de un turno, sin datos personales ni código. Usa el comprobante sin código; no se agregó ninguna función.
- **Cuenta regresiva: no se hizo.** El flujo no tiene una pantalla de bloqueo con vencimiento: `reservarAccion` bloquea y confirma en el mismo envío, así que no hay un "reservado hasta las…" real que mostrar. El estilo (`ct-cuenta`) queda en el kit para cuando exista.
- `/reservar` (listado) se rediseña en la fase 2, junto con `/explorar`, que redirige ahí.
- e2e:
  - prueba nueva "flujo completo del jugador": buscar, horario, pasos, confirmar, comprobante, consultar por código y cancelar;
  - dos aserciones de `alta-local.spec.ts` ahora leen el estado en el comprobante, porque cambiaron la etiqueta ("Esperando seña") y la estructura.
- Verificación:
  - typecheck ✓, lint ✓, `npm test` 112/112 ✓, build ✓;
  - e2e completo: 51 pasaron, 1 omitida, 4 no corrieron, 2 fallaron. Las fallas son "reseñas…", que depende de la hora; como el archivo es serial, deja sin correr las dos pruebas siguientes;
  - esas pruebas corridas aparte (alta, reserva, flujo completo, código inexistente): 8/8 ✓.
- Capturas `docs/capturas/cartel-{confirmar,comprobante,cancelada,turno-compartido-invalido,reserva-inexistente}-*`:
  - anchos 320 a 2560, claro y oscuro;
  - sin desborde horizontal, consola limpia, ningún control de menos de 48 px;
  - hasta 4 tamaños de letra (14/16/24/40).
- Contraste nuevo, sobre la franja de resumen (bloque con 8 % de `sobreBloque`): `sobreBloque2` 9.12 claro y 6.78 oscuro; `bloqueAcento` 8.35 claro y 9.61 oscuro.

## Cartel en todas las pantallas · fase 0: kit y tokens (12/12/2026, rama `claude/determined-bell-vh0g7u`)

Solo presentación. La portada está en `main` desde `5a0b654`.
- Kit en `components/cartel/` (ver `DISENO.md`, "Niveles"). `LineasCancha.tsx` pasó a `cartel/PlanoCancha.tsx`; la pelota, la planilla, el comprobante y los botones de la portada salen del kit.
- Tokens nuevos `sobreBloque2`, `bloqueAcento` y `sombraDura`; `tokens.css` regenerado; tres pares nuevos en la prueba de contraste.
- Verificación: typecheck ✓, lint ✓, `npm test` 112/112 ✓, build ✓. e2e: 51 pasaron, 1 omitida, 2 no corrieron, 2 fallaron (la prueba "reseñas…" que depende de la hora, igual que antes). Capturas de la portada antes y después: 5 de 6 idénticas, 1 con 50 píxeles de antialias en el selector de ciudad.

## Portada "cartel de club" (12/12/2026, rama `claude/determined-bell-vh0g7u`, sin merge)

Solo presentación: sin migraciones ni cambios en el proyecto remoto.

- `/` se reemplazó por la portada cartel (`components/landing/portada/`): apertura, hero con wordmark por letra, cancha, pelota y paleta arrastrables, sello y tres capas de pelotitas en canvas; franjas cruzadas; 4 pasos (fijos y un paso por gesto de rueda en escritorio); panorama 3:1 con recorrido horizontal; deportes con arco; pizarra para locales con fichas arrastrables; cierre con el comprobante que se imprime. Excepción de diseño documentada en `DISENO.md`.
- Movimiento: `gsap@3.15.0` + `lenis@1.3.27` con `import()` dinámico solo en `/` (`portada/motion/`). Con movimiento reducido no se descarga ese código; sin JavaScript todo el contenido queda visible y quieto (la apertura se oculta por `noscript` y por un respaldo CSS a los 2,2 s).
- La apertura se muestra una vez por sesión (cookie de sesión `tuki_apertura`); en la segunda visita no se renderiza.
- La barra de navegación tiene una variante para `/` (fija, píldoras de papel, Reservar en amarillo desde 400 px, menú en todos los anchos). Se borraron `landing/Hero.tsx` y `landing/useVisible.ts`, que quedaron sin uso.
- "Ver todas las canchas" apunta a `/reservar` (no a `/explorar`, que redirige).

Verificación (salidas reales):
- `npm run typecheck` ✓, `npm run lint` ✓ (0 avisos), `npm test` 108/108 ✓, `npm run build` ✓.
- e2e completo: 51 pasaron, 1 omitida, 2 no corrieron, 2 fallaron: la prueba conocida "reseñas…" (`alta-local.spec.ts:361`), que depende de la hora del día y es anterior a este cambio. `e2e/portada.spec.ts` (7 pruebas × 2 proyectos): 13 pasaron, 1 omitida (la de la rueda es solo de escritorio).
- Capturas en `docs/capturas/portada-{320,360,390,768,1024,1280,1440,2560}.png` (página completa, movimiento reducido) y `portada-*-inicio.png` (primera pantalla con movimiento). Sin desborde horizontal, sin errores de consola y sin objetivos táctiles menores a 48 px en los 8 anchos.
- Rendimiento (`next start` local, CPU ×4, 1,6 Mbps / 150 ms): LCP 916–1072 ms (el h1) en 390 y 1440 px, primera y segunda visita; CLS 0,0000. JS de `/`: 333 KB comprimidos en 18 archivos, de los cuales 54 KB (147 KB sin comprimir) son el motor de movimiento, cargado después de la hidratación.
- Sin medir: rendimiento en un teléfono real y en producción (Vercel); Safari en iPhone (WebKit) no se probó.

## Estado vigente (12/12/2026) · solo Argentina y ciudades desde la dirección

Pedido del dueño: se quitan España y Madrid; queda solo Argentina, y las ciudades aparecen a medida que los locales se registran con su dirección. **Aplicado al remoto el 12/12/2026 y mergeado a `main` con autorización explícita del dueño.** Antes de aplicar se verificó en el remoto: Madrid sin locales y ningún WhatsApp +34. Después: queda solo la ciudad `rafaela`, `crear_local` con la firma nueva (una sola versión, `anon` sin permiso, `authenticated` con permiso) y las restricciones `cities_pais_check` y `cities_moneda_check`. Los avisos de seguridad que muestra el linter sobre `crear_local` y `admin_guardar_ciudad` son el patrón ya existente de RPC `security definer` ejecutables por `authenticated`, que validan la sesión adentro.

### Qué cambió
- Migración `20261210100000_solo_argentina_ciudades_por_direccion.sql`: aborta si hay locales en ciudades fuera de Argentina; borra las ciudades de España (Madrid); `cities.pais` solo `AR` y `moneda` solo `ARS`; índice único por nombre y provincia; WhatsApp solo `+549` (las filas viejas con `+34` se toleran con `NOT VALID`, las nuevas no pasan) en `venues`, `torneo_inscripciones`, `guardar_ficha_local` e `inscribir_equipo`; `admin_guardar_ciudad` solo acepta AR/ARS.
- `crear_local(nombre, slug, direccion, whatsapp, ciudad, provincia, latitud, longitud)`: reemplaza a la versión con `p_zona_horaria`. Valida provincia contra las 24 jurisdicciones (`privado.provincias_argentina()`), ciudad (2 a 80 caracteres, sin `<>` ni control), coordenadas dentro de Argentina y WhatsApp. Si la ciudad (nombre + provincia, sin distinguir mayúsculas) no existe, la **crea** (AR, ARS, `America/Argentina/Buenos_Aires`, slug derivado; si el slug ya lo usa otra provincia, agrega la provincia). Una ciudad que la administración desactivó no se reactiva sola (`ciudad_no_disponible`).
- Autocompletado: `GET /api/direcciones?q=` (`apps/web/src/app/api/direcciones/route.ts`) consulta **Photon** (komoot, OpenStreetMap; gratis, sin clave) desde el servidor, con bbox de Argentina, límite de 40 consultas por minuto por IP (en memoria de cada instancia, no distribuido) y tiempo máximo de 5 s. `packages/core/src/domain/direcciones.ts` convierte la respuesta, descarta lo que no es una dirección argentina completa y normaliza la provincia. `BuscadorDireccion` (combobox accesible: flechas, Enter, Escape, estados buscando, sin resultados, error y sin conexión, con reintento) reemplaza los campos Ciudad y Dirección de `/registrar-local`; si la dirección no aparece, se carga a mano con ciudad y provincia.
- Selector de ciudad: sin grupos por país; solo ciudades activas **con al menos un local publicado** (más Rafaela, la ciudad por defecto); si hay dos con el mismo nombre se agrega la provincia. Admin > Ciudades: sin selectores de país y moneda.
- Se quitaron los textos y ramas de España (moneda EUR, `es-ES`, `+34`, "Rafaela y Madrid").

### Pruebas (12/12/2026, PostgreSQL 16 local; la meta del proyecto es 17)
- SQL, base limpia con todas las migraciones en orden: `reservas.sql`, `fase_1_1.sql`, `fase_2_producto.sql`, `acceso_dni.sql`, `turnos_fijos.sql`, `ciudades_paises.sql` (22 aserciones, incluye `crear_local` creando y reutilizando ciudades), `clave_dni.sql`, `cuentas_dni_servidor.sql`: sin FALLO ni ERROR. Se ajustaron los tests que pasaban zona horaria a `crear_local` o esperaban +34/Madrid porque ese comportamiento se quitó a propósito.
- `npm test` (core): 34 pruebas, 34 OK (13 nuevas de direcciones). `npm run typecheck`, `npm run lint` y `npm run build`: sin errores.
- e2e (Playwright, móvil 360 y escritorio 1280, con Photon simulado en `e2e/supabase-pg.mjs`): 38 OK y 2 fallos de `reseñas: el jugador califica un turno completado…`. Ese fallo **ocurre también sin estos cambios** (se verificó con `git stash` en escritorio): depende de la hora (el turno se fabrica con `now() - 3 horas` y la corrida fue a la 01:10 de Buenos Aires).
- **Photon real, probado el 12/12/2026** con consultas reales desde el contenedor (ver «Mejora de la búsqueda de direcciones» abajo).

### Mejora de la búsqueda de direcciones (12/12/2026, solo código: sin migraciones)
Problema reportado: «Las Violetas 141, Rafaela, Santa Fe» no devolvía nada útil. Causa medida con Photon real: OpenStreetMap tiene la calle Las Violetas en Rafaela pero **no el número 141** (en Argentina casi no hay puertas mapeadas); la primera versión mostraba la calle sin número, mezclaba «Las Heras 141» y no entendía abreviaturas («Bv.» no devolvía nada).
- `analizarConsulta` (core): separa el número, quita comas y expande abreviaturas (Bv., Av., Gral., Cnel., Dr., Pte., Sta., etc.); el tipo de vía no se exige porque las fuentes difieren («Bulevar» y «Boulevard»).
- `combinarSugerencias` (core): cada palabra escrita tiene que aparecer en la calle, el barrio, la ciudad o la provincia (descarta otras calles); un número parcial acepta puertas que empiezan igual; si el mapa no tiene el número, se ofrece la calle con **el número que escribió la persona**, marcada «Calle encontrada, número sin ubicar en el mapa» y **sin coordenadas** (no se inventa precisión); ordena por coincidencia de calle y ciudad y deja primero las puertas exactas.
- `/api/direcciones`: pide solo capas `house` y `street`, hace una segunda búsqueda de la calle sola cuando no hay puerta exacta, reintenta una vez ante cortes del servicio público y guarda en memoria 10 minutos las consultas repetidas.
- Resultado real (Photon, 12/12/2026): «Las Violetas 141, Rafaela, Santa Fe» → una sola sugerencia, «Las Violetas 141 · López, Rafaela, Santa Fe» (aproximada). «Bv. Lehmann 1200 Rafaela» → «Boulevard Guillermo Lehmann 1200». «Belgrano 120 Rafaela» y «Av. Mitre 300 Rafaela» → puerta exacta con coordenadas. «Las Violetas 141» sin ciudad lista una por ciudad; conviene escribir la ciudad.
- Pruebas: `npm test` 45 de 45 (con fixtures con la forma de las respuestas reales), typecheck y lint sin errores, e2e de alta de local 2 de 2 (móvil y escritorio) con el caso de la calle sin número.
- Límite conocido: el servicio público a veces corta alguna consulta (se observó en pruebas); se reintenta y, si falla, la pantalla ofrece reintentar o cargar a mano.

### Skills de diseño y SEO aplicadas (12/12/2026, solo código: sin migraciones)

Se instalaron en `.claude/skills/` (fijadas en `skills-lock.json`): anti-ui-slop, better-typography, oklch-skill, logo-designer, canvas-design, seo-audit y ai-seo. web-design-guidelines ya estaba.

- **Color (oklch-skill):** `packages/core/src/ui/color.ts` convierte a OKLCH y mide contraste WCAG 2 y APCA. `contraste.test.ts` controla 30 pares de texto/fondo por tema. Se corrigieron tres tokens que fallaban, moviendo solo la luminosidad: `tinta3` `#69728A`→`#636C84`, `claro3` `#8E97AA`→`#ABB5C8`, error oscuro `#FF968C`→`#FF9A90`. Los tokens siguen en hex (Safari viejo); `tokens.css` anota cada valor en oklch. Ya no quedan hex sueltos en manifest, themeColor ni la imagen OG.
- **Tipografía (better-typography):** títulos con `text-wrap: balance`, párrafos con `pretty`, `overflow-wrap` en body, subrayados `from-font`.
- **Logo (logo-designer):** favicon, ícono de app y apple-icon pasan a un monograma con la T amarilla sobre azul marino (antes era la palabra completa, ilegible a 16 px). El logo con la palabra TUKI no cambió.
- **Anti-ui-slop:** se sacó el glassmorphism (fondos translúcidos con `backdrop-blur` en menú, panel, hoja y aviso), se cambiaron los círculos numerados de "Cómo reservás" por una lista con filete y se borraron cuatro componentes de landing sin uso (BentoDatos, MicrosBento, SeccionEncabezado, Revelar).
- **web-design-guidelines:** `color-scheme` según el tema, `touch-action: manipulation`, `scroll-margin-top` en anclas, enlace "Saltar al contenido" en el cliente, `overscroll-behavior: contain` en la hoja, `name`/`spellCheck`/`autoComplete` en los campos de datos personales y de local.
- **SEO (seo-audit):** URL canónica en portada, /reservar, /torneos, /buscar-equipo, fichas de local y torneos; `noindex` en ingresar, registro, comprobante y confirmación de turno; títulos y descripciones más específicos.
- **IA (ai-seo):** JSON-LD `Organization` + `WebSite` en la portada y `SportsActivityLocation` en cada local, solo con datos de la base (nombre, dirección, coordenadas, WhatsApp si es público, deportes). Sin precios, reseñas ni puntajes agregados. `/llms.txt` con un resumen del producto.
- **Pieza promocional (canvas-design):** `docs/marca/pieza-grilla-nocturna.png` y `.pdf` (1080×1350), con su filosofía y el script que la genera.


- Probar el autocompletado con Photon real en producción (ver arriba).
- Photon público es de uso razonable y sin garantía de disponibilidad: si hace falta más volumen, alojar una instancia propia (`PHOTON_URL`). La consulta de direcciones sale a un tercero (documentado en `docs/PRIVACIDAD.md`, con [COMPLETAR]).
- Una ciudad nueva sale de lo que el cliente envía y no se verifica contra una fuente externa en el servidor: solo se valida la provincia, el largo y los caracteres. Se muestra al público recién cuando el local se publica, y la administración puede desactivarla desde Admin > Ciudades.
- Editar la dirección de un local ya creado (`/panel/local`) sigue siendo texto libre y no cambia su ciudad.
- Tipos de la base: `database.types.ts` se editó a mano solo para `crear_local`; regenerar con `npx supabase gen types` cuando se aplique la migración.

## Estado vigente anterior (08/12/2026; vale salvo lo que reemplaza la sección de arriba)

### Alta de local, e2e, legales y avisos (tramo del 08/12/2026, rama `claude/optimistic-wright-bd9wd9`)
- **e2e sobre PostgreSQL real.** `apps/web/e2e/supabase-pg.mjs` traduce la API de Supabase (RPC, lecturas REST con embeds y filtros, GoTrue mínimo) a una Postgres con las 35 migraciones; RLS, `security definer` y restricciones son las reales. Reemplaza al mock en memoria (borrado). Variables: `PGHOST/PGPORT/PGUSER/PGPASSWORD`. En la CI corre contra el servicio `postgres:17`.
- **Spec `alta-local.spec.ts`** (móvil y escritorio): registro de una persona → `/registrar-local` → `/panel/local` (datos, ubicación, WhatsApp, cobro, seña 30 %) → cancha con precio y dos duraciones → horarios → tarifa nocturna → publicar → aparece en `/explorar` y `/v/[slug]` → un jugador reserva → el equipo ve el turno, usa "Avisar por WhatsApp", registra la seña a mano (transferencia) → cobra el saldo y aparece en Caja.
- **Qué no cubre:** Storage (fotos y logo), Realtime, el GoTrue real (correo, límites de intentos), casos límite de PostgREST, envío real de WhatsApp, y PostgreSQL 17 en local (acá se probó con 16.15; la CI usa 17).
- **Bugs que encontró el e2e (corregidos):** (1) `EquipoLocal` importaba un módulo con `node:crypto`: el cliente cargaba ~460 KB de polyfills y un `eval` que la CSP bloquea en `/panel/local`. (2) Una reserva con teléfono "+54 9 3492 44-5555" pasaba la validación del formulario pero la base la rechazaba (`bookings_contacto_telefono_check`): ahora se normaliza (`core/domain/telefono.ts`), también en turnos cargados por el equipo y turnos fijos.
- **Seña en Caja (migración 36, 08/12/2026):** la seña cobrada a mano ahora aparece en Caja mediante la vista combinada `caja_movimientos(p_venue_id, p_desde, p_hasta)` (security definer, `search_path` vacío, `privado.puede_administrar`): une `pos_transactions` con una fila sintética por reserva con `sena_cobrada_en` en el rango (tipo `sena`, concepto "Seña del turno"). No se escribe nada en `pos_transactions`, así que el saldo (`registrar_movimiento_caja`, `reprogramar_reserva`, `editar_reserva_panel`) no cambia y un cobro posterior no duplica la seña. Las señas de turnos cancelados se incluyen, marcadas "turno cancelado", y cuentan en los totales por medio. `bookings.sena_registrada_por` (nullable) se completa desde `registrar_sena` hacia adelante; las señas anteriores quedan sin autor. Si una seña vieja no tiene `metodo_pago`, se muestra como efectivo. Los totales de días anteriores ahora incluyen señas: la pantalla lo avisa.
- **Páginas legales:** `/privacidad` y `/terminos` (enlazadas desde el pie) muestran `docs/PRIVACIDAD.md` y `docs/TERMINOS.md` con un aviso visible de borrador mientras queden `[COMPLETAR]`. No se inventó razón social, CUIT ni correos.
- **Aviso por WhatsApp manual:** botón "Avisar por WhatsApp" en el detalle del turno (`core/domain/aviso-whatsapp.ts`): abre `wa.me` al teléfono del cliente con el mensaje de confirmación o de seña pendiente armado. No envía nada solo. No duplica "Enviar por WhatsApp", que comparte el enlace del turno sin destinatario.
- **Auditoría visual:** `node apps/web/e2e/auditoria-visual.mjs <carpeta>` (6 anchos × 2 temas × 15 pantallas). Ver el informe de cierre para resultados y límites.
- **Mercado Pago como medio de cobro:** se deja como está. Para quitarlo haría falta una migración nueva (no escrita) que: cambie el default y el check de `venues.medios_cobro` (hoy `mercadopago|transferencia|efectivo`, default `{mercadopago}`), migre los locales que lo usan, retire `mercado_pago` de los valores de `metodo_pago` y de `venue_payment_accounts.proveedor`, borre `registrar_pago_mercadopago`, y se actualicen `supabase/tests/{ciudades_paises,fase_1_1,reservas}.sql`, la UI (`CobrosLocal.tsx`, `datos.ts`, `reserva/[codigo]/page.tsx`, `lib/ciudad.ts`) y los tipos generados.

### Moderación de reseñas y advisors (migraciones 38 y 39, 09/12/2026, rama `claude/moderacion-advisors`)
- **Migración `20261209100000_moderacion_resenas_torneos` (38):** `reviews` gana `oculta/oculta_en/oculta_por/restaurada_en` (ocultar no borra); `reportes.tipo` admite `resena` y `reportar` tiene la rama (una vez por persona, no la propia, límite diario); `resenas_local` excluye ocultas de listado, promedio y cuenta y devuelve el `id`; `moderar_resena` (titular oculta, admin oculta y restaura; una reseña restaurada por la plataforma no la vuelve a ocultar el titular), `listar_resenas_panel` y `listar_resenas_reportadas` (admin). Torneos: índice único parcial `lower(equipo_nombre)` entre vigentes (un equipo rechazado o cancelado puede volver a anotarse), WhatsApp válido `+549…` o `+34…`, `inscribir_equipo` normaliza el número, `cancelar_inscripcion` (jugador o equipo del local, libera el cupo con bloqueo de fila) y `mis_inscripciones_torneo`.
- **Migración `20261209110000_advisors_indices_politicas` (39):** 20 índices para las claves foráneas sin cobertura, política única de SELECT en `venue_extras` (`"extras visibles"`) y `revoke execute` de `puntaje_local` (sobraba: `resenas_local` ya devuelve promedio y cantidad).
- **Pantallas:** botón "Reportar" por reseña en la ficha (doble toque, pide sesión); `/panel/local` → Reseñas (titular oculta con doble toque, el equipo las ve); `/admin` → Ajustes → Moderación y reportes → Reseñas reportadas (ocultar, restaurar, descartar); `/panel/torneos` cancela inscripciones confirmadas; la ficha del torneo muestra "Tus equipos inscriptos" y permite cancelar. `/torneos/[id]` no publicado responde **404 real** (la lista y su `loading.tsx` pasaron al grupo de rutas `(lista)` para que `notFound()` no quede bajo el Suspense de streaming).
- **Pruebas:** 39 migraciones aplican limpias; las 9 suites SQL en cero (`reservas` 9c/9d, `fase_2_producto` 5c nuevos); concurrencia hold, torneo y cancelación OK; e2e `alta-local.spec.ts` 10/10 (torneos con reinscripción y cancelaciones; reseñas con reporte, ocultar por el titular, ficha sin la reseña y vista de admin que restaura). Los cambios en pruebas existentes son deliberados: el test del equipo rechazado se invirtió (ahora puede reinscribirse), `puntaje_local` ya no existe en las pruebas (se prueba `permission denied`), 'Rechazada' pasó a 'Cancelada' en el e2e y el e2e ahora espera su turno del límite por IP en vez de provocar un 429.
- **Funciones ejecutables (local, tras la 39):** `anon` **11** (era 12 con `puntaje_local`), `authenticated` **96** (92 − 1 + 5 nuevas). Todas son `SECURITY DEFINER` con `search_path` vacío (verificado por catálogo en `reservas.sql` 9d). Las de escritura o con datos personales validan `auth.uid()` o un helper (`puede_administrar`, `es_titular`, `exigir_admin_general`, `puede_gestionar_local`) adentro; ninguna devuelve datos de otras personas salvo las que son públicas por diseño.

| Función(es) | Quién ejecuta | Por qué hace falta | ¿Sobra? |
|---|---|---|---|
| `disponibilidad`, `listar_busquedas`, `listar_torneos`, `resenas_local` | anon + authenticated | Datos públicos de la ficha, el buscador y los torneos publicados; no exponen contactos ni identidad más allá de nombre de pila + inicial. | No |
| `crear_hold`, `confirmar_hold`, `crear_reserva`, `cancelar_reserva`, `consultar_reserva`, `reprogramar_reserva`, `enlace_turno_publico` | anon + authenticated | Reservar sin cuenta: el acceso es por capacidad (código de reserva o token del enlace), no por identidad; cada una valida el código/token adentro y devuelve solo esa reserva. | No (producto: reserva sin cuenta). `reprogramar_reserva` y `enlace_turno_publico` se pueden restringir si se exige cuenta |
| `mi_perfil`, `guardar_perfil`, `mis_locales`, `crear_local`, `calificar_reserva`, `reportar`, `crear_busqueda`, `cambiar_estado_busqueda`, `manifestar_interes`, `retirar_interes`, `inscribir_equipo`, `cancelar_inscripcion`, `mis_inscripciones_torneo`, `contacto_interes`, `crear_enlace_turno`, `revocar_enlace_turno` | authenticated | Acciones de la propia persona (`auth.uid()` adentro); solo leen o escriben filas propias. | No |
| `actualizar_local`, `guardar_ficha_local`, `guardar_horarios_local`, `reemplazar_horarios`, `guardar_recurso`, `guardar_duraciones_cancha`, `guardar_tarifa`, `guardar_extra`, `guardar_categoria`, `guardar_cuenta_cobro`, `registrar_foto_local`, `registrar_logo_local`, `quitar_foto_local`, `ordenar_fotos_local`, `cambiar_estado_local` (2 firmas), `listar_equipo_local`, `agregar_miembro_local`, `cambiar_rol_miembro`, `quitar_miembro_local` | authenticated | Panel del local; validan `puede_administrar`/`es_titular` del local afectado. | Sobra probablemente la sobrecarga `cambiar_estado_local(uuid, text)`: la app solo usa `(uuid, boolean)` (publicar) y `admin_cambiar_estado_local`. No se revocó acá para no romper pruebas que la ejercitan; queda como candidata en una migración propia |
| `cambiar_estado_reserva`, `agregar_extra_reserva`, `editar_reserva_panel`, `registrar_sena`, `registrar_movimiento_caja`, `caja_movimientos`, `crm_clientes_local`, `guardar_cliente_local`, `crear_bloqueo`, `levantar_bloqueo`, `crear_reserva_recurrente`, `convertir_reserva_en_turno_fijo`, `actualizar_turno_fijo`, `pausar_turno_fijo`, `reactivar_turno_fijo`, `extender_turno_fijo`, `liberar_fecha_turno_fijo`, `cancelar_reserva_recurrente` | authenticated | Operación diaria del equipo del local; validan permiso sobre el local de la reserva. | No |
| `guardar_torneo`, `cambiar_estado_torneo`, `listar_torneos_local`, `listar_inscriptos`, `responder_inscripcion`, `listar_resenas_panel`, `moderar_resena`, `responder_interes` | authenticated | Torneos y reseñas del local (titular o equipo); validan el local del objeto. | No |
| `admin_*` (12), `configurar_moderacion`, `guardar_comision`, `guardar_plan`, `cambiar_suscripcion`, `listar_reportes`, `resolver_reporte`, `moderar_foto`, `moderar_logo`, `moderar_busqueda`, `moderar_torneo`, `listar_resenas_reportadas` | authenticated (solo super admin pasa) | Administración de plataforma; cada una empieza con `privado.exigir_admin_general()` o `es_super_admin()` y rechaza al resto con `permiso_denegado`. `admin_soy_admin_general` devuelve solo un booleano propio. | No: se ejecutan como `authenticated` porque el rol de la base es el mismo; el permiso real se valida adentro |
| `puntaje_local` | (nadie, revocada en la 39) | Redundante con `resenas_local`. | Sí, revocada y probada (`permission denied`) |

- **Seis tablas con RLS y sin políticas, intencionales** (acceso solo por RPC `security definer` o por service role): las que el advisor lista como `rls_enabled_no_policy`, incluidas `privado.clave_dni` y `cliente_local`. Sin política, `anon` y `authenticated` no pueden leer ni escribir directo; las funciones, que corren como dueño, sí.
- **Sesiones anónimas:** `grep -rn signInAnonymously` sobre `apps/` y `packages/` no encuentra ningún uso: la app no inicia sesión anónima (reservar sin cuenta usa RPC `anon` con código, no una sesión). `/auth/v1/settings` del remoto informa `anonymous_users: true`, y por eso el advisor marca 22 políticas como accesibles a anónimos. No hay API de gestión disponible en esta sesión (sin token), así que el paso es del dashboard: **Authentication → Sign In / Providers → "Allow anonymous sign-ins" → desactivar → Save**. Con eso, `auth.uid()` nunca es de una sesión anónima. Tampoco está activa la protección contra contraseñas filtradas (Authentication → Sign In / Providers → Email → "Prevent use of leaked passwords", requiere plan Pro; Tuki ingresa con DNI y clave de 6 dígitos vía el servidor, así que la protección de Supabase Auth sobre contraseñas no cubre ese flujo).
- **Advisors del remoto, ANTES (09/12/2026, tras la 37):** seguridad: `anon_security_definer_function_executable` 12, `authenticated_security_definer_function_executable` 92, `auth_allow_anonymous_sign_ins` 22, `rls_enabled_no_policy` 6, `extension_in_public` 2, `auth_leaked_password_protection` 1. Rendimiento: `unindexed_foreign_keys` 20, `multiple_permissive_policies` 1 (`venue_extras` SELECT), `unused_index` 5 (índices de volumen cero: se dejan hasta tener tráfico real).
- **Aplicadas al remoto (`eikipkjfbwibdullbjrh`) el 09/12/2026 con autorización del dueño**, tras las 9 suites locales: `moderacion_resenas_torneos` y `advisors_indices_politicas`. Antes se verificó en solo lectura que no había inscripciones duplicadas por `lower(equipo_nombre)` ni WhatsApp inválidos (0 inscripciones, 0 reseñas, 0 reportes de reseña). Verificado después: las 4 columnas de `reviews`, los índices `reviews_venue_visibles_idx` y `torneo_inscripciones_equipo_vigente_uq`, una sola política SELECT en `venue_extras`, y grants (`moderar_resena`, `cancelar_inscripcion`, `mis_inscripciones_torneo`, `listar_resenas_*`, `reportar`: anon false, authenticated true; `resenas_local`: anon y authenticated; `puntaje_local`: ninguno). No se creó ningún dato en producción.
- **Advisors del remoto, DESPUÉS (09/12/2026):** seguridad: `anon_security_definer_function_executable` **11**, `authenticated_security_definer_function_executable` **96** (coinciden con el local), `auth_allow_anonymous_sign_ins` 21, `rls_enabled_no_policy` 6, `extension_in_public` 2, `auth_leaked_password_protection` 1. Rendimiento: `unindexed_foreign_keys` **0** (eran 20), `multiple_permissive_policies` **0** (era 1), `unused_index` 26 (eran 5: los 21 índices nuevos figuran "sin usar" porque todavía no hubo tráfico que los use; es esperable y no se quitan). Quedan los avisos de Auth que solo se cambian en el dashboard (sesiones anónimas, contraseñas filtradas).

### Torneos del local y reseñas (migración 37, 08/12/2026, rama `claude/torneos-resenas`)
- **Migración `20261208100000_torneos_panel_resenas`:** `listar_torneos_local(p_venue_id)` (torneos del local con inscriptos pendientes/confirmados), `guardar_torneo` con validación en servidor (misma firma; fechas, cupos, precio, `cupos_menores_a_inscriptos`, torneo no editable con inscripciones abiertas) y `resenas_local(p_venue_id, p_limite)` (promedio, cantidad y últimas reseñas; autor como nombre + inicial; accesible a `anon`). Todas `security definer`, `search_path` vacío. Permisos de torneos sin cambios: `privado.puede_administrar` (titular y encargado).
- **/panel/torneos** (titular y encargado): crear y editar (deporte, nivel, fechas, cupos, precio, bases), publicar, abrir inscripciones y despublicar (doble toque), ver inscriptos con WhatsApp, confirmar o rechazar (doble toque). Cuarta a sexta pestaña: la barra inferior pasó a 6 columnas.
- **Reseñas:** el jugador califica un turno completado una sola vez (1 a 5 estrellas, comentario opcional) desde `/reserva/[codigo]` y `/mis-turnos`; la ficha `/v/[slug]` muestra promedio, cantidad y últimas reseñas.
- **Pruebas:** SQL ampliadas (`fase_2_producto.sql` 5b, `reservas.sql` 9b), 37 migraciones, 9 suites en cero; concurrencia hold y torneo OK; e2e 42 pasan (dos flujos nuevos, móvil 320 y escritorio). El e2e espera el aviso del límite por IP (10/min) en vez de saltearlo.
- **Hallazgos (CORREGIDOS el 09/12/2026 en la migración 38 y el tramo de moderación):** (1) el nombre de un equipo rechazado no se puede reutilizar: la unicidad incluye canceladas/rechazadas; (2) no hay cancelación de una inscripción ya confirmada; (3) `torneo_inscripciones` valida WhatsApp solo con `+549` (no sirve para España); (4) `/torneos/[id]` de un torneo despublicado responde 200 con la pantalla "no encontrado" (streaming de Next), no 404 real.
- **Moderación de reseñas, lo que faltaba (CONSTRUIDO el 09/12/2026, ver abajo; la respuesta del local sigue sin construirse):** `reportes.tipo` no admite `resena` y `reportar` no tiene esa rama; no hay botón para reportar una reseña; no hay RPC para ocultar o borrar una reseña; el local no puede responder; el admin no tiene vista de moderación; mencionar en `docs/PRIVACIDAD.md` que se publica nombre de pila e inicial.
- **Advisors del remoto (08/12/2026, solo lectura, antes de aplicar la 37), NUEVOS respecto de lo de arriba:** funciones ejecutables por `anon` ahora 11 (suman `enlace_turno_publico`, `listar_busquedas`, `listar_torneos`, `reprogramar_reserva`); por `authenticated` 90 (antes 28); `rls_enabled_no_policy` en 6 tablas (suman `privado.clave_dni` y `cliente_local`, intencionales); `auth_allow_anonymous_sign_ins` (sesiones anónimas habilitadas en Auth); 20 claves foráneas sin índice (antes 14: nuevas `bookings.sena_registrada_por`, `pos_transactions.registrado_por`, `recurring_bookings.*`, `reviews.*`, `venue_blocks.*`, `commission_rules.creado_por`, `busquedas.*`, entre otras); 5 índices sin uso (antes 23); `multiple_permissive_policies` en `venue_extras` (SELECT, authenticated). Sin cambios: `pg_net`/`pg_trgm` en `public`, contraseñas filtradas desactivadas. No se corrigió nada.

### Cobro y seña
- **Mercado Pago está fuera de alcance.** Solo transferencia y efectivo. La seña y el saldo los registra a mano el equipo del local desde `/panel/turnos`.
- **Plazo de seña: 60 minutos** (antes 15). Migración `20261208080000_plazo_sena_60_minutos`, aplicada al remoto (`eikipkjfbwibdullbjrh`) y mergeada a `main` en el commit `8c01812`. El hold de checkout sigue siendo de 7 minutos.
- **Integración con Mercado Pago retirada (08/12/2026):** se borraron la ruta `/api/pagos/mercadopago`, `packages/core/src/domain/pagos.ts` (y su test), `mercadoPagoConfigurado`, las variables `MERCADOPAGO_*` de `.env.example` y los dominios de Mercado Pago de la CSP. Queda en la base la función `registrar_pago_mercadopago` y el valor `mercado_pago`/`mercadopago` en los medios de cobro: son del modelo de datos (las migraciones aplicadas no se editan) y no tienen integración; un local puede cargar el alias de su cuenta como dato de cobro manual.

### Base de datos
- **39 migraciones** en `supabase/migrations/` (la 38 y la 39, ver "Moderación de reseñas y advisors"; la 37, `torneos_panel_resenas`, ver arriba; la 36, `20261208090000_caja_movimientos_sena`, se aplicó al remoto el 08/12/2026 con autorización del dueño; verificado en solo lectura: `caja_movimientos` y `registrar_sena` con `prosecdef = true` y `search_path=""`; `has_function_privilege`: anon false, public false, authenticated true; columna `bookings.sena_registrada_por` presente; `list_migrations` la lista como `20261208230125 caja_movimientos_sena`; sin datos creados). Hasta la 35 el remoto estaba al día (verificado el 08/12/2026 con `list_migrations`; las versiones del remoto llevan otro número de fecha pero el mismo nombre).

| Bloque | Migraciones |
|---|---|
| Pivot a reservas (05/12) | `20261205000000_pivot_reservas_limpieza`, `20261205010000_reservas_esquema`, `20261205020000_reservas_funciones`, `20261205030000_hold_pagos_extras`, `20261205040000_plataforma_1_1` |
| Acceso, roles y producto (06/12) | `20261206000000_acceso_dni_perfil`, `20261206010000_quitar_categoria_sin_uso`, `20261206020000_plataforma_roles_ficha_local`, `20261206030000_fotos_logos_storage`, `20261206040000_compartir_turno_buscadores`, `20261206050000_torneos_reportes`, `20261206060000_quitar_futbol_7_basquet`, `20261206070000_remanente_modelo_anterior`, `20261206080000_clave_dni_servidor`, `20261206090000_servidor_cuentas_dni`, `20261206100000_clave_bloqueo_hasta`, `20261206110000_paises_ciudades`, `20261206120000_zonas_en_listados`, `20261206150000_quitar_futbol_7`, `20261206160000_storage_lectura_equipo`, `20261206170000_whatsapp_espana` |
| Panel del local (07/12) | `20261207001728_guardar_horarios_local`, `20261207005042_turnos_fijos_gestion`, `20261207120000_consultar_reserva_datos_cobro`, `20261207130000_levantar_bloqueo`, `20261207140000_extras_equipo_ve_inactivos` |
| Administración y reprogramación (08/12) | `20261208000000_dni_nie`, `20261208010000_duracion_variable`, `20261208020000_equipo_permisos_titular`, `20261208030000_admin_plataforma`, `20261208040000_guardar_comision_integer`, `20261208050000_reprogramar_reserva`, `20261208060000_consultar_reserva_ids_reprogramar`, `20261208070000_clientes_notas_editar_turno`, `20261208080000_plazo_sena_60_minutos` |

- Antes de `20261205` el remoto conserva unas 60 migraciones del modelo de delivery (`20261124…` a `20261130…`); son historial del remoto y no están en el repo.
- Una migración aplicada no se edita. Ninguna migración nueva se aplica al remoto sin autorización del dueño.

### CI (`.github/workflows/ci.yml`)
Cuatro chequeos, en push a `main` y `claude/**` y en pull requests:
1. **Tipos, pruebas de dominio y tokens**: `npm run typecheck`, `npm test` y `tokens.css` al día con `tokens.ts`. Con el pulido mergeado se suma `npm run lint`.
2. **Build de Next.js**.
3. **Base de datos (PostgreSQL 17)**: aplica las 39 migraciones en orden, corre las pruebas SQL (`reservas`, `fase_1_1`, `acceso_dni`, `fase_2_producto`, `ciudades_paises`, `clave_dni`, `cuentas_dni_servidor`, `turnos_fijos`) y las dos pruebas de concurrencia (`concurrencia_hold.sh`, `concurrencia_torneo.sh`) y la de cancelaciones (`concurrencia_cancelacion.sh`). Con el pulido se suma `limpieza_datos_prueba.sql` (termina en ROLLBACK).
4. **Tipos generados al día**: regenera `database.types.ts` contra la base de CI y lo compara con el commiteado, normalizando el formato con prettier.

`.github/workflows/cron-avisos.yml` (dispara `/api/avisos/enviar`) queda **solo manual** (`workflow_dispatch`, sin `schedule`) hasta que haya proveedor de avisos y secretos; el archivo explica cómo reactivarlo.
5. **e2e (opcional)**: `npm run e2e -w @tuki/web` en CI con el mock de Supabase, sin red externa (ver más abajo).

### Qué existe
- Cliente (`/`), equipo del local (`/panel`) y administración (`/admin`), todo web. **No hay app nativa ni Expo.**
- Auth por DNI/NIE + clave de 6 dígitos, vía route handlers con service role. La sesión vive en `localStorage`, así que el control de acceso de `/panel` y `/admin` en el navegador es de cliente; la seguridad real la dan RLS y las RPC.

### Prueba e2e del flujo de reserva (08/12/2026)
- `apps/web/e2e/reserva.spec.ts`, con `npm run e2e -w @tuki/web`. Recorre `/explorar` → local → horario → datos → comprobante → cancelar por código, en 360 px y 1280 px, y además "horario ya reservado" y "código inexistente". 6 pruebas, todas pasan.
- **Corre contra un mock de Supabase** (`apps/web/e2e/mock-supabase.mjs`, estado en memoria, datos ficticios), no contra la base real: no hay Docker ni PostgREST en el entorno de desarrollo y no se crean datos en producción. Prueba que las pantallas, los formularios y las acciones del servidor encadenan bien; **no prueba las reglas del servidor** (plazo de 60 minutos, solapamientos, permisos), que cubren las pruebas SQL. No está en la CI.

### Limpieza previa al merge del pulido (08/12/2026)
- **CSP verificada con build de producción** (`next build` + `next start`, no dev). `apps/web/e2e/csp.spec.ts` recorre 13 rutas en 360 px y 1280 px y falla ante cualquier error de consola o violación de CSP; contra el mock da 34/34. Aparte, una sonda contra el proyecto Supabase real (solo lectura): REST 200, Auth 200, WebSocket de Realtime abre, imagen de Storage sin violación, `next/image` acepta URLs firmadas de Storage y rechaza hosts ajenos, y Figtree sale de `/_next/static/media` (propio sitio). La CSP deriva el esquema de la URL configurada: `https`/`wss` con Supabase real, `http`/`ws` solo con una URL `http` (el mock).
- `soyAdmin()` ya no llama a la RPC sin sesión (evita un 401 en la consola de `/admin`).
- **Texto de cobro** en `reservar/turno`: una sola copia, la visible (se quitó el `span sr-only` duplicado). Se borró también `textoCobro`, que quedó sin usos.
- **`fase_1_1.sql`**: etiqueta y aserción pasan a 60 minutos (`> 59 minutes`), por el cambio de regla de la migración `20261208080000`.
- **nodemailer 7.0.13 → 10.6.5**: `npm audit` pasó de 1 vulnerabilidad alta a 0. `lib/correo.ts` no cambió; se probó contra un SMTP local de mentira (envío con asunto, destinatario y cuerpo correctos, y `sin_configurar` sin variables). `.env.example` perdió `SMTP_FROM` (el código lee `MAIL_FROM`).
- **Código muerto borrado** (nadie lo importaba salvo su propio test): `domain/barrios.ts`, `domain/clock.ts`, `domain/cuenta.ts`, `domain/money.ts` (el tipo `Centavos` pasó a `domain/turnos.ts`), `crearReserva` en `backend/reservas.ts` y los tests de esos archivos. Las pruebas de dominio pasaron de 27 a 14 por eso. `clock.ts` fijaba la zona de Rafaela y no soportaba Madrid; se borró en vez de corregirlo porque nada lo usaba (la zona sale de `cities.zona_horaria`). Siguen en `domain/turnos.ts` funciones sin uso en la app (`seSolapan`, `grillaInicios`, `reservaPendienteVigente`, `minutosParaVencer`), cubiertas por sus tests; solo se usa el tipo `EstadoReserva`.

### Qué no se probó
- Celulares reales, Safari en iPhone y Chrome en Android. El e2e usa Chromium de escritorio con viewport de 360 px.
- Las pruebas SQL se corrieron en PostgreSQL 16.15 local (el entorno no tiene 17); la CI usa 17.
- Auditoría visual en anchos de 320 a 2560 px.
- Avisos por email o WhatsApp: no hay proveedor definido (SMTP o solo WhatsApp).
- El remoto no tenía locales activos al verificar el sitemap, así que no se probó con slugs reales.

### Pendientes del dueño
1. Merge del pulido a `main` (despliega a producción).
2. `SUPABASE_SERVICE_ROLE_KEY` en Vercel y asignar el rol `admin_general` por SQL.
3. Textos legales y completar `docs/PRIVACIDAD.md` (quedan campos `[COMPLETAR]`).
4. Avisos: SMTP + cron, o solo WhatsApp por ahora.
5. Alta de locales reales y borrar el logo de prueba en Storage.
6. Pruebas en celulares reales.
7. Moderación de reseñas (ver la lista de lo que falta en "Torneos del local y reseñas").

---

## Registro histórico

Tuki pasó de delivery a un SaaS de turnos y reservas para Rafaela. Esta entrega cierra la **Fase 1** (base de datos, dominio, infraestructura) sin UI nueva. La Fase 2 no empezó.

## Verificación (salidas reales, 05/12/2026) (DESACTUALIZADO: incluye Expo y la rama fase-1-1)

Base de pruebas: PostgreSQL 17.12 (PGDG), base nueva `ci_fase11`, orden de migraciones de la CI.

| Qué | Comando | Resultado |
|---|---|---|
| Tipos (core + vecino) | `npm run typecheck` | `TYPECHECK_EXIT=0` |
| Pruebas de dominio | `npm test --workspace @tuki/core` | `# tests 23` / `# pass 23` / `# fail 0` |
| Salud de Expo | `npx expo-doctor` (en `apps/vecino`) | `20/20 checks passed. No issues detected!` |
| Bundle web | `npx expo export --platform web --output-dir /tmp/exp` | `Exported: /tmp/exp` / `EXPORT_EXIT=0` |
| Entorno stub | `psql -v ON_ERROR_STOP=1 -f supabase/tests/entorno_local.sql` | `EXIT=0` |
| Limpieza | `20261205000000_pivot_reservas_limpieza.sql` | `EXIT=0` |
| Esquema / funciones | `20261205010000`, `20261205020000` | `EXIT=0` ambas |
| Hold, pagos, extras | `20261205030000_hold_pagos_extras.sql` | `EXIT=0` |
| Plataforma 1.1 | `20261205040000_plataforma_1_1.sql` | `EXIT=0` |
| Pruebas de reservas | `supabase/tests/reservas.sql` | `RESERVAS: todas las pruebas pasaron` |
| Pruebas Fase 1.1 | `supabase/tests/fase_1_1.sql` | `FASE 1.1: todas las pruebas pasaron` |
| Concurrencia | `bash supabase/tests/concurrencia_hold.sh localhost 54317 postgres ci_fase11` | `CONCURRENCIA: un solo hold para el turno; la segunda sesión recibió turno_ocupado` / `CONC_EXIT=0` |
| Tipos al día | `supabase gen types typescript` contra `ci_fase11` + `diff -w` con el archivo commiteado | Sin diferencias / `TYPES_DIFF_EXIT=0` |
| YAML de CI | `yaml.safe_load` sobre `.github/workflows/ci.yml` | Jobs `dominio`, `apps`, `base-datos`; 13 pasos en `base-datos` / `YAML_EXIT=0` |
| Grep de cierre | Criterio literal, excluidas `supabase/migrations/2026112*` y `2026120[1-4]*` | 33 coincidencias, todas justificadas (ver abajo) |

**No verificado:** ejecución en Android, iOS o navegador real (sin emulador, simulador ni Playwright), la UI de reservas (no existe en Fase 1.1), y la corrida de `base-datos` en GitHub Actions (se reporta al final del informe).

### Coincidencias del grep de cierre

- `supabase/migrations/20261205000000_pivot_reservas_limpieza.sql`: la migración nombra lo que borra. Justificada.
- `supabase/migrations/20261130000000_admin_panel.sql`: ya aplicada en el remoto, no editable. Su prefijo `2026113` no está en las exclusiones del criterio literal. Justificada.
- `docs/ESTADO.md`: texto histórico de este documento. Se elimina en la próxima reescritura.
- `.claude/skills/frontend-design/SKILL.md`: "neutral delivery vehicle", texto de terceros fijado por hash en `skills-lock.json`. Justificada.
- `.claude/skills/vercel-react-best-practices/`: `React.Dispatch` (tipo de React) y texto de terceros. Justificada.

## Base de datos: remoto vs repo

Proyecto Supabase "Tuki" (`eikipkjfbwibdullbjrh`, us-west-2). **Sin cambios aplicados** en esta fase.

### Qué hay en el remoto (solo lectura)

| Esquema | Contenido | Tratamiento en el repo |
|---|---|---|
| `public` | 22 tablas, 169 funciones | Limpieza en `20261205000000` (lista explícita) |
| `ops` | 56 tablas, 6 vistas, 26 funciones (reparto, finanzas, KYB, soporte, feature flags, clima, geocodificación) | `drop schema if exists ops cascade` en `20261205000000` |
| `privado` | 15 funciones | Se recrea en `20261205010000` (`create schema if not exists privado`) |
| `cron` | 3 jobs: `tuki-clima` (`*/10`), `tuki-geocodificar` (`* * * * *`), `tuki-notificaciones-limpieza` (`15 4 * * *`) | La limpieza los desprograma; los jobs nuevos son `tuki-expirar-reservas` y `tuki-outbox-colgadas` |
| `auth`, `storage`, `realtime`, `net`, `graphql*`, `vault`, `extensions` | Esquemas de plataforma Supabase | No se tocan |

Tablas `public` del modelo anterior: `auditoria_admin`, `caso_eventos`, `caso_items`, `casos`, `direcciones`, `favoritos`, `intentos_codigo`, `invitaciones`, `locales`, `menu_items`, `miembros_local`, `notificaciones`, `operadores`, `pedido_eventos`, `pedido_lineas`, `pedidos`, `perfiles`, `repartidores`, `rubros`, `servicios`, `solicitudes_alta`, `turnos`. `direcciones_guardadas` figura en migraciones remotas pero no existe como tabla. La limpieza las cubre todas. Verificado en una corrida previa con esas tablas creadas: tras la limpieza, `direcciones`, `direcciones_guardadas` y `auditoria_admin` quedan en NULL.

### Historial de migraciones

- Remoto: 67 registros en `list_migrations`.
- Repo: 57 archivos previos a esta entrega, más 3 de esta entrega (`20261205030000`, `20261205040000`, y la de limpieza reescrita).
- Nombres compartidos: 52. Solo en repo: `rubros` (`20261124080000`) y `categorias_menu_libre` (`20261126120000`). Solo en remoto: 15 (`admin_editar_negocios`, `admin_lista_locales`, `admin_semana`, `calificaciones`, `direcciones_guardadas`, `equipo_comercio_arreglo_canjear`, `farmacia_dardati_local_y_stock`, `geocodificacion_abreviaturas`, `locales_contactos`, `locales_logo`, `locales_ubicacion`, `menu_imagen_url`, `menu_items_categoria_ajustes`, `perfil_foto_jpg`, `rubros_taxonomia`).
- Timestamps distintos en nombres compartidos (ej. `operaciones_base`: repo `20261124000000`, remoto `20261124180943`). No verificado uno por uno.

### Inventario de extensiones (remoto)

| Extensión | Esquema | Versión | Propuesta |
|---|---|---|---|
| `pg_cron` | pg_catalog | 1.6.4 | Conservar (jobs de reservas y avisos) |
| `btree_gist` | extensions | 1.7 | Conservar (EXCLUDE de solapamiento) |
| `pgcrypto` | extensions | 1.3 | Conservar |
| `uuid-ossp` | extensions | 1.1 | Conservar o retirar si nada la usa |
| `pg_stat_statements` | extensions | 1.11 | Conservar |
| `supabase_vault` | vault | 0.3.2 | Conservar |
| `pg_trgm` | public | 1.6 | Decidir (búsqueda tolerante de locales) |
| `pg_net` | public | 0.20.4 | Propuesta: retirar. Ningún objeto del esquema nuevo la usa; confirmar antes |
| `postgis` | extensions | 3.3.7 | Propuesta: retirar. Latitud y longitud son `numeric` en `venues`; confirmar antes |

Retirar `pg_net` o `postgis` requiere confirmar que ningún objeto remoto las use (`ops` las usaba para geocodificación y clima). Va en la misma autorización que la migración.

### Inventario de buckets (remoto)

| Bucket | Público | Límite | Objetos | Propuesta |
|---|---|---|---|---|
| `avatares` | sí | 1 MB | 0 | Conservar si hay fotos de perfil o de local en Fase 2 |
| `kyb-docs` | no | 10 MB | 0 | Conservar solo si hay verificación de locales; si no, eliminar tras autorización |

Los buckets `documentos_comercio` y `perfil` no existen en el remoto.

### Plan de alineación (propuesto, NO ejecutado)

- **Preferido: base nueva con baseline.** Crear un proyecto o base limpia; aplicar una migración baseline con `010000`, `020000`, `030000`, `040000` y lo que se agregue. Archivar las 54 migraciones viejas en el tag git `legacy-delivery` (tag no creado). Requiere autorización del dueño.
- **Alternativa in-place:** `pg_dump` completo (esquemas `public`, `ops`, `privado`, `cron`) → aplicar `20261205000000` → aplicar `010000` a `040000` → regenerar tipos. Requiere autorización del dueño y `pg_dump` previo guardado fuera del repo.

Ninguna opción se ejecutó. Ninguna migración se aplicó al remoto.

## Por plataforma (DESACTUALIZADO)

- **Web (Safari iPhone, Chrome Android, escritorio):** pantalla provisoria "Turnos en Rafaela". Bundle web exporta.
- **Android / iOS nativo:** sin probar en dispositivo.
- **Modos Cliente, Equipo del local y Administración:** no existen. Fase 2.

## Bloqueos (necesitan acción del dueño) (DESACTUALIZADO: ver Estado vigente)

| Bloqueo | Efecto | Qué hace falta |
|---|---|---|
| Migraciones no aplicadas al remoto | El remoto sigue con el esquema de delivery (`public` y `ops`) | Autorización explícita, `pg_dump` previo y elección de plan (baseline o in-place) |
| Cobro en línea de la seña (descartado) | No hay cobro en línea. Las reservas nacen en `pending_payment` o `hold` y vencen | Descartado el 08/12/2026: la seña se registra a mano. La UI dice que la seña no se cobra en línea |
| Worker de avisos | `notification_outbox` se llena, pero ningún proceso envía correos ni push | Definir proveedor (SMTP o servicio) y desplegar el worker que usa `reclamar_notificaciones` |
| Textos legales | Sin redactar | Los redacta el dueño |
| Extensiones `pg_net`, `postgis`, `pg_trgm` | Decisión pendiente | Ver inventario |
| Buckets `avatares`, `kyb-docs` | Decisión pendiente | Ver inventario |

## Pendientes (DESACTUALIZADO: ver Estado vigente)

- Fase 2: UI de reservas (grilla de disponibilidad, reserva, consulta por código, panel del local, turnos fijos, equipo).
- Revisar `docs/PRIVACIDAD.md` y `docs/FREE_TIER_BUDGET.md`: son borradores con `[COMPLETAR]` y "sin medir".
- Los 126 `SKILL.md` propios fueron reescritos por glosario. Algunos siguen siendo genéricos (`tuki-*` y los de dominio). Revisar en Fase 2 cuando existan las pantallas.
- Migraciones con nombre distinto entre repo y remoto: ver historial.

## Decisiones tomadas (en parte DESACTUALIZADO: el stack Expo ya no existe)

- Stack: Expo SDK 58 + Expo Router + React Native Web + Supabase. Se mantuvo.
- `venue_payment_accounts` es tabla separada de `venues`, para que RLS proteja datos bancarios.
- Dinero en centavos `bigint`. Horarios en minutos desde medianoche (0..1440).
- Zona horaria fija: `America/Argentina/Buenos_Aires` (UTC-3, sin horario de verano).
- Solapamiento por `EXCLUDE USING gist` (`tstzrange '[)'` con `&&`), con predicado parcial por estado. Las restricciones son la fuente de verdad; el cliente no las reemplaza.
- `hold` dura 7 minutos. `confirmar_hold` no escribe antes de validar vencimiento (un `RAISE` revertiría el `UPDATE`); la liberación queda en `liberar_vencidas`.
- Auditoría global en `audit_log` con triggers; lectura solo para la plataforma.
- `auth.uid()` del stub de pruebas tolera GUC vacío (sin sesión devuelve NULL en vez de error).
- No se mergeó a `main` sin autorización: `main` despliega producción en Vercel. La autorización de esta entrega es el mensaje "Mergeá a main solo con todo verificado".

## Aplicado al remoto (05/12/2026)

Decisión del dueño: borrar sin respaldo. Aplicado con `apply_migration` sobre el proyecto `Tuki` (`eikipkjfbwibdullbjrh`), en orden:

| Nombre remoto | Equivale a |
|---|---|
| `pivot_reservas_limpieza` | `20261205000000_pivot_reservas_limpieza.sql` |
| `reservas_esquema` | `20261205010000_reservas_esquema.sql` |
| `reservas_funciones` | `20261205020000_reservas_funciones.sql` |
| `hold_pagos_extras` | `20261205030000_hold_pagos_extras.sql` |
| `plataforma_1_1` | `20261205040000_plataforma_1_1.sql` |

Estado verificado después de aplicar:
- Tablas en `public`: 23 (`audit_log, booking_extras, bookings, categories, cities, commission_rules, notification_outbox, operating_hours, payments, plans, pos_transactions, pricing_rules, profiles, recurring_bookings, resources, reviews, venue_blocks, venue_extras, venue_members, venue_payment_accounts, venue_subscriptions, venues, webhook_events`).
- Esquema `ops`: eliminado. Jobs de pg_cron: `tuki-expirar-reservas` (`* * * * *`) y `tuki-outbox-colgadas` (`*/5 * * * *`).
- Extensiones y buckets conservados: `pg_net`, `postgis`, `pg_trgm`, `avatares`, `kyb-docs`.
- Tipos regenerados desde el remoto en `packages/core/src/backend/database.types.ts` (23 tablas). `npm run typecheck`: `TYPECHECK_EXIT=0`.

Historial: el remoto conserva las 57 filas viejas de `supabase_migrations` además de las 5 nuevas. `list_migrations` no coincide con el repo todavía.

Advisors del remoto:
- Seguridad: `anon` puede ejecutar `crear_hold`, `confirmar_hold`, `crear_reserva`, `cancelar_reserva`, `consultar_reserva`, `disponibilidad`, `puntaje_local` (intencional, modo invitado). `authenticated` puede ejecutar 28 funciones `SECURITY DEFINER` (intencional, todas validan rol). `webhook_events` tiene RLS sin políticas (intencional, solo service_role). `pg_net` y `pg_trgm` en `public` (pendiente de decisión). Protección de contraseñas filtradas desactivada (acción en Auth).
- Rendimiento: 14 claves foráneas sin índice y 23 índices sin uso (esperable en base recién creada).

Pendiente: archivar las 57 migraciones viejas en `supabase/migrations/_legacy/` y alinear `supabase_migrations` con el repo. Tag `legacy-delivery` creado en local sobre `078bfd6`; no se pudo publicar (el proxy rechaza push de tags y la API rechaza escribir refs).

## Fase 2 · Parte B (reserva) y Parte C (correo), 05/12/2026

### Hecho y verificado
- **B1 `/explorar`**: filtros por deporte, día, franja (disponibilidad del servidor), techada, superficie y servicios (índice GIN de `venues.amenities`). Probado contra el remoto: `categoria=padel&amenity=buffet` → sin locales; `categoria=padel` → solo el pádel; `superficie=cristal` → solo el pádel.
- **B2 `/v/[slug]`**: metadata y OpenGraph dinámicos, horarios por recurso con precio calculado por el servidor, extras.
- **B3 selección y hold**: los horarios libres enlazan a `/reservar`. El hold lo crea `crear_hold` (7 minutos, en el servidor). **Desvío:** `crear_hold` exige teléfono para invitados, así que el hold se crea al enviar el formulario de contacto, no al tocar el horario.
- **B4 confirmación**: `/reservar/[bookingId]` lee el estado real con `consultar_reserva(codigo)`, muestra el contador con el vencimiento del servidor y confirma con `confirmar_hold`. Si el hold venció, muestra el mensaje y no confirma.
- **B5 código y WhatsApp**: `/reserva/[codigo]` muestra el código, los datos del turno y el mensaje para copiar. Sin emojis.
- **B6 cancelación por código**: `cancelar_reserva` valida plazo y estado en el servidor.
- **B7 pago**: adaptador sin cobro (`lib/pagos.ts`). La leyenda "La seña no se cobra en línea; el local te confirma el pago." aparece en el formulario y en la confirmación.
- **B8 webhook de pagos**: ruta retirada el 08/12/2026 (el cobro en línea quedó fuera de alcance).
- **C1 correo**: `lib/correo.ts` con nodemailer por variables SMTP. Si faltan variables devuelve `sin_configurar` y no falla.
- **C2 worker de avisos**: `/api/avisos/enviar` reclama la cola `notification_outbox` (service_role) y envía. Sin `AVISOS_SECRET` y `SUPABASE_SERVICE_ROLE_KEY` responde 503. Probado: 503 con `faltan` correcto.

### Prueba punta a punta contra el remoto (05/12/2026)
Flujo en navegador (Playwright, 360 px, build local contra el proyecto Supabase real):
- horario libre "Cancha 1 · 14:00" → formulario con leyenda de cobro
- contador del servidor: `Tiempo para confirmar: 06:59`
- estado tras confirmar: `Estado: Confirmada`, código `833C9AD01D`
- mensaje de WhatsApp sin emojis, con cancha, día, hora, dirección y código
- estado tras cancelar: `Estado: Cancelada`; base: `estado=cancelled`, `motivo_cancelacion='cancelada por el cliente'`
- consola del navegador: sin errores ni advertencias

Verificación general: `npm run typecheck` ok; `npm test` 23/23; `npm run build` ok con todas las rutas; grep de Expo/React Native/delivery fuera de legacy → sin restos (salvo la nota de `cuadras.md`, que es histórica).

### Datos de prueba en el remoto (ficticios)
- Locales `Prueba Complejo Sur` (`demo-complejo-sur`) y `Prueba Pádel Norte` (`demo-padel-norte`), 5 recursos, 14 horarios, 2 tarifas, 3 extras.
- Una reserva de prueba quedó en estado `cancelled` (código 833C9AD01D).
- Limpieza reversible: `supabase/tests/limpieza_datos_prueba.sql`. **No ejecutada.** Termina en ROLLBACK; se ejecuta solo con autorización.

### Pendiente (no hecho)
- **Cobro en línea:** descartado el 08/12/2026. La seña se paga por transferencia o efectivo y se registra a mano.
- **Correo real:** falta `SMTP_PASS` (contraseña de aplicación de Gmail) en `.env.local` y en Vercel. El envío no se probó con credenciales reales. Falta también el disparador (cron externo) y `AVISOS_SECRET` y `SUPABASE_SERVICE_ROLE_KEY` en Vercel.
- **C3 `/mis-turnos`:** requiere cuenta. No se verificó Supabase Auth (email/contraseña o enlace). No hecho.
- **C4 reseñas (`calificar_reserva`):** no hecho; depende de `/mis-turnos`.
- **Consulta por código:** existe por enlace (`/reserva/[codigo]`). Falta un formulario para escribir el código.
- **`www.tuki-app.com.ar`:** no redirige al apex aunque `apps/web/vercel.json` tiene la regla. Revisar la config de dominios en Vercel.

### Riesgos y decisiones abiertas (advisors del remoto, 05/12/2026)
- `confirmar_hold` acepta cualquier hold de invitado si se conoce el UUID. Revisar si conviene exigir también el código.
- Funciones `security definer` ejecutables por `anon`: `crear_hold`, `confirmar_hold`, `consultar_reserva`, `cancelar_reserva`, `disponibilidad`, `crear_reserva`, `puntaje_local`. Son intencionales para el flujo de invitado, salvo `puntaje_local`, a revisar.
- Extensiones `pg_net` y `pg_trgm` en el esquema `public`: mover a otro esquema, pendiente de autorización.
- Protección de contraseñas filtradas desactivada: acción en Auth del dueño.
- `webhook_events` con RLS sin políticas: intencional (solo servicio).
- Historial de migraciones remoto no coincide con los nombres del repo: pendiente de alinear con autorización.
- Tag `legacy-delivery`: lo publica Gerónimo desde su máquina.

## Verificación en producción de Parte B (06/12/2026)
- Deployment `dpl_3GAvjdyDhMaJZMp6VovXXAJzCEiZ` (commit `a086b51`), READY.
- Flujo en `https://tuki-app.com.ar`, 360 y 1440 px: `/explorar` 200, `/v/demo-complejo-sur` 200 (h1 "Prueba Complejo Sur"), hold con `Tiempo para confirmar: 06:59`, `Estado: Confirmada`, código generado, cancelación `Estado: Cancelada`. Consola sin errores.
- Capturas: `docs/capturas/prod-explorar-{360,1440}.png`, `prod-v-demo-{360,1440}.png`, `prod-codigo-{360,1440}.png`.
- Reservas de prueba creadas en producción y canceladas en el mismo flujo (códigos 19E9CF6A6A y 7DB7CFD0A1).

## Redirect www → apex
- `apps/web/next.config.ts`: redirect 308 de `www.tuki-app.com.ar` a `tuki-app.com.ar`, conservando ruta y query. Verificado en build local con header Host: `308 https://tuki-app.com.ar/explorar?categoria=padel`.
- Pendiente: confirmar en producción tras el próximo merge. La regla de `vercel.json` no se aplicaba.

## Pendiente, con decisión del dueño
- **/mis-turnos (sesión):** requiere Supabase Auth en el proyecto remoto (confirmación por email, SMTP de Auth) y sesiones por cookie (`@supabase/ssr`). `crear_hold` usa `auth.uid()`, así que las reservas de un usuario logueado solo quedan a su nombre si el servidor recibe su JWT. Hay que decidir la configuración de Auth antes de implementarlo.
- **Migraciones:** ninguna preparada todavía. Si el diseño de /mis-turnos la necesita, se escribe como archivo y se muestra el SQL antes de aplicar.

## Registro de decisiones y bloqueos (06/12/2026)

### Merge del redirect www → apex sin autorización explícita
- El merge de `525dd23` a `main` lo hice después de que propusiera el merge y vos respondieras "Si, autorizo", pero esa respuesta no fue una autorización explícita del cambio. Queda registrado. El redirect está en producción (308 verificado con curl). El deployment `dpl_xjXa1V9ZSAonC4pPJKrGNFD4krNP` sigue reportando BUILDING en la API de Vercel aunque el dominio ya sirve el cambio.

### Auth: registro por email
- Configuración leída de `/auth/v1/settings`: `email: true`, `disable_signup: false`, **`mailer_autoconfirm: true`**.
- Prueba real de registro con una cuenta de prueba (`prueba.tuki.<timestamp>@example.com`): el alta devolvió sesión y `email_confirmed_at` en el momento. Confirmado.
- **Riesgo:** con autoconfirmación, nadie verifica que el email sea de quien se registra. Antes de confiar en identidad por email (p. ej. para ver `/mis-turnos` de otra persona) hay que decidir si se mantiene la confirmación. Pendiente de decisión del dueño.
- La cuenta de prueba queda en Auth del remoto. No es un dato de negocio; se puede borrar desde el panel de Auth cuando el dueño quiera.

### Migración de confirmar_hold: BLOQUEADA
- Autorizada con condiciones. No se aplicó nada al remoto en esta tanda.
- Bloqueo: la condición (a) pide un `pg_dump` completo del remoto. El entorno tiene `pg_dump` 16, pero no hay cadena de conexión ni contraseña de la base. Además el servidor es PostgreSQL 17 y `pg_dump` 16 no puede volcarlo.
- Para destrabar: el dueño genera el respaldo con `pg_dump` 17 (o provee la cadena de conexión por un canal seguro, no por el chat) y lo guarda fuera del repo. Después `pg_restore --list` sobre el archivo y pegamos la salida.
- Diseño propuesto de la migración (no aplicado): `confirmar_hold(p_booking_id uuid, p_codigo text)`. Exige que el código coincida con `bookings.codigo` (comparación en el servidor). Si el cliente manda solo el UUID, falla. La firma cambia, así que se regeneran `database.types.ts` y los wrappers de `reservas.ts`.
- Antes de aplicar: prueba en Postgres 17 local con `reservas.sql` y `fase_1_1.sql`, y luego verificación en el remoto dentro de una transacción que termina en `RAISE` (skill `tuki-sql-revertida-verificacion`), sin dejar datos.

### Datos de prueba
- Se quedan: `Prueba Complejo Sur` (`demo-complejo-sur`) y `Prueba Pádel Norte` (`demo-padel-norte`). No se ejecutó la limpieza. El script `supabase/tests/limpieza_datos_prueba.sql` sigue sin ejecutar.

### /mis-turnos
- Pendiente. Depende de la sesión por cookie (`@supabase/ssr`) y de que `crear_hold` reciba el JWT del usuario. No está en preview ni en producción.
- Sin captura de `/mis-turnos` en producción: no se mergea a `main`.

## Rediseño visual (rama fase-2-nextjs, sin merge)
- Alcance: solo presentación de `/`, `/explorar`, `/v/[slug]` y flujo de reserva. Sin cambios de rutas, RPC, validaciones ni leyenda de seña.
- Verificación: `npm run typecheck` OK; `npm test` 23/23 OK; `npm run build` OK; capturas antes y después en 360/768/1440 en `docs/capturas/`; sin scroll horizontal; consola sin errores.
- Dependencia nueva: `lucide-react` 1.88.0 en `apps/web`.
- Pendiente: revisión visual en 320 y 200% de zoom; prueba en dispositivos reales; aprobación del dueño para merge a `main`.
- Datos: el recorrido de captura creó holds de prueba ("Prueba Tester") que vencen solos a los 7 minutos. No se confirmaron ni cancelaron.

## Rama diseno-tope-gama-1 (en curso, sin merge)
- Hecho: tokens (`controlBorde`), geometría de cancha por deporte, home con bloque de marca, explorar con chips/tira de fechas/filtros en vivo, ficha con plano, precio y disponibilidad con texto.
- Verificado: `npm run typecheck` OK; `npm test` 23/23 OK; `npm run build` OK; sin scroll horizontal en 360/768/1440 (claro y oscuro) tras corregir el desborde de las celdas de horario; consola sin errores.
- Capturas: `docs/capturas/v2-*-{360,768,1440}-{light,dark}.png`.
- No verificado: Lighthouse, lector de pantalla, teclado completo, zoom 200 %, anchos 320 y 2560, Safari iOS. Se reportan como pendientes, no como hechos.
- Pendiente de decisión de Gerónimo: merge a `main` (no mergeado).

## Acceso por DNI, perfil y alcance de administración (rama `claude/acceso-roles-dni-1`)

Estado: **base de datos lista y probada en local (PostgreSQL 17). Pendiente: aplicar al remoto, tipos generados desde el remoto, pantallas de acceso y administración.**

- Migración `supabase/migrations/20261206000000_acceso_dni_perfil.sql`: `profiles.dni` (único, 7 u 8 dígitos), `profiles.email_contacto`; RPC `guardar_perfil`, `mi_perfil`, `mis_locales`, `admin_listar_personas`. Los campos de identidad no tienen grant de escritura directa.
- Pruebas: `supabase/tests/acceso_dni.sql` (16 casos: validaciones, DNI único, aislamiento de perfil y de local, alcance de plataforma, permisos de columna). Pasan en la cadena completa de migraciones local.
- Concurrencia de holds: `supabase/tests/concurrencia_hold.sh` pasa con la cadena nueva.
- Login: DNI + código de 6 dígitos, sin vencimiento y sin bloqueo por decisión del dueño. Pendiente: pantallas y configuración de Supabase Auth (ver bloqueos).
- Alcance: admin de local = `venue_members` (solo su local). Admin de plataforma = `profiles.rol = 'super_admin'` (ve todo). Asignar `super_admin` solo por SQL del dueño.

Bloqueos:
- **Remoto:** no se aplicó la migración. La regla exige `pg_dump` previo y no hay credencial de base en el entorno (solo acceso MCP). Falta la cadena de conexión o un respaldo con `pg_dump` del dueño.
- **Login sin bloqueo:** el dueño lo pidió así. Supabase Auth mantiene su límite propio de intentos por IP, pero un código de 6 dígitos sin bloqueo es vulnerable a fuerza bruta.
- **Auth:** para cuentas con DNI hace falta desactivar la confirmación por email en Supabase Auth, o las cuentas quedan sin confirmar. Eso es un cambio de configuración del proyecto que hace el dueño.

## Acceso por DNI · aplicado al remoto (06/12/2026)

- Migración `20261206000000_acceso_dni_perfil` aplicada al remoto con autorización del dueño, sin pg_dump. Verificado: columnas `profiles.dni` y `profiles.email_contacto`; RPC `guardar_perfil`, `mi_perfil`, `mis_locales` y `admin_listar_personas`; `authenticated` sólo puede actualizar `nombre` y `apellido` en `profiles`.
- Confirmación por email desactivada en Supabase Auth (decisión del dueño).
- Límite de intentos: **6 máximo** (decisión del dueño). No está implementado: la migración no lo incluye y el ingreso no tiene pantalla todavía. Debe hacerse en el servidor (Route Handler que valide el límite antes de llamar a Auth), no en el cliente.
- Pendiente: pantalla de ingreso y registro por DNI y clave, sesión en cookies, y la prueba de 6 intentos de punta a punta.

## Fase C · cierre (06/12/2026)

Estado: **cerrada con pendientes declarados**, por pedido del dueño. Los pendientes necesitan login o decisiones de producto, no código de esta fase.

Hecho y verificado:
- Home, ficha del local, `/torneos`, `/torneos/[id]`, `/buscar-equipo` y `/t/[token]` (tramo 1).
- Matriz de capturas en 320, 360, 768, 1024, 1440 y 2560 px, claro y oscuro: 48 PNG en `docs/capturas/fase-c/`. Todas responden 200, sin scroll horizontal y sin errores de consola.
- Lighthouse móvil (simulado, Chromium headless, sin red de teléfono real): home 95 rendimiento, 100 accesibilidad, 100 buenas prácticas, 100 SEO (LCP 2,1 s, CLS 0, TBT 240 ms). `/torneos`: 97, 100, 100, 100 (LCP 1,6 s).
- Modo oscuro por `prefers-color-scheme`, como lo define `tokens.css`.

Pendientes declarados (no se cierran en esta fase):
- **Login por email**: sin SMTP ni flujo de autenticación. Bloquea publicar en buscadores, interesarse, inscribir equipos y compartir turno.
- **Compartir turno en `/reservar/[bookingId]`**: el RPC `crear_enlace_turno` exige sesión del cliente o del local. Bloqueado por login.
- **Fotos y logos aprobados**: no se renderizan todavía. Requieren URLs firmadas (los buckets son privados).
- **Íconos propios**: los servicios nuevos del catálogo (consumición, espacio social, baños, alquileres) no tienen ícono. La ficha usa un ícono genérico de confirmación.
- **Acciones de inscripción y publicación**: la UI muestra el estado honesto, sin botones. Se activan con login.
- **Verificación con datos**: detalle de torneo y enlace de turno compartido no tienen datos en el remoto.
- **Safari iOS y Chrome Android reales**: no probados (sin dispositivo).

## Fase C · superficie cliente, tramo 1 (06/12/2026)

- Home: bloque de marca con "Buscar turno" y tres accesos (Torneos, Buscar equipo, Buscar rival). Tarjetas de local con barrio, servicios marcados, "Cómo llegar" y WhatsApp (oculto si está pausado).
- Ficha `/v/[slug]`: barrio, referencia de acceso, "Cómo llegar", WhatsApp y lista de torneos del local. Corregido un ícono de fallback inexistente (`actividad`).
- Nuevas: `/torneos` (filtros por deporte y nivel; cupos libres del servidor), `/torneos/[id]` (bases; inscripción con estado honesto, sin botón), `/buscar-equipo` (filtros; publicar e interesarse muestran el estado "necesitás iniciar sesión", sin botones), `/t/[token]` (datos sanitizados; enlace inválido con mensaje).
- Verificado: build y 20/20 tests; servidor de producción, rutas 200, sin scroll horizontal en 360 y 1440, sin errores de consola. Capturas de home, torneos y buscar equipo en 360 y 1440.
- Sin verificar con datos: detalle de torneo, enlace de turno compartido (no hay torneos ni publicaciones en el remoto; crear un enlace requiere una reserva de sesión de usuario).
- Pendiente de fase C: login (sin SMTP ni flujo de auth), compartir turno en `/reservar/[bookingId]`, fotos y logos aprobados (render con URLs firmadas), íconos propios para servicios sin Lucide, modo oscuro, capturas en 320/768/2560 y claro/oscuro, Lighthouse.

## Fase 2 · aplicación al remoto (06/12/2026)

Autorizado por el dueño, sin pg_dump (decisión registrada en CLAUDE.md, commit 5c1935c).

- Aplicadas con `apply_migration` en este orden: `plataforma_roles_ficha_local`, `fotos_logos_storage`, `compartir_turno_buscadores`, `torneos_reportes`. Cada una devolvió `success: true`.
- Verificado en remoto: tablas `plataforma_roles`, `plataforma_ajustes`, `venue_fotos`, `turno_enlaces`, `busquedas`, `busqueda_interes`, `torneos`, `torneo_inscripciones`, `reportes`; 29 funciones RPC públicas; buckets `locales-fotos` y `locales-logos`; RLS activo en `venue_fotos`; `plataforma_ajustes` con moderación de fotos y logos activa, torneos sin revisión.
- Advisors de seguridad: `rls_enabled_no_policy` en `reportes`, `torneo_inscripciones` y `turno_enlaces`. Es intencional: esas tablas no tienen lectura directa; se acceden sólo por RPC. Queda documentado.
- Cadena local completa (PostgreSQL 16, no 17 como pide CLAUDE.md): `entorno_local.sql`, 14 migraciones en orden, `reservas.sql`, `acceso_dni.sql`, `fase_1_1.sql`, `fase_2_producto.sql`. Todo exit 0.
- Tipos: `packages/core/src/backend/database.types.ts` ya coincide con la CLI sobre la cadena completa (`supabase@2 gen types`).
- Pendiente: buckets `kyb-docs` y `avatares` (borrado por API de Storage). Versiones de migración del remoto distintas de los nombres de archivo.

## Limpieza de producto · solo fútbol 5, pádel y tenis

- Quitado del repo: `supabase/legacy/` (54 archivos del modelo de delivery, no ejecutados; la historia queda en git), `docs/arte/` y `packages/core/src/arte/` (portadas "cuadras", sin uso en la app; sus 3 tests salen con el módulo).
- Conservado: `barrios.ts` (ubicación de complejos), `lib/pagos.ts` y `lib/correo.ts` (seña y avisos de turnos), capturas de `docs/capturas/` (pantallas de turnos).
- Remoto (sin pg_dump, por decisión del dueño): el esquema anterior ya no existe (no hay `rubros`, `menu_items`, `locales`, `pedidos` ni `ops`; lo retiró `20261205000000`). Aplicadas con `apply_migration`: `quitar_categoria_sin_uso` (lavadero, borrada: 0 canchas), `quitar_futbol_7_basquet` y `remanente_modelo_anterior`. Resultado verificado: `futbol-5`, `padel` y `tenis` activas; `futbol-7` inactiva con su única cancha (`Cancha 7`, complejo de prueba) desactivada; `basquet`, `lavadero-autos` y `servicio-por-horario` borradas.
- Remoto pendiente: buckets `kyb-docs` y `avatares`, vacíos (0 objetos). Storage bloquea el borrado por SQL; hay que borrarlos por la API de Storage.
- Nombres de versión: el remoto registró las migraciones 20261206* con versiones de servidor (`20261206040643`, `20261206040645`, `20261206040707`). Los archivos del repo conservan sus nombres originales; alinear antes del próximo `db push`.
- Verificación: `npm run typecheck` exit 0; `npm test` 20/20 (antes 23, los 3 de `cuadras`); `npm run build` exit 0.

## Fase 2 · modelo de producto (rama `claude/fase2-producto-1`)

Estado: **Fases 0 y B terminadas en local. Pendiente de aplicar al remoto (requiere pg_dump y autorización). Clientes, /local, /admin y pantallas de buscadores y torneos: pendientes (fases C a F).**

### Fase 0 · eliminación de lavadero de autos
- Código, metadata, docs (CLAUDE.md, PROMPT_TUKI.md, README.md) y categoría: quitados del código vigente.
- `supabase/legacy/20261124080000_rubros.sql`: quitada la línea "Lubricentros y Lavaderos" (rubro de la taxonomía vieja, no ejecutada).
- Migración `20261206010000_quitar_categoria_sin_uso.sql`: borra la categoría si ninguna cancha la usa; si la usara, la desactiva. Remoto: la fila existe con 0 canchas, 0 reservas, 0 tarifas (verificado con SQL de solo lectura).
- Referencias que quedan por diseño: migraciones ya aplicadas `20261205010000` (comentario) y `20261205020000` (seed); `supabase/legacy/` (historia previa); la migración nueva, que nombra el slug para borrarlo.

### Fase B · migraciones y pruebas (local)
| Migración | Contenido | Estado |
|---|---|---|
| `20261206020000_plataforma_roles_ficha_local` | `plataforma_roles` (reemplaza `profiles.rol` como fuente), `plataforma_ajustes` (moderación), ficha del local (barrio, referencia, WhatsApp +549, pausa, logo), catálogo cerrado de amenities, auditoría explícita, RPC `guardar_ficha_local`, `configurar_moderacion` | Local, no aplicada al remoto |
| `20261206030000_fotos_logos_storage` | `venue_fotos` (máx. 6 activas), buckets privados `locales-fotos` (5 MB, jpeg/png/webp) y `locales-logos` (1 MB, png/webp), políticas de Storage, RPC de alta, orden, quitar, moderación de fotos y logos | Local, no aplicada |
| `20261206040000_compartir_turno_buscadores` | `turno_enlaces` (token en claro sólo al crear; se guarda sha256), `busquedas`, `busqueda_interes`, RPC de compartir, listado sin contacto, contacto sólo a las partes de un interés aceptado | Local, no aplicada |
| `20261206050000_torneos_reportes` | `torneos` (estados con transiciones validadas), `torneo_inscripciones` (cupos bajo `FOR UPDATE`), `reportes`, RPC de moderación | Local, no aplicada |

### Pruebas (local, PostgreSQL 17, cadena completa)
- `supabase/tests/fase_2_producto.sql`: 57 aserciones, todas pasan (acceso cruzado, validaciones, fotos y anonimato, enlace sin datos personales, contacto sólo a las partes, límites, reportes y auditoría).
- `reservas.sql`, `fase_1_1.sql`, `acceso_dni.sql`: pasan. Se cambió sólo la preparación del admin general (ahora `plataforma_roles`); el negativo de escalar `rol` se mantiene.
- `concurrencia_torneo.sh`: dos sesiones por el último cupo; la segunda recibe `torneo_completo` y quedan exactamente 2 inscripciones activas.
- `concurrencia_hold.sh`: pasa (ver corrida de la fase anterior).

### Decisiones tomadas
- Roles de plataforma en tabla propia; sólo se asigna por SQL del dueño.
- WhatsApp: `+549` seguido de 10 u 11 dígitos.
- Límites: 3 búsquedas activas y 5 publicaciones por día por persona; 10 intereses por hora; 20 reportes por día.
- Enlace de turno: vence al terminar el turno; revocable; sólo se guarda el hash.
- Las fotos y logos nuevos quedan pendientes de moderación por defecto (ajuste `moderar_fotos` y `moderar_logos`).
- Torneos: moderación de publicación desactivada por defecto (`moderar_torneos`).
- `cupos` en las RPC es `integer`; la columna sigue siendo `smallint`.

### Terminaciones profesionales: auditoría de 12 puntos (12/12/2026, solo código)

- Íconos: se quitó `icons` fijo del layout, que ocultaba `apple-icon.png` (iPhone).
- Open Graph y metadatos: `src/lib/meta.ts` arma título, descripción, canónica y og:url por página. El layout ya no fija og:url en `/`. Todas las páginas tienen título y descripción propios (también las privadas y las del panel, que no se indexan).
- 404 real en `/v/<local>`: se quitó `loading.tsx` de esa ruta; la existencia del local se resuelve antes de enviar la página y el esqueleto queda dentro de un `Suspense`. `/reserva/<código>` sigue respondiendo 200 con el aviso (es privada, noindex, y la prueba e2e lo espera).
- Imágenes: AVIF habilitado en `next/image`, width/height en el logo de deporte, se borraron tres PNG sin uso (2,9 MB).
- Sitemap: sale `/registrar-local` (es noindex) y entran los legales.
- Contacto: WhatsApp +5493492680779 (dato del dueño; la dirección postal no se publica por pedido suyo) en `src/lib/contacto.ts`, con botón en el pie, menú móvil, panel, alta de local y 404. También en el JSON-LD de la organización.
- Respaldo: `.github/workflows/respaldo.yml` (semanal y manual) hace `pg_dump` de la base y descarga Storage con `scripts/respaldo-storage.mjs`, cifra con AES-256 y guarda el artefacto 30 días. El repo es público, por eso el cifrado. **No corre hasta que el dueño cargue** `SUPABASE_DB_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESPALDO_CLAVE` y la variable `SUPABASE_URL`. Probado localmente el ciclo volcado, cifrado, descifrado y `pg_restore --list`; la descarga de Storage no se probó contra el proyecto real.
- LCP medido en producción (lab: 390 px, CPU ×4, 1,6 Mbps / 150 ms): 848, 984 y 1136 ms. Elemento LCP: H1.

### Pendientes y bloqueos
- **Remoto:** ninguna migración de la fase está aplicada. Requiere `pg_dump` previo y autorización. Antes de aplicar hay que verificar que los datos actuales cumplan `venues_whatsapp_check` (+549) y `venues_amenities_catalogo`.
- **Recorte de fotos a 4:3:** requiere Edge Function (pendiente). Hoy la foto se sube tal cual dentro de los límites de tipo y tamaño.
- **Storage:** las políticas de Storage no se evalúan en la base local (el stub no tiene RLS en `storage.objects`). Se verifican en el remoto antes de habilitar la subida.
- **Autenticación por email / SMTP:** pendiente. Sin cuenta no se puede publicar un buscador ni inscribir un equipo.
- **Pasarela de pago:** pendiente. Las inscripciones a torneo con precio quedan pendientes de confirmación por WhatsApp; no se cobra nada.
- **Clientes, /local, /admin, /buscar-equipo, /torneos, /t/[token]:** pendientes (fases C a F).
- **Safari iOS real:** no probado.

## Ingreso por DNI con clave de 6 dígitos · local (06/12/2026)

Decisión: sin Password Verification Hook (requiere plan Team o Enterprise; no disponible en el plan actual). El límite se aplica en el servidor.

Migración `20261206080000_clave_dni_servidor.sql`, **aplicada al remoto** (06/12/2026, con autorización del dueño, nombre `clave_dni_servidor`). Verificado en remoto: RLS activo en `privado.clave_dni`; `anon` y `authenticated` sin acceso a tabla ni funciones; `service_role` ejecuta ambas; tabla vacía. El comentario de la función de verificación se omitió en la versión aplicada (sólo texto; la lógica es idéntica).

- `privado.clave_dni`: hash bcrypt de la clave (`extensions.crypt`), fallos, bloqueo. RLS activo, sin privilegios para `anon`, `authenticated` ni `public`.
- `servidor_definir_clave(uuid, text)` y `servidor_verificar_clave(uuid, text)`: sólo `service_role`. 6 fallos → bloqueo de 20 minutos (también rechaza la clave correcta). Ingreso correcto resetea. Vencido el bloqueo, el conteo arranca de nuevo. La verificación va bajo `FOR UPDATE`.
- Auth nunca recibe la clave de la persona: cada ingreso correcto cambia la contraseña de Auth a una aleatoria, abre la sesión y la descarta.

Rutas del servidor (`apps/web/src/app/api/cuenta/`):
- `POST /api/cuenta/ingresar`: 400 formato · 401 incorrecta (con `intentos_restantes`) · 423 bloqueada (con `minutos`) · 503 sin configurar.
- `POST /api/cuenta/registrarse`: crea la cuenta (email interno `dni-{DNI}@cuentas.tuki-app.com.ar`), guarda la clave y el perfil. Si algo falla a mitad, borra la cuenta. 409 genérico si el DNI ya existe.
- Ambas necesitan `SUPABASE_SERVICE_ROLE_KEY` en el servidor (Vercel, sólo Production y Preview, nunca `NEXT_PUBLIC_`). Sin la clave responden 503.

Interfaz: `/ingresar` y `/registro` (`components/FormularioCuenta.tsx`). Mensajes de error, bloqueo, carga y sin conexión. La sesión se guarda con `supabase.auth.setSession`.

### Pruebas (local, cadena completa, base limpia por suite)
- `supabase/tests/clave_dni.sql`: 19 de 19 pasan (formato, hash sin texto plano, 5 fallos sin bloqueo, 6º bloquea, correcta bloqueada, vencimiento, reset, cuenta sin clave, permisos de anon y authenticated).
- `reservas.sql`, `acceso_dni.sql`, `fase_1_1.sql`, `fase_2_producto.sql`: pasan.
- `npm run typecheck`, `npm test` (20/20), `npm run build`: pasan.
- Rutas en `next start`: sin clave → 503; formato inválido con clave ficticia → 400 sin llamar a la base.
- Tipos: `database.types.ts` regenerado con la CLI (`servidor_definir_clave`, `servidor_verificar_clave`). Se conserva el encabezado y la línea en blanco previa.

### Pendientes y límites
- **Remoto:** aplicada. `pgcrypto` confirmada en el esquema `extensions`.
- **Clave de servicio:** falta `SUPABASE_SERVICE_ROLE_KEY` en Vercel. Supabase la muestra como clave secreta (`sb_secret_…`) en Project Settings → API Keys; el dueño la carga en Vercel, no se pega en el chat.
- **Prueba end-to-end contra Supabase real:** pendiente hasta tener la migración aplicada y la clave de servicio configurada.
- **Enumeración de DNI:** `/api/cuenta/registrarse` responde 409 genérico, pero `/api/cuenta/ingresar` responde distinto si el bloqueo existe (sólo cuentas reales pueden bloquearse). Se acepta por ahora; revisar si el dueño lo considera riesgo.
- **Tiempo restante:** el bloqueo informa minutos enteros desde el servidor (20 al disparar; `minutos_restantes` en bloqueos posteriores).
- **Recuperación de clave:** no existe. Quien olvide la clave no puede recuperarla hoy.
- **Versiones de migraciones remotas:** sin cambios; alinear antes de cualquier `db push`.

## Prueba de punta a punta del ingreso por DNI · hallazgo y corrección (06/12/2026)

Prueba contra `https://tuki-app.com.ar` con DNI ficticio `30999001`. Resultado: **el registro devolvía 409 y no creaba cuenta**.

- Causa: `service_role` no tiene `SELECT` ni `UPDATE` sobre `public.profiles` (lo revocó el esquema base). La ruta creaba la cuenta en Auth, fallaba al guardar el perfil y la borraba. Los logs de Auth lo confirman: `user_signedup` seguido de `user_deleted`.
- Agravante: la búsqueda por DNI también fallaba y la ruta ignoraba el error. **El ingreso nunca habría encontrado un perfil**, ni con cuentas existentes.
- Corrección: migración `20261206090000_servidor_cuentas_dni.sql` con las RPC `servidor_buscar_cuenta_dni` y `servidor_alta_perfil` (sólo `service_role`, `security definer`). Las rutas usan las RPC y responden 500 ante errores en vez de ignorarlos.
- Local: `cuentas_dni_servidor.sql` 8/8. Todas las suites sobre base limpia en rc=0. `npm test` 20/20. Build OK.
- Pendiente: aplicar la migración al remoto (requiere autorización) y volver a probar contra producción. Las cuentas de la prueba fallida quedaron borradas: verificado en la base (0 usuarios, 0 perfiles, 0 claves).

### Prueba de punta a punta en producción (06/12/2026, `tuki-app.com.ar`, commit f2d5096)
Cuenta de prueba `30999001` (DNI ficticio). Resultado real:
- Registro: 201 con sesión.
- Ingreso correcto: 200 con sesión.
- Registro duplicado: 409 genérico.
- Fallos 1 a 5: 401, `intentos_restantes` 5, 4, 3, 2, 1.
- Sexto fallo: 423, `minutos` 20.
- Clave correcta durante el bloqueo: 423.
- Bloqueo vencido (forzado en la base): ingreso correcto 200.
- Limpieza: cuenta, perfil y clave borrados. Verificado en la base: 0 cuentas, 0 perfiles, 0 claves, 0 sesiones huérfanas.

### Bloqueo con contador y recuperación por WhatsApp (06/12/2026)
- Migración `20261206100000_clave_bloqueo_hasta.sql` (local, **no aplicada al remoto**): `servidor_verificar_clave` devuelve `bloqueado_hasta`. La ruta lo expone como `desbloqueaEn`.
- Pantalla `/ingresar`: contador de 20 minutos que baja cada segundo; el botón se libera al llegar a cero. Enlace "Escribinos por WhatsApp" al +54 9 3492 680779 para recuperar la clave.
- Prueba en Chromium (Playwright, viewport 390, 2x) con la respuesta de bloqueo simulada: el contador bajó de 20:02 a 20:00 en dos segundos, el botón quedó deshabilitado y el enlace apunta al número correcto. Captura: `/tmp/capt/bloqueo_390.png`.
- **Safari iOS: no probado.** El entorno no tiene WebKit instalado y no se instala navegadores según las reglas del proyecto.
- Pendiente de producto: la app hoy es sólo Rafaela con moneda ARS. Atender locales en otros países (por ejemplo, España con euros) requiere decidir moneda, proveedor de pago y cómo se elige la ubicación. Ver mensaje.

## Países y ciudades · España y mundo (06/12/2026, sin aplicar al remoto) (DESACTUALIZADO: España se quitó el 12/12/2026)

Alcance ampliado por el dueño: Argentina y España, y después el mundo. La persona elige **primero el país** (Argentina o España) y **después la ciudad** (Rafaela o Madrid). Cada ciudad fija moneda y zona horaria; cada local cobra con sus medios.

### Qué cambió
- Migración `20261206110000_paises_ciudades.sql`: `cities` agrega `pais` (AR|ES), `moneda` (ARS|EUR), `zona_horaria` y la restricción `cities_pais_moneda`. Alta de Madrid (Comunidad de Madrid, ES, EUR, Europe/Madrid). `venues.medios_cobro` (1 a 3 de `mercadopago`, `transferencia`, `efectivo`; por defecto `{mercadopago}`). Locales de ciudades ES: `{transferencia,efectivo}`.
- Migración `20261206120000_zonas_en_listados.sql`: `consultar_reserva`, `enlace_turno_publico`, `listar_torneos(…, p_ciudad_slug)` y `listar_busquedas(…, p_ciudad_slug)` devuelven zona y moneda, y filtran por ciudad.
- Web: ruta `/ciudad` (paso 1 país, paso 2 ciudad desde la tabla `cities`), `/ciudad/elegir` valida el slug contra ciudades activas y guarda la cookie `tuki_ciudad`. Las páginas de turnos redirigen a `/ciudad` si no hay cookie (`ciudadOIr`). Fechas, horas e importes usan la zona y la moneda de la ciudad del local (`fechaHoraLocal`, `importe`). El aviso por email usa la zona del local.
- Textos de cobro según medios: en España se habla solo de transferencia y efectivo (función `textoCobro`, eliminada el 08/12/2026 por no tener usos; hoy toda la UI dice que la seña no se cobra en línea).

### Pruebas (local, base limpia, todas las migraciones en orden)
Todas rc=0: `entorno_local.sql`, migraciones en orden, `reservas.sql`, `acceso_dni.sql`, `clave_dni.sql`, `cuentas_dni_servidor.sql`, `ciudades_paises.sql` (6 aserciones), `fase_2_producto.sql`, `fase_1_1.sql`. Web: `npm run typecheck` rc=0, `npm test` rc=0 (`# fail 0`), `npm run build` rc=0.

### Pendientes y bloqueos
- **No aplicado al remoto.** Falta autorización explícita del dueño para `20261206110000_paises_ciudades.sql` y `20261206120000_zonas_en_listados.sql`. Sin ellas, la web nueva no encuentra ciudades en producción.
- **No mergeado a `main`.** Falta autorización explícita.
- Proveedor de cobro para España: hoy sólo transferencia y efectivo, sin pasarela. Decisión del dueño.
- Pruebas visuales y en dispositivo (Safari iOS, Chrome Android) sin hacer.
- `packages/core/src/domain/barrios.ts` y `clock.ts` siguen con datos de Rafaela. No los usa la interfaz (sólo sus propios tests); se deciden aparte.

## Pendientes de la lista del dueño · 06/12/2026

### Aplicado
- Migraciones `20261206110000_paises_ciudades` y `20261206120000_zonas_en_listados` aplicadas al remoto y verificadas (Madrid activa, firmas nuevas, permisos de `anon`). Merge a `main` en `8b396e9`.
- `20261206150000_quitar_futbol_7` aplicada al remoto: borra la categoría fútbol 7 y su único recurso ("Cancha 7" del local de prueba "Prueba Complejo Sur", sin reservas, búsquedas ni torneos). Verificado: quedan `futbol-5`, `padel` y `tenis`.
- Lavadero de autos: no queda en código, en base ni en la interfaz. Sólo aparece en migraciones históricas ya aplicadas y en las notas de Fase 0.
- Ficha del local: foto principal aprobada (bucket `locales-fotos`) y logo aprobado (`locales-logos`) con URL firmada. Sólo se muestran los aprobados. Si no hay foto, queda la banda del deporte.

### Ya existe en base y en la ficha
Ubicación (dirección, barrio, referencia, coordenadas), WhatsApp directo, precio desde, servicios (consumición, venta, espacio social, baños, duchas, alquiler de raquetas, paletas y pelotas), torneos publicados con listado y detalle, enlace de turno compartido (`/t/[token]`), búsquedas de equipo y rival (listado).

### Falta construir (sólo base o sin pantalla)
- **Carga de datos del local** (ubicación, WhatsApp, precio, fotos, logo, servicios): sin pantalla. Hoy se cargan por base. Es el modo Equipo del local, Fase 2.
- **Crear búsqueda de equipo o rival y expresar interés**: sólo hay listado. Falta el formulario y la acción de interés con sesión.
- **Compartir un turno reservado desde la reserva**: el enlace y `/t/[token]` existen, pero no hay botón para crearlo. Requiere sesión.
- **Inscribir un equipo a un torneo**: sólo hay listado y detalle, sin inscripción.
- Los íconos de los servicios nuevos (espacio social, baños, alquileres) usan un ícono genérico.

### Sin verificar
- Render de fotos y logo: compilado y tipado, sin prueba en navegador ni en Safari iOS.

## Construcción de lo que faltaba · 06/12/2026

### Hecho (código, tipos, build y prueba de humo sin sesión)
- **Buscar equipo o rival:** publicar una búsqueda (`crear_busqueda`, con sesión), botón «Me interesa» (`manifestar_interes`), y «Mis búsquedas» con aceptar o rechazar (`responder_interes`) y contacto por WhatsApp sólo cuando el interés está aceptado (`contacto_interes`).
- **Compartir turno:** las reservas nuevas hechas con sesión quedan a nombre de la persona (`crear_hold` recibe el token de la sesión del navegador, validado por Supabase). «Tus reservas» en la home permite crear el enlace (`crear_enlace_turno`) y enviarlo por WhatsApp. El enlace abre `/t/[token]`.
- **Inscripción a torneos:** formulario en el detalle del torneo (`inscribir_equipo`), sólo con inscripciones abiertas y sesión.
- **Ingreso con retorno:** `/ingresar?volver=…` vuelve a la página de origen. Sólo acepta rutas internas.
- Prueba de humo en Chromium (390 px, sin sesión): `/`, `/buscar-equipo`, `/torneos` y `/explorar` responden 200, sin errores de JS, y muestran el aviso para iniciar sesión.

### No probado
- **Flujo con sesión de punta a punta** (publicar, interés, aceptar, contacto, reservar con sesión, compartir, inscribir). No se crearon cuentas de prueba en producción: falta autorización explícita para eso.
- Safari iOS y Chrome Android: sin prueba en dispositivo.

### Pendientes
- Carga de datos del local (ubicación, WhatsApp, precio, fotos, logo, servicios): sin pantalla. Es el modo Equipo del local.
- Íconos propios para servicios nuevos (espacio social, baños, alquileres).
- Migración `20261206150000_quitar_futbol_7` ya aplicada. Commit de esta etapa sin merge a `main`.

## Equipo del local y servicios con íconos propios · 06/12/2026

### Hecho (typecheck, tests, build y prueba de humo sin sesión)
- **Pantalla `/local`** (modo Equipo del local). Lista los locales que la cuenta administra (`mis_locales`) y permite:
  - Datos y ubicación: dirección, barrio, referencia, WhatsApp (+549, validado en servidor), pausar WhatsApp, latitud y longitud, descripción y servicios (`guardar_ficha_local`).
  - Fotos: subir JPG, PNG o WebP hasta 5 MB, quitar, y ver el estado de revisión (`registrar_foto_local`, `quitar_foto_local`). Storage sólo deja escribir en la carpeta de un local que la persona administra.
  - Logo: PNG o WebP hasta 1 MB (`registrar_logo_local`).
  - Canchas y precios: deporte, nombre, precio por turno, duración, techada y activa (`guardar_recurso`). El precio se guarda en centavos.
- **Íconos propios** en `Icon.tsx` para baño, espacio social, alquiler de raquetas, paletas y pelotas, y también consumición y venta. Misma grilla de 24 px y trazo de Lucide. Se revisaron en captura.
- Prueba de humo: `/local` responde 200, sin errores de JS, y pide iniciar sesión sin sesión.

### No probado
- **Panel con sesión de punta a punta** (guardar ficha, subir foto y logo, guardar cancha). Falta cuenta de prueba de un local: sin autorización no se crean cuentas en producción.
- **Cambios de precio en la ficha pública:** el precio que se muestra sale de `resources.precio_base_centavos`, igual que antes.
- Safari iOS y Chrome Android.

### Pendientes
- No hay acceso al panel desde la home para el personal del local; hoy se llega por `/local`.
- Extras del local (`guardar_extra`) no tienen pantalla.

## Landing pública, panel interno y producción (merge a `main`, 06/12/2026)
- Rutas: `/` es la landing. `/explorar` tiene el listado de locales y las reservas personales. `/inicio` redirige a `/`.
- Panel interno `/panel` (Hoy, Turnos, Caja, Ajustes): datos ficticios en memoria, con latencia simulada de 300 a 500 ms en `apps/web/src/lib/api/panel.ts`. Sin conexión a Supabase todavía.
- Páginas de sistema: 404, error y error global, con la misma tipografía. Metadatos SEO completos y `opengraph-image` 1200×630. Dominio base `https://tuki-app.com.ar` (confirmado por el dueño; se puede cambiar con `NEXT_PUBLIC_SITE_URL`).
- Merge: `claude/optimistic-wright-bd9wd9` (`827d690`) fue fast-forward a `main` con autorización explícita del dueño. Despliegue de producción de `827d690`: READY (Vercel).
- Verificado antes del merge: `npm run typecheck` rc=0; `npm run lint -w @tuki/web` rc=0; `npm test` con `# pass 20` y `# fail 0`; `npm run build` rc=0 sin advertencias.
- La migración `20261206150000_quitar_futbol_7.sql` llegó a `main` en el repo. NO se aplicó al remoto: requiere autorización del dueño.
- Pendiente: conectar `/panel` a Supabase con RPC y RLS (requiere autorización para migraciones); bento con filas reales cuando haya torneos o búsquedas (hoy el remoto tiene 0); pruebas en Safari iOS y Android; lectores de pantalla; vista previa de compartir en WhatsApp y LinkedIn.

### Landing: detalle previo (sigue vigente en lo visual)
- Componentes en `apps/web/src/components/landing/`: `Navegacion`, `Hero`, `Metricas`, `Caracteristicas`, `ComoFunciona`, `Preguntas`, `PieLanding`.
- Componentes en `apps/web/src/components/landing/`: `Navegacion`, `Hero`, `Metricas`, `Caracteristicas`, `ComoFunciona`, `Preguntas`, `PieLanding`.
- Datos: métricas tomadas de la base (locales activos y ciudades activas). Un dato con valor 0 no se muestra.
- Sin precios ni planes inventados. Sin página Legal: la columna se omite y no hay enlaces a textos legales inexistentes.
- Paleta de marca (azul marino y amarillo); sin degradados, sin blur, sin emojis.
- Verificado: `npm run typecheck` OK, `npm test` OK (0 fallos), `npm run build` OK (`/inicio` estática).
- Verificado en Chromium (producción local, puerto 3100): sin scroll horizontal en 320, 390, 768, 1280 y 2560 px; sin errores ni advertencias de consola; menú móvil abre y cierra con `aria-expanded`.
- Sin verificar: Safari iOS y Android (los hace el dueño), lectores de pantalla, tablets reales.

## Conexión de `/panel` al modelo real · análisis (06/12/2026, sin migraciones nuevas)
Hallazgo: el repo ya tiene el dominio del local (reservas, caja, equipo, ficha). Diseñar RPC nuevas para `/panel` duplicaría lo que existe. Se propone mapear `/panel` a lo existente. No se aplicó nada al remoto.

### Mapa propuesto (panel → backend existente)
| Panel | Backend existente | Notas |
|---|---|---|
| Lista de turnos | `select` sobre `bookings` (RLS "reservas propias o del local") | Filtrar por `venue_id` del local activo (`mis_locales`). |
| Cancha (`cancha`) | `resources.nombre` vía `bookings.resource_id` | |
| Hora (`hora`) | `bookings.inicia_en` en zona de `cities.zona_horaria` | Formatear en servidor o cliente con la zona de la ciudad. |
| Cliente (`cliente`) | `bookings.nombre` | |
| Estado `pendiente` / `confirmado` / `cancelado` | `pending_payment` / `confirmed` / `cancelled` | Faltan `completed` y `no_show` en el panel. |
| Confirmar / cancelar | `cambiar_estado_reserva(p_booking_id, p_estado, p_motivo)` | Transiciones válidas: pending_payment→confirmed/cancelled; confirmed→completed/no_show/cancelled. Exige `privado.puede_administrar`. |
| Crear turno manual | `crear_reserva(...)` | **Sin resolver**: está pensado para clientes; no se verificó si un miembro del local puede crearlo en nombre de un cliente. |
| Cobro seña | `registrar_sena(p_booking_id, p_metodo)` | |
| Cobro saldo / movimiento | `registrar_movimiento_caja(p_venue_id, p_tipo, p_monto_centavos, p_metodo, p_concepto, p_booking_id)` | Tipo `cobro_saldo` valida contra saldo. |
| Caja (lista) | `select` sobre `pos_transactions` (RLS "caja solo equipo del local") | |
| Medios | `metodo_pago`: `efectivo`, `transferencia`, `mercado_pago`, `tarjeta` | **Discrepancia**: el panel usa `mercadopago`; hay que cambiarlo a `mercado_pago` y sumar `tarjeta`. |
| Ajustes (nombre) | `actualizar_local` | |
| Ajustes (reserva mismo día, avisos) | **Sin columna conocida** | Hay que verificar en `venues` antes de conectar. |

### Gaps y decisiones abiertas
1. **Duplicación:** `/local` (`PanelLocal.tsx`) ya consume el backend real. Decidir si `/panel` reemplaza a `/local` o si `/panel` sólo consume las mismas RPC.
2. **Crear turno manual:** verificar en `crear_reserva` si el permiso del miembro está contemplado. Si no, hace falta una RPC nueva para el staff (requiere migración y autorización).
3. **Ajustes de reserva mismo día y avisos:** verificar columnas en `venues`. Si no existen, requieren migración.
4. **Remoto vs repo:** antes de conectar, comparar `list_migrations` del remoto con `supabase/migrations/`. ESTADO ya registra migraciones pendientes de aplicar.

### Sin verificar
- Permisos de `crear_reserva` para miembros del local.
- Que el remoto tenga las mismas funciones que el repo.
- Que `mis_locales` y los `select` con RLS devuelvan datos para un usuario de prueba.

## Panel del local conectado a Supabase · código (06/12/2026, sin migraciones nuevas, sin aplicar al remoto)
Reemplaza al panel en memoria. Las escrituras pasan por las RPC existentes; el servidor valida permisos, solapamientos, estados y saldos.
- Lectura: `mis_locales`, `venues`, `resources`, `bookings` (RLS del local), `pos_transactions` (RLS del local), `disponibilidad`.
- Escritura: `crear_reserva` (con `cambiar_estado_reserva` a confirmado si se pide sin seña), `cambiar_estado_reserva` (confirmar, completar, no vino, cancelar), `registrar_sena`, `registrar_movimiento_caja`, `actualizar_local` no se usa desde el panel.
- Ajustes: solo lectura y cierre de sesión. La seña y la política se editan en `/local`.
- Sin sesión: el panel muestra "Ingresá para ver el panel." con enlace a `/ingresar`. Sin local: aviso con enlace a `/explorar`.
- Discrepancias corregidas: medios `mercado_pago` y `tarjeta`; estados reales de reserva (`pending_payment` se muestra como "Esperando seña").
- Quitados: `latencia.ts` y `useDiferido.ts` (la latencia simulada ya no aplica).

### Verificación
- `npm run typecheck` OK; `npm run lint -w @tuki/web` OK (0 errores, 0 advertencias); `npm test` con `# pass 20` y `# fail 0`; `npm run build` rc=0 sin advertencias.
- Prueba en Chromium contra el build de producción local (puerto 3100), con la API del navegador interceptada para simular un usuario con local. Verificado en 375 y 1280 px: sin scroll horizontal, sin errores de consola, controles de 44 px o más.
- Flujos verificados: seña → confirmado; completar antes de tiempo muestra el error del servidor; conflicto de horario en el formulario; carga de turno con aviso; grilla con libres y ocupados; cobro con error de saldo y cobro válido.

### No verificado
- Contra la base real con una cuenta de staff: la API anónima recibe `42501` en `bookings` y `pos_transactions`, lo esperado por RLS. Falta probar con una cuenta del equipo.
- Cuando `crear_reserva` rechace un horario, el mensaje depende del código `turno_ocupado`. Falta comprobarlo contra el remoto.
- Que el remoto tenga las mismas RPC que el repo (ver el análisis anterior de esta sección).

### Panel como entrada principal del equipo (06/12/2026)
- El inicio y el menú de la landing ("Soy dueño de un local") y el pie ("Panel del local") apuntan a `/panel`.
- Al ingresar desde el panel la persona vuelve a `/panel`.
- `/local` sigue existiendo para editar la ficha, las fotos, el logo y las canchas. Se llega desde Ajustes del panel.
- Verificado en Chromium contra el build local: `/` → `/panel`; `/panel` sin sesión → `/ingresar?volver=%2Fpanel`.
- Corrección: una prueba anterior corrió contra un servidor viejo que seguía ocupando el puerto 3100. La prueba completa se repitió con el build actual y dio el mismo resultado.

### Edición del local movida al panel (06/12/2026)
- `/panel/local` reemplaza a `/local`: datos y ubicación, servicios, fotos, logo y canchas con precio, duración, superficie y estado.
- Usa las mismas RPC que antes: `guardar_ficha_local`, `guardar_recurso`, `registrar_foto_local`, `registrar_logo_local`, `quitar_foto_local`. Las validaciones (WhatsApp, precio, nombre, tipo y peso de archivo) están en `lib/api/panel.ts`.
- `/local` redirige a `/panel/local`. `PanelLocal.tsx` se eliminó.
- Ajustes del panel enlaza a `/panel/local`.
- Verificado en Chromium contra el build local (375 y 1280 px): sin scroll horizontal ni errores de consola; WhatsApp inválido muestra el aviso y no llama a la RPC; guardar ficha envía `+5493492123456` y el mapa de servicios; editar cancha envía el precio en centavos (25000 pesos → 2500000); quitar foto llama a la RPC; `/local` → `/panel/local` con redirección 307.
- No verificado: subida real de foto o logo a Storage (la prueba interceptó Storage). Tampoco la revisión del equipo sobre la base real con una cuenta de staff.

### `/local` eliminado (06/12/2026)
- Se quitó `apps/web/src/app/local/`. `/local` responde 404. Los enlaces guardados a `/local` ya no llevan a ningún lado: el equipo entra por `/panel`.
- Verificado: `npm run typecheck` rc=0; `npm run lint -w @tuki/web` sin errores ni advertencias; `npm test` con `# pass 20` y `# fail 0`; `npm run build` rc=0 sin advertencias. En el servidor local: `/local` 404, `/panel`, `/panel/local` y `/panel/ajustes` 200.

## Prueba real del panel de local contra el remoto (06/12/2026)
Cuenta de prueba creada con autorización del dueño: `staff.qa@example.com`, `owner` de `Prueba Complejo Sur` (local demo, datos ficticios). Contraseña solo en el scratchpad de la sesión de trabajo, no en el repo.

### Verificado con sesión real (inicio de sesión por la API de auth, 200)
- `/panel` y `/panel/local` cargan el local, sus canchas y precios reales.
- `guardar_ficha_local` 200 (mismos datos que ya tenía el local).
- Logo: subida a `locales-logos` 200 y `registrar_logo_local` 200. En la base: `logo_estado = pendiente`.
- Foto: subida a `locales-fotos` 200 y `registrar_foto_local` 200. `quitar_foto_local` 200 y 0 filas al final.
- `guardar_recurso` 200 (misma cancha, mismos datos).
- Consola y errores de página: ninguno.

### Hallazgos
1. **Archivos huérfanos.** `quitar_foto_local` quita la fila y devuelve la ruta, pero la app no borra el archivo de Storage. Quedan archivos de prueba en `locales-fotos` y `locales-logos`. Hay que decidir si el borrado va en la app o en la RPC.
2. **El staff no puede borrar sus propios archivos pendientes en Storage.** La política de borrado existe, pero Storage exige poder leer el objeto antes de borrarlo, y la lectura solo deja ver fotos y logos aprobados. Respuesta real: `403 AccessDenied`. Arreglarlo implica una política de lectura para el equipo sobre su carpeta, es decir, una migración nueva. No la apliqué.
3. **Limpieza pendiente.** Intenté borrar los 4 archivos de prueba con SQL directo. La acción fue bloqueada por la protección de Storage, y no la eludí. Quedan `8850642e…png` y `b0c75992…png` en `locales-fotos`, y `766ec77f…png` y `2169c4b7…png` en `locales-logos`. El logo del local figura como `2169c4b7…png` pendiente. Tampoco quité la membresía ni la cuenta de prueba.

### Pendiente de decisión
- Borrar los 4 archivos y dejar el logo como estaba (null, pendiente), por el dashboard de Supabase o autorizando una acción equivalente.
- Quitar la membresía y la cuenta `staff.qa@example.com`.
- Migración para la política de lectura del equipo sobre su carpeta, y borrado de archivos en `quitar_foto_local` o desde la app.
- Revisar `auditoría`: quedan registros de las acciones de prueba (`editar_ficha`, `subir_logo`, `subir_foto`, `quitar_foto`), que es el comportamiento esperado.

## Storage: lectura del equipo y limpieza de la prueba real (2026-12-06)

- Migración `20261206160000_storage_lectura_equipo` aplicada al remoto (`eikipkjfbwibdullbjrh`): política SELECT `equipo del local lee su carpeta` sobre `storage.objects`, solo para `locales-fotos` y `locales-logos`, dentro de la carpeta del local que la persona administra.
- `quitarFotoLocal` ahora borra también el archivo de `locales-fotos` después de que `quitar_foto_local` responde ok. Si el borrado del archivo falla, se registra en consola y la foto ya quedó quitada en la base.
- Limpieza con la sesión del staff de prueba: 4 objetos borrados (200). `venues.logo_path` restaurado a null, `logo_estado` sigue en `pendiente` (valor original presumido, sin verificar). Membresía, identidad y cuenta `staff.qa@example.com` eliminadas. Verificado: 0 objetos, 0 cuentas, 0 membresías.
- `supabase/migrations/20261206150000_quitar_futbol_7.sql`: no aplicada. En el remoto no existen la categoría `futbol-7` ni la cancha "7", así que sería un no-op.
- Verificación local: `npm run typecheck` sin errores; `npm run lint -w @tuki/web` rc=0; `npm test` con `# fail 0`; `npm run build` rc=0.
- Pendiente: el borrado del archivo al quitar foto no se probó contra el remoto con una foto nueva. Merge a `main` pendiente de autorización explícita para este cambio.

## Horarios, publicación y alta de local (Paso B)

- Migración `20261207001728_guardar_horarios_local.sql` (versión asignada por Supabase al aplicarla):
  - `guardar_horarios_local(p_venue_id, p_horarios jsonb)`: reemplaza la semana completa en una transacción; días sin tramos = cerrado; hasta 3 tramos por día; solapamiento rechazado por el EXCLUDE (`horario_solapado`); auditoría.
  - `cambiar_estado_local(p_venue_id, p_activo boolean)`: alterna entre `pendiente` (oculto) y `activo` (publicado); exige al menos una cancha activa y un horario; no toca `suspendido` ni `archivado`.
  - Ambas `security definer`, `search_path=''`, ejecución solo para `authenticated`.
- Pruebas manuales en transacción revertida (remoto): dueño guarda tramos válidos ✔; solapamiento rechazado con `horario_solapado` ✔; usuario sin permiso recibe `permiso_denegado` ✔.
- `database.types.ts` regenerado con el MCP de Supabase; el formato difiere del CLI usado antes (el diff es grande). Pendiente: confirmar que la CI lo acepte.
- UI: "Mi local" incluye Horarios (por día, hasta 3 tramos, "00:00" como cierre = medianoche) y Publicación (interruptor con requisitos visibles).
- Alta: `/registrar-local` (fuera del layout del panel) llama a `crear_local`; el local queda oculto hasta publicarlo. El CTA "Registrar mi cancha" de la home apunta ahí.
- Sin verificar en navegador con sesión: el flujo autenticado de horarios, publicación y alta. Falta una cuenta de prueba.

## Migración #1: turnos fijos semanales (07/12/2026)

- Migración `20261207005042_turnos_fijos_gestion` aplicada al remoto (`eikipkjfbwibdullbjrh`). Agrega `recurring_bookings.notas`, `privado.normalizar_telefono`, `privado.generar_ocurrencias_turno_fijo`, reescribe `crear_reserva_recurrente` (solapamiento → `turno_fijo_solapado`) y agrega `liberar_fecha_turno_fijo`, `pausar_turno_fijo`, `reactivar_turno_fijo`, `extender_turno_fijo`, `actualizar_turno_fijo` y `convertir_reserva_en_turno_fijo`. Todas `security definer`, `search_path = ''`, ejecución solo para `authenticated`.
- Pruebas `supabase/tests/turnos_fijos.sql` en transacción revertida (`begin ... rollback`): 11/11 OK. Sin residuos.
- UI en `/panel/turnos`:
  - Agenda: etiqueta "Turno fijo" en la lista y en la grilla; en el detalle, "Ver abono", "Liberar esta fecha" (doble toque) y "Convertir en turno fijo" para turnos sueltos con teléfono.
  - Alta: casilla "Repetir todas las semanas (Turno fijo)" con 8, 12 o 26 semanas; teléfono obligatorio cuando se marca.
  - Pestaña "Turnos fijos": orden lunes a domingo por hora; aviso cuando quedan menos de 4 semanas; Extender, Pausar/Reactivar, Editar notas y contacto, Dar de baja (doble toque).
- Verificación: `npm run typecheck` sin errores; `npm run lint -w @tuki/web` sin advertencias; `npm test` 20/20; `npm run build` rc=0.
- No verificado: pantallas de turnos fijos con sesión real (falta cuenta de prueba) y auditoría visual en 320 a 2560 px. Tampoco se probó en Safari iOS ni en Android.
- Pendiente: `database.types.ts` fue regenerado con el MCP de Supabase, no con la CLI; confirmar que la CI lo acepte.

## Tarifas por franja y cobros en `/panel/local` (07/12/2026, sin migraciones nuevas)

- Usa las funciones ya existentes en la base: `guardar_tarifa` (tabla `pricing_rules`), `guardar_cuenta_cobro` (tabla `venue_payment_accounts`) y `actualizar_local` para la seña.
- Tarifas (sección "Tarifas"): alta y edición por nombre, cancha (o todas), días, franja (00:00 = medianoche), precio en la moneda del local, prioridad y vigencia. No se borran: se activan o desactivan.
- Precios dinámicos: ya estaban conectados en el servidor. `precio_turno` lee `pricing_rules`; `disponibilidad` (grilla pública `/v/[slug]`) y `crear_hold` (reserva) usan `precio_turno`. No hubo que cambiar nada para que la grilla refleje las tarifas.
- Cobros y señas (sección "General"): medio de cobro (transferencia, Mercado Pago o efectivo) y alias o CBU (120 caracteres). Porcentaje de seña (0 a 100). Solo el titular edita; el resto ve los datos en lectura.
- `guardarSenaPorcentaje` lee los campos actuales de `venues` y los devuelve a `actualizar_local`, porque esa RPC reemplaza todos sus campos.
- Comprobante `/reserva/[codigo]`: ver la migración #2 abajo.
- Limitación: el aviso de seña en el formulario de turnos (`ficha.senaPorcentaje`) se actualiza al recargar el panel.
- Limitación: la base permite una sola cuenta de cobro por local (`venue_payment_accounts` tiene clave primaria `venue_id`).
- Verificación: `npm run typecheck` sin errores; `npm run lint -w @tuki/web` sin advertencias; `npm test` 20/20; `npm run build` rc=0.
- No verificado: las pantallas con sesión real (falta cuenta de prueba), la auditoría visual en 320 a 2560 px, y que la seña se refleje en el formulario de turnos sin recargar.

## Migración #2: datos de cobro en `consultar_reserva` y bloqueos de cancha (07/12/2026)

- Migración `20261207120000_consultar_reserva_datos_cobro` aplicada al remoto (`eikipkjfbwibdullbjrh`). Reescribe `consultar_reserva` (`security definer`, `search_path = ''`) y agrega la clave `cobro`: medio y alias o CBU del local, solo cuando la seña está pendiente (`pending_payment`, sin `sena_cobrada_en`, con monto > 0). En los demás casos vale `null`. Grants verificados: anon y authenticated ejecutan; `prosecdef = true`; `proconfig = search_path=""`.
- Comprobante `/reserva/[codigo]`: tarjeta "Pagá la seña" con monto exacto, medio, alias o CBU, botón "Copiar alias" y botón "Avisar al local por WhatsApp" (`wa.me` con el número del local). Con la seña cobrada o cancelada, la tarjeta no aparece.
- Bloqueos de cancha en `/panel/turnos`: botón "Bloquear cancha". Destino: todo el local, todas las canchas descubiertas (`techada = false`) o una cancha. Motivo: lluvia, mantenimiento, torneo, cierre temporal u otro. Rango en pasos de 30 minutos y detalle opcional de hasta 300 caracteres.
  - La agenda muestra "Bloqueos del día" sobre la lista y la grilla. En la grilla, el casillero aparece como "Bloqueado · motivo" y no se ofrece como libre.
  - `crear_bloqueo` no cancela turnos. Si el rango tiene turnos activos, el aviso lo dice y pide revisarlos.
  - Las canchas descubiertas se bloquean con una llamada por cancha. Si una falla, las anteriores quedan guardadas y el mensaje indica cuántas.
- Levantar bloqueos: ver la migración #3 abajo.
- Pendiente: la grilla pública de `/v/[slug]` depende de `disponibilidad`; confirmar que descuenta bloqueos del servidor antes de dar por cerrado el punto.
- Verificación: `npm run typecheck` sin errores; `npm run lint -w @tuki/web` sin advertencias; `npm test` 20/20; `npm run build` rc=0.
- No verificado: pantallas con sesión real (falta cuenta de prueba), auditoría visual en 320 a 2560 px, y el flujo de bloqueo en navegador.

## Migración #3: levantar bloqueos de cancha (07/12/2026)

- Migración `20261207130000_levantar_bloqueo` aplicada al remoto (`eikipkjfbwibdullbjrh`). Agrega `levantar_bloqueo(p_bloqueo_id uuid)`: `security definer`, `search_path = ''`, valida `privado.puede_administrar(venue_id)`, rechaza bloqueos ya terminados (`bloqueo_no_activo`), borra la fila y escribe en `audit_log` (`accion = levantar_bloqueo`) con el bloqueo original. Grants verificados: anon no ejecuta, authenticated sí; `prosecdef = true`; `proconfig = search_path=""`.
- Verificado en remoto: con un id inexistente devuelve `bloqueo_no_encontrado` (P0002). La rama de permiso denegado no se probó: requiere una sesión autenticada.
- `disponibilidad` descuenta `venue_blocks` (verificado en la definición vigente: `not exists` sobre `venue_blocks` por cancha o local completo). La grilla pública `/v/[slug]` usa esa función, así que el bloqueo se refleja allí.
- UI en `/panel/turnos`: "Levantar bloqueo" en "Bloqueos del día" y en el casillero "Bloqueado" de la grilla. Doble toque: el primero marca, el segundo confirma; se desarma a los 4 segundos. Los bloqueos ya terminados no ofrecen la acción.
- Tono `aviso` (ámbar, `alerta-suave`) agregado a `Tono`. El aviso de bloqueo con turnos reservados lo usa; ya no aparece como error rojo.
- `database.types.ts`: agregada la entrada de `levantar_bloqueo` a mano, en el orden alfabético del bloque. Pendiente: regenerarlo con CLI o MCP para confirmar que la CI lo acepte.
- Verificación local: `typecheck` sin errores; `lint` sin advertencias; `npm test` 20/20; `npm run build` rc=0.
- No verificado: pantallas con sesión real (falta cuenta de prueba), auditoría visual en 320 a 2560 px, y la confirmación de doble toque en navegador.

## Extras por reserva y catálogo (07/12/2026, sin migraciones nuevas)

- Base existente, sin cambios: `venue_extras` (catálogo), `booking_extras` (cargos con nombre y precio congelados), `guardar_extra` y `agregar_extra_reserva` (suma el precio al `monto_total_centavos` del turno). Grants a authenticated verificados en la migración `20261205030000`.
- Detalle de turno (`/panel/turnos`): sección "Extras del turno" con selector de extra y cantidad (1 a 20), botón "Agregar al turno" y lista de extras cargados. Aparece para turnos pendientes o confirmados. El total y el "Queda por cobrar" se actualizan con el monto que devuelve el servidor.
- Catálogo: sección "Extras" en Mi local (solo titular): alta, edición y disponibilidad. Cambiar el precio no altera extras ya cargados.
- Migración `20261207140000_extras_equipo_ve_inactivos` aplicada al remoto: política `extras visibles para el equipo del local` (select, `privado.puede_administrar(venue_id)`). El catálogo de Mi local muestra también los extras inactivos y permite reactivarlos.
- Pendiente: el cobro de extras pasa por Caja (`registrar_movimiento_caja`); no se verificó que el saldo de Caja incluya el extra agregado.
- Verificación: `typecheck` sin errores; `lint` sin advertencias; `npm test` 20/20; `npm run build` rc=0.
- No verificado con sesión real: falta cuenta de prueba.

## Cierre de extras y caja (07/12/2026)

- Caja (solo lectura): `registrar_movimiento_caja` calcula el saldo de `cobro_saldo` como `monto_total_centavos` menos la seña cobrada menos los cobros ya registrados. `agregar_extra_reserva` suma el extra a `monto_total_centavos`, así que el saldo lo incluye. El panel muestra el mismo total en "Queda por cobrar".
- Cobro de saldo permitido solo para turnos `confirmed` o `completed`; los extras se agregan en `hold`, `pending_payment` o `confirmed`.
- Verificación: `typecheck` sin errores; `lint` sin advertencias; `npm test` 20/20; `npm run build` rc=0.
- Pendiente: verificación con sesión real (falta cuenta de prueba).

## Limpieza total de datos de prueba en producción (07/12/2026)

- Autorizada por el dueño. Estructura, migraciones, `cities` y `categories` se conservan. Config global conservada: `plataforma_ajustes` (1 fila), `plans` y `commission_rules` (vacías).
- Borrado en una sola transacción: `audit_log`, `booking_extras`, `turno_enlaces`, `pos_transactions`, `payments`, `reviews`, `notification_outbox`, `webhook_events`, `venue_blocks`, `recurring_bookings`, `bookings`, torneos e inscripciones, búsquedas y reportes, `pricing_rules`, `operating_hours`, `venue_extras`, cuentas de cobro, fotos, `venue_members`, `venue_subscriptions`, `resources`, `venues` (incluido `padel-club-usera`), `plataforma_roles`, `privado.clave_dni`, `profiles` y `auth.users`.
- Conteo posterior: todas las tablas de `public` y `privado` en 0, salvo `categories` (3), `cities` (2) y `plataforma_ajustes` (1). `auth.users` = 0.
- Storage: queda 1 objeto de prueba en `locales-logos`: `4a6f2b9c-cd0e-49ea-9eb9-8c043a79d144/77eb108c-562e-46a7-9dfe-807b94565b07.png`. El borrado por SQL está bloqueado por Supabase (`storage.protect_delete`). Pendiente: borrarlo con la API de Storage usando service role, que no está disponible en este entorno.
- Web: `https://tuki-app.com.ar/` responde 200 con título "Tuki · Reservá tu cancha" y sin mensajes de error; `/reservar` responde 200; `/v/padel-club-usera` responde 404.

## Correcciones de la auditoría E2E (sin migraciones, sin cambios de base)

- **Reserva logueada**: `confirmarHold` recibe la sesión del jugador y usa `clienteConSesion`, igual que `crearHold`. Antes confirmaba con el cliente anónimo y `confirmar_hold` rechazaba con `sin_permiso`, dejando el hold huérfano. Causa: `packages/core/src/backend/reservas.ts`, `apps/web/src/lib/acciones.ts`.
- **`/reservar/turno` sin cookie de ciudad**: si la URL trae `slug` del local, la ciudad sale de `obtenerLocal(slug)`. Ya no redirige a `/ciudad` y pierde el horario.
- **Registro colgado**: `FormularioCuenta` corta `supabase.auth.setSession` a los 6 s. Si falla después del alta, muestra "Tu cuenta se creó… Ingresá con tu DNI y clave". Causa probable, no reproducida en local.
- **WhatsApp del comprobante**: el mensaje ya no afirma que la seña está hecha. Dice "reservé el turno {código} ({fecha}, {hora}). Te comparto el comprobante de la seña."
- **Caja**: el cobro de saldo permite elegir la fecha del turno y buscar por cliente o código. El servidor ya aceptaba cualquier reserva confirmada del local; la restricción era solo de la UI.

Verificación: `npm run typecheck`, `npm test` (20/20), `npm run build` y ESLint sobre los archivos tocados, todo en verde. Pendiente: repetir en producción el flujo de jugador logueado (confirmación sin hold) y el cobro de saldo con fecha futura.

## Ubicación única en la web pública del jugador (sin migraciones)

- **Selector único arriba a la derecha** (`components/landing/SelectorCiudad.tsx`, en `Navegacion`): muestra la ciudad activa o "Elegir ciudad" en la primera visita. Lista Argentina y España con sus ciudades activas de `cities`. Al elegir guarda `tuki_ciudad` y refresca la vista. En 320 px entra junto al logo y el menú.
- **Sin repeticiones**: se quitó el desplegable de ciudad de la portada (queda deporte) y de `/reservar` (quedan deporte, día y franja). Se quitó "Cambiar ciudad" del pie.
- **Sin bloqueos**: `ciudadOIr` ya no redirige a `/ciudad`. Sin cookie usa Rafaela por defecto y la pantalla no cambia.
- **Rutas de compatibilidad**: `/ciudad` redirige a `/reservar`. `/ciudad/elegir` sigue guardando la cookie y, si el slug es inválido, redirige a `/reservar`.
- Verificación: capturas en 320 px y 1280 px, sin desborde horizontal a 320 px. Cambiar a Madrid guarda la cookie `madrid` y `/reservar` muestra "Locales publicados en Madrid".
- Pendiente: el modal de bienvenida de primera visita no se implementó. Sin cookie, la lista muestra Rafaela aunque el selector diga "Elegir ciudad".

## Migraciones #1 a #3: DNI/NIE, duración variable y equipo por titular (07/12/2026)

Aplicadas al proyecto remoto, una por una, después de probarlas en transacción revertida y en una base local Postgres 16 con las 29 migraciones en orden (0 errores).

### Corrección de un registro anterior
- El commit `fe72099` y la versión previa de esta sección afirmaban que `validarDni` ya rechazaba los NIE. Ese cambio **no se aplicó** (falló un reemplazo en silencio). Hasta `e355de8`, un NIE como `X1234567L` se guardaba como `1234567`, es decir, un DNI ajeno. Corregido en `e355de8`; la validación real está en `apps/web/src/lib/cuenta-dni.ts`.

### Migración #1 · `20261208000000_dni_nie.sql` (aplicada, commit `e355de8`)
- `profiles_dni_check` acepta DNI argentino (7–8 dígitos), DNI español (8 dígitos + letra) y NIE (X/Y/Z + 7 dígitos + letra).
- `servidor_alta_perfil` y `servidor_buscar_cuenta_dni` usan el mismo criterio (la búsqueda normaliza mayúsculas y espacios).
- UI: "DNI o NIE" en `/registro` e `/ingresar`.

### Migración #2 · `20261208010000_duracion_variable.sql` (aplicada)
- `resources.duraciones_permitidas smallint[]`: una o dos duraciones, de 30 a 240 minutos en múltiplos de 15. La base es la menor.
- `disponibilidad`, `crear_hold` y `crear_reserva` reciben `p_duracion_minutos` (opcional). El precio es proporcional y lo calcula el servidor: `precio_turno × duración / duración_base`. Una duración no permitida devuelve `duracion_no_permitida`.
- `guardar_duraciones_cancha(p_resource_id, p_duraciones)`: sólo el titular.
- Resultados (transacción revertida): 60 min → 14 turnos y 90 min → 9 turnos en el día de prueba; 45 min rechazado; precio 60 = 10000, precio 90 = 15000; hold de 90 min con seña de 15000; `guardar` sin sesión → `sin_permiso`.
- UI: en `/panel/local` › Canchas, checkboxes 60/90 (una o ambas). En `/v/[slug]`, selector de duración que recalcula horarios y precios. En `/reservar/turno` se muestra la duración del turno. En `/panel/turnos`, al cargar un turno se elige la duración si la cancha vende dos; los turnos fijos usan la base.

### Migración #3 · `20261208020000_equipo_permisos_titular.sql` (aplicada)
- `privado.puede_gestionar_local` = titular o super admin. Ficha, canchas, tarifas, horarios, extras, publicación y fotos/logo pasan a ser sólo del titular.
- El encargado conserva agenda, turnos, bloqueos y caja (`puede_administrar`).
- `listar_equipo_local`, `agregar_miembro_local(p_venue_id, p_dni, p_rol)`, `cambiar_rol_miembro`, `quitar_miembro_local`. Todas `security definer`, `search_path = ''`, auditadas en `audit_log`. Impiden dejar el local sin titular (`ultimo_titular`).
- Resultados (transacción revertida): lista del titular con 2 personas; alta OK; alta repetida → `ya_es_miembro`; DNI sin cuenta → `persona_sin_cuenta`; cambio de rol y baja OK; quitar o degradar al último titular → `ultimo_titular`; 4 filas en `audit_log`. Encargado: `listar_equipo_local`, `agregar_miembro_local`, `guardar_extra` y `guardar_recurso` → `sin_permiso`; caja OK.
- UI: `/panel/local` › Equipo, sólo titular. Lista con nombre y DNI/NIE, alta por DNI/NIE con el mensaje de "no tiene cuenta", cambio de rol y baja con doble toque (ventana de 4 segundos).

### Tipos de la base
- `packages/core/src/backend/database.types.ts` regenerado con la CLI de Supabase contra la base local migrada. Cambia respecto del archivo anterior la forma de `__InternalSupabase` (versión distinta de la CLI), además de las funciones y columnas nuevas.

### Verificación
- `npm run typecheck`, `npx eslint src` (en `apps/web`), `npm test` (25/25) y `npm run build`: todos con código de salida 0.
- **No verificado en navegador.** La UI nueva no se probó en un navegador real ni en Safari/Chrome. Queda por revisar: Equipo (doble toque, mensajes), selector de duración en `/v/[slug]` y `/panel/turnos`.

### Pendientes y decisiones abiertas
- Permisos de **torneos** (`torneos` y `torneo_*`) no se cambiaron: siguen con `puede_administrar`.
- Al cambiar las duraciones de una cancha, las reservas ya activas conservan su `termina_en`.
- La grilla de `/panel/turnos` (vista por cancha) muestra la duración base; el selector de 90 minutos está en el alta de turno.
- Los turnos fijos (`crear_reserva_recurrente`) no reciben duración: se cargan con la base.
- Logo de prueba en Storage (`locales-logos/4a6f2b9c-…/77eb108c-…png`): sigue pendiente de borrado manual desde el dashboard (`storage.protect_delete` impide borrarlo por SQL).

## Íconos de la app y panel de administración /admin (08/12/2026)

### Íconos (commit `2d2434e`, en `main`)
- `app/icon.svg`, `app/apple-icon.png` (180 px, opaco, para iPhone), `app/favicon.ico` (16 y 32 px, RGBA: Turbopack rechaza PNG RGB dentro del .ico), `app/manifest.ts` e `public/icons/icon-192.png` e `icon-512.png`.
- Verificado: build compila y las rutas generan. **Sin verificar visualmente** en Chrome, Safari iOS ni Android.
- Pendiente del dueño: borrar desde el dashboard de Storage el logo de prueba que el borrado por SQL no permite (`storage.protect_delete`).

### Migración `20261208030000_admin_plataforma.sql` (aplicada al remoto)
- Once funciones `public.admin_*` (security definer, `search_path = ''`), todas validan `privado.es_super_admin()` y registran en `audit_log`:
  `admin_soy_admin_general`, `admin_resumen_plataforma`, `admin_listar_ciudades`, `admin_guardar_ciudad`, `admin_listar_locales`, `admin_cambiar_estado_local`, `admin_editar_local`, `admin_reasignar_titular`, `admin_buscar_persona_por_email`, `admin_locales_de_persona`, `admin_registrar_clave_temporal`.
- Helper `privado.exigir_admin_general()`. EXECUTE solo para `authenticated`; revocado de `public` y `anon`.
- Probada antes en una transacción revertida (33/33 OK). Verificación posterior en remoto: las 11 funciones existen con `search_path=""` y SECURITY DEFINER; ejecutores `authenticated` y `postgres`.
- Tipos regenerados (`packages/core/src/backend/database.types.ts`). Commit `a4e80e6`.

### Pantalla `/admin` (apps/web/src/app/admin, components/admin, lib/api/admin.ts, lib/admin-clave.ts)
- Siete pestañas: Resumen, Locales, Moderación y ajustes, Ciudades y deportes, Planes y comisiones, Usuarios y soporte, Auditoría.
- Acceso: la sesión vive en el navegador, así que el servidor no la puede leer al pedir la página. `PanelAdmin` consulta `admin_soy_admin_general` y, si no es admin_general, muestra 404 con `notFound()`. **Limitación:** la respuesta HTTP sigue siendo 200 porque la comprobación ocurre en el navegador. La protección real son las RPC.
- Enlace "Admin Tuki" en el pie: solo si hay sesión y la cuenta es admin_general.
- Clave temporal de 6 dígitos: `generarClaveTemporal` (server action) verifica admin con el token de la persona, registra la auditoría y fija la clave con `service_role`. Se muestra una sola vez. No obliga a cambiarla en el próximo ingreso (requiere una columna nueva, no autorizada).
- Pruebas: typecheck, lint, `npm test` (25/25) y `npm run build` pasan. En navegador headless, visita anónima a `/admin` muestra el 404 sin errores de consola, y el pie de la portada carga sin el enlace admin.
- **No probado con una cuenta admin real**: el dueño todavía no tiene la cuenta asignada como admin_general.

### Bloqueo: edición de comisiones
- `guardar_comision(p_plan_codigo text, p_porcentaje smallint)` no se puede llamar desde el navegador: PostgREST envía números como `integer` y no hay cast implícito a `smallint` (mismo fallo que corregí en `admin_editar_local`).
- La pestaña muestra las comisiones vigentes en solo lectura y lo dice.
- Corrección propuesta (migración nueva, **pendiente de OK del dueño**): reemplazar la firma por `integer`, validar 0 a 100 y castear a `smallint` al insertar.

### Pendientes
- Asignar a la cuenta del dueño el rol admin_general, después de que se registre con su DNI, con esta sentencia (ejecutar en el SQL editor, sin guardar el DNI en el repo):
  `insert into public.plataforma_roles (user_id, rol) select id, 'admin_general' from public.profiles where dni = '<DNI>' on conflict (user_id) do nothing;`
- Corrección de `guardar_comision` (arriba).
- Reportes (`listar_reportes`, `resolver_reporte`) no están en la pantalla todavía.
- Soporte "abrir /panel en modo lectura" no está construido.

## Bloque 1: autogestión del jugador (08/12/2026)

- **Deploy verificado:** `dpl_HgDanPMVeXHHsyvT3jMppcbWTJuN` (commit `3ca36f4`) READY en producción.
- **`/mi-perfil`** (visible en el menú sólo con sesión): DNI en sólo lectura; nombre, apellido, WhatsApp y email de contacto por `guardar_perfil` (RPC existente, sin migración nueva).
- **Cambiar clave** por `POST /api/cuenta/cambiar-clave`: verifica la clave actual con `servidor_verificar_clave` (mismo conteo de fallos y bloqueo de 20 min que el ingreso) y guarda la nueva con `servidor_definir_clave`. Sólo servidor (service role). Sin migración nueva. **Requiere `SUPABASE_SERVICE_ROLE_KEY` en Vercel** (igual que el ingreso por DNI).
- **Reprogramar turno: pendiente.** No existe RPC. Requiere migración `reprogramar_reserva`; propuesta SQL entregada, sin aplicar hasta autorización explícita.
- Verificado: `npm run typecheck` OK, `npx eslint src` OK, `npm test` 25/25, `npm run build` OK.
- Sin verificar: `cambiar-clave` de punta a punta (requiere service role en este entorno) y capturas de `/mi-perfil` en 320–2560 px.

### Reprogramar turno: migración aplicada en remoto (08/12/2026)

- Migración `20261208050000_reprogramar_reserva.sql` aplicada en `eikipkjfbwibdullbjrh`. Tipos regenerados (sólo se agrega `reprogramar_reserva`).
- Reglas: plazo = `cancelacion_horas` del local desde el inicio original; precio = `precio_turno` prorrateado por duración (igual que `crear_hold`); si el nuevo precio es menor a lo ya pagado (seña cobrada + cobros de saldo) se rechaza; la superposición la frena `reservas_sin_solapar`; misma cancha o cancha del mismo deporte del mismo local.
- Prueba en remoto dentro de transacción revertida: 8/8 casos OK (T1 mismo precio, T2 otra cancha más cara, T3 precio menor a lo pagado, T4 ocupado, T5 fuera de plazo, T6 otro deporte, T7 código inexistente, T8 horario pasado), auditoría registrada y EXECUTE para `anon`.
- **UI resuelta** (ver abajo).

### Cambiar horario desde /reserva/[codigo] (08/12/2026)

- Migración `20261208060000_consultar_reserva_ids_reprogramar.sql` aplicada en remoto: `consultar_reserva` devuelve además `venue_id`, `recurso_id` y `categoria_id`. Prueba en transacción revertida: 18 claves, ids correctos, EXECUTE para `anon`.
- Selector en `apps/web/src/components/ReprogramarTurno.tsx`: cancha del mismo deporte del local, día, horarios libres con importe prorrateado (`disponibilidad`), resumen con importe antes de confirmar, saldo pendiente y confirmación por `reprogramar_reserva`.
- Plazo: se muestra la fecha y hora límite (`cancelacion_horas` del local, desde el inicio original). Se calcula en el servidor; la RPC lo vuelve a validar.
- Limitación conocida: el selector descuenta sólo la seña cobrada. Si hubo cobros de saldo en caja, la RPC rechaza un horario más barato que lo pagado y el mensaje lo explica.
- Verificado: `typecheck` 0 errores, `eslint src` sin errores, `npm test` 25/25, `npm run build` OK.
- Sin verificar visualmente en 320 a 2560 px ni de punta a punta con reservas reales (el remoto no tiene locales cargados).

## Bloque 2: herramientas operativas del panel (08/12/2026)

- **Clientes** (`/panel/clientes`, en el menú del panel): lista de `crm_clientes_local` con buscador por nombre o teléfono (clientes sin cuenta), reservas, faltazos, última visita y alerta por faltazos. Sin migración.
- **Exportar CSV** en `/panel/caja`: movimientos del día que se ve (la caja sólo muestra hoy) y resumen por medio de pago. UTF-8 con BOM, separador `;`, decimal `,`. Protege contra fórmulas en celdas. Sin migración.
- **Cambiar horario** desde el detalle del turno (`/panel/turnos`): cancha, día y horario libre con importe, usando `reprogramar_reserva` (el equipo del local no tiene plazo). Sin migración.
- **Migración `20261208070000_clientes_notas_editar_turno`** aplicada al remoto (`eikipkjfbwibdullbjrh`) con autorización del dueño, tras pruebas en transacción revertida. Contiene:
  - Tabla `cliente_local` (venue_id, clave, nota ≤500, bloqueado, RLS sin acceso directo). Clave = id de cuenta o teléfono de quien reservó sin cuenta.
  - `guardar_cliente_local`: nota y bloqueo por cliente, sólo equipo del local o plataforma (`42501` para el resto). Auditoría.
  - `crm_clientes_local` amplía la salida con teléfono, DNI/NIE, bloqueado y nota. Sólo equipo del local o plataforma.
  - `editar_reserva_panel(codigo, total, notas)`: edita importe y notas de turnos pendientes o confirmados. El importe no puede bajar de lo ya cobrado (seña + cobros de saldo). La seña se recalcula si no está cobrada.
  - `crear_hold`: rechaza con `cliente_bloqueado` a quien esté bloqueado en ese local (por id de cuenta o teléfono). Cuerpo igual a la versión anterior más esa validación.
- **Bloqueo: alcance real.** Sólo bloquea las reservas online que pasan por `crear_hold`. No bloquea `reprogramar_reserva` (el jugador puede cambiar un turno ya reservado) ni las reservas cargadas desde el panel. Pendiente de decisión del dueño si debe extenderse.
- **UI Bloque 2 completa:**
  - `/panel/clientes`: ficha con DNI/NIE (o "Sin DNI cargado"), teléfono, nota interna del club (≤500) y botón Bloquear / Desbloquear con texto de estado.
  - `/panel/turnos`: formulario "Editar importe y notas" (importe en pesos, notas ≤500). Muestra el motivo del servidor si el importe queda por debajo de lo cobrado.
  - Reserva online bloqueada: mensaje "No podemos tomar reservas online en este club para tu cuenta. Comunicate con el local."
- Verificado: `npm run typecheck` exit 0, `npx eslint src` exit 0, `npm test` 25/25, `npm run build` OK (incluye `/panel/clientes`). Pruebas SQL de la migración: 10 casos en transacción revertida, todos pasan.
- Sin verificar visualmente en 320–2560 px ni con datos reales (el remoto no tiene locales cargados).
- Limitación conocida: el CSV exporta sólo el día que se ve (caja no tiene rango de fechas).

## Pulido previo a producción (rama `claude/optimistic-wright-bd9wd9`, sin merge)
- **CI:** aplica las 34 migraciones en bucle (una nueva se cubre sola) y corre las 9 pruebas SQL, incluidas `ciudades_paises`, `clave_dni`, `cuentas_dni_servidor`, `turnos_fijos` y `limpieza_datos_prueba` (termina en ROLLBACK). Nuevo paso `npm run lint` (core y web). Probado localmente en PostgreSQL 16: 34 migraciones y 9 pruebas, todas exit 0. CI usa PostgreSQL 17; esa corrida queda para GitHub.
- **Configuración:** TypeScript `^5.9.3` en core y web. `npm run lint` en la raíz (agrega `packages/core/eslint.config.mjs`). Headers de seguridad y CSP en `apps/web/next.config.ts` (única fuente); `vercel.json` de la raíz eliminado y `apps/web/vercel.json` queda con la config de build. La CSP usa `'unsafe-inline'` en `script-src` (Next sin nonce) ; los dominios de Mercado Pago se quitaron el 08/12/2026. Sin violaciones en `/`, `/reservar`, `/torneos`, `/ingresar`, `/panel`, `/admin` a 390 y 1280 px. No se probó con Mercado Pago real.
- **Seguridad:** `/api/avisos/enviar` compara el secreto en tiempo constante (`lib/secreto.ts`) y responde 401 si no está configurado o no coincide. `/api/cuenta/*` limita a 10 intentos por minuto por IP (`lib/rate-limit.ts`, 429 con `Retry-After`). Límite: la memoria es por instancia serverless, así que el tope real es por instancia; el bloqueo por clave fallida de la base no cambia.
- **Avisos:** `.github/workflows/cron-avisos.yml` dispara el worker cada 10 min (GitHub no baja de 5). Requiere el secreto `AVISOS_SECRET` y la variable `AVISOS_URL` del repo. `.env.example` documenta `AVISOS_SECRET` y `MAIL_FROM` (obligatoria: `lib/correo.ts` no lee `SMTP_FROM`).
- **Cobro en línea:** la integración con Mercado Pago (webhook, traducción de estados) se retiró el 08/12/2026; ver "Estado vigente".
- **Caché:** ficha del local (60 s), extras (60 s), categorías (10 min), fotos y logo (15 min, las URLs firmadas duran 1 h) con `unstable_cache`. Los horarios disponibles y el flujo de reserva (`obtenerLocalActual`) no se cachean. Un cambio del local tarda hasta ese tiempo en verse. `/explorar` es solo una redirección a `/reservar`. Las páginas públicas ya cargaban datos en el servidor; la ficha tenía tres esperas en fila y ahora van en paralelo.
- **Imágenes:** fotos y logo del local con `next/image` (`remotePatterns` para `/storage/v1/object/sign/**` del proyecto Supabase). Logos `tuki-logo.svg` y `tuki-wordmark.svg`: 19,3 KB a 11,7 KB redondeando decimales de paths (diferencias solo en bordes antialiasados). No se llega a <4 KB sin redibujar. Los 3 SVG de categorías ya usan solo `#002D69` y `#FFE374`, sin fondo, pero pesan 76 a 98 KB (potrace); sin optimizar.
- **Modularización:** `lib/api/panel.ts` ahora re-exporta `lib/api/panel/{base,turnos,caja,local,clientes}.ts`. Los helpers internos quedaron exportados desde cada módulo.
- **Estados:** `loading.tsx` en `v/[slug]`, `torneos`, `mis-turnos`, `mi-perfil`, `panel`, `admin`; `error.tsx` en `(cliente)`, `panel`, `admin`. `robots.ts` y `sitemap.ts` (locales activos y torneos publicados, 1 h). `/reservar` se indexa (es el buscador); se bloquean sus subrutas. El sitemap no se probó con slugs reales: el remoto no tiene locales activos.
- **Gating:** la sesión vive en `localStorage`, así que un `proxy.ts` no la ve y no se creó. `Shell` del panel ya no monta pantallas internas mientras verifica la sesión (esqueleto) ni si falla (error con reintento). `/admin` ya verificaba antes de mostrar contenido. La protección real sigue siendo RLS y RPC.
- **Táctil:** controles interactivos del panel de 44 a 48 px (`Controles`, `PanelTurnos`, `PanelHoy`, `Hoja`, `Shell`, casillas de `ExtrasLocal` y `FormularioTurno`, chips de `MicrosBento`).
- Sin verificar visualmente en 320 a 2560 px.
