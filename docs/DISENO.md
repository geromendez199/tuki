# Dirección de arte y design system

## Personalidad
Agenda de barrio: claro, preciso y sin ruido. Tuki muestra qué horario está libre, cuánto cuesta y qué falta para confirmar. Nada de estética de dashboard ni de landing.

## Marca
- Logo: `apps/web/public/tuki-logo.svg`.
- Azul marino `#002D69` y amarillo `#FFE374`, tokens en `packages/core/src/ui/tokens.ts`.
- Tipografía: Figtree.

## Color en OKLCH y contraste
- Los tokens se escriben en hex por compatibilidad, pero se ajustan en OKLCH: para corregir un contraste se mueve solo L y se mantienen C y H (`packages/core/src/ui/color.ts`).
- Umbrales controlados por `contraste.test.ts`: WCAG 4,5:1 para texto y 3:1 para bordes y controles; APCA Lc 60 para texto y 30 para controles.
- Ícono de la app: monograma T amarilla sobre `#002D69` (`apps/web/src/app/icon.svg`). La palabra TUKI se usa en el menú, el pie y las piezas.
- Sin `backdrop-blur` ni fondos translúcidos: las barras fijas usan `bg-fondo` sólido.

## Reglas
- Grilla de 4/8 px. Máximo 4 tamaños tipográficos por pantalla.
- Objetivos táctiles de al menos 48 px. Foco visible. WCAG 2.2 AA.
- Estados completos en cada control: default, pressed, focus, disabled, loading, error, success.
- Diseñar también vacío, sin resultados, carga, error, sin conexión, sesión vencida, permisos negados y reintentos.
- Íconos Lucide, centralizados en `packages/core/src/ui/Icon.tsx`. Nada de emojis como iconografía.
- No comunicar solo con color (cancha libre, ocupada, bloqueada: texto y forma además del color).
- Respetar movimiento reducido.

## Estados de reserva (texto)
| Estado | Etiqueta |
|---|---|
| `pending_payment` | Esperando seña |
| `confirmed` | Confirmada |
| `completed` | Completada |
| `cancelled` | Cancelada |
| `no_show` | No se presentó |

## Prohibido por defecto
Degradados violetas, glassmorphism, tarjetas dentro de tarjetas, radios exagerados, sombras artificiales, neón, badges en exceso.

## Rediseño visual (Fase 2, presentación)

Alcance: solo presentación. No cambian rutas, RPC, validaciones, lógica de reserva ni la leyenda de seña.

### Paleta (tokens existentes, sin cambios)
- Papel `#FBF8F1` (fondo), tinta `#101B30` (texto), tinta secundaria `#4A5468`.
- Marino `#002D69`: títulos, bloques principales y acciones.
- Amarillo `#FFE374`: solo marcador detrás de cifras clave (precios) y dígitos de la cuenta regresiva sobre marino. Nunca fondo de texto largo.

### Tipografía
- Figtree (una sola familia). Pesos 400, 600 y 800.
- Escala por pantalla: 14 (notas y metadatos), 16 (cuerpo), 24 (subtítulos y nombres de local), 40 en móvil y 48 en escritorio (títulos de pantalla). Máximo cuatro tamaños visibles a la vez.
- `tabular-nums` en precios, horarios y cuenta regresiva.

### Composición
- Ancho máximo de escritorio 960 px para inicio y ficha; 1280 px para explorar (columna de filtros + resultados). Lectura 640 px en el flujo de reserva.
- Explorar: en escritorio, filtros en columna fija a la izquierda y resultados en 2 columnas (3 desde 1536 px). En móvil, botón fijo "Filtros" que abre una hoja inferior con Escape, botón de cierre y retorno de foco.
- Ficha del local: nombre grande, dirección, rango de turnos calculado desde los datos reales, servicios con íconos, botón para compartir por WhatsApp y grilla por cancha como pieza principal. Libre = borde marino sólido con precio; ocupado = borde punteado, fondo hundido y texto "Ocupado" con ícono.
- Reserva en tres pasos visibles (Horario, Datos, Confirmar) con barras de progreso, `aria-current` y texto en cada paso.
- Código de reserva en 40 px, copiable con botón propio.

### Decisiones y desvíos
- `Icon.tsx` vive en `apps/web/src/components/`, no en `packages/core/src/ui/`: `packages/core` es solo TypeScript sin React y su `tsconfig` no incluye `.tsx`. Los tokens siguen en `packages/core`.
- Lucide no tiene raqueta, cancha ni cesta. Pádel usa un círculo y tenis un punto con anillo; el nombre de la categoría aclara.
- Se quitó `focus-visible:outline-none` de los campos que tenía `/explorar`: anulaba el foco visible.
- Estados de carga reales con `useFormStatus` en los botones de reservar, confirmar y cancelar.
- Se evitan: degradados, sombras, tarjetas dentro de tarjetas, emojis, etiquetas en mayúsculas, numeración decorativa y flechas en enlaces.

### Verificación
- Capturas antes: `docs/capturas/antes-*.png`. Después: `docs/capturas/despues-*.png`, en 360, 768 y 1440 px.
- Sin scroll horizontal en ninguna ruta ni ancho. Consola sin errores en el recorrido.

## Rediseño "tope de gama" (rama diseno-tope-gama-1, en curso)

### Tokens nuevos
- `controlBorde` (claro `#8C846F`, 3,51:1 sobre papel; oscuro `#7D89A3`, 4,79:1 sobre superficie). Bordes de campos, chips y botones secundarios (WCAG 1.4.11, ≥ 3:1). Reemplaza `linea-fuerte` (1,67:1) en controles.
- Utilidad Tailwind `border-control-borde`.

### Contraste medido con los tokens (ratio WCAG)
| Par | Ratio | Uso |
|---|---|---|
| tinta `#101B30` / papel `#FBF8F1` | 16,21 | texto principal |
| texto-2 `#4A5468` / papel | 7,18 | texto secundario |
| texto-3 `#69728A` / papel | 4,53 | notas (pasa AA justo) |
| marino `#002D69` / papel | 12,54 | links, títulos |
| amarillo `#FFE374` / papel | 1,20 | **no usar como texto** |
| `controlBorde` / papel | 3,51 | bordes de controles |
| `linea-fuerte` / papel | 1,67 | solo decorativo, no bordes de control |
| blanco / marino | 13,30 | botón principal |
| marino / amarillo | 10,44 | precio y CTA del hero |
| texto-2 / superficie blanca | 7,61 | tarjetas |
| error `#B3261E` / papel | 6,16 | errores |
| ok `#1D7046` / papel | 5,72 | confirmaciones |
| claro `#F2EEE4` / noche `#0B1424` | 15,90 | texto oscuro |
| claro3 `#8E97AA` / noche | 6,28 | notas en oscuro |

### Decisiones
- Amarillo solo como relleno con texto marino (CTA del hero, precios en ficha, cuenta regresiva en oscuro). Nunca como texto sobre papel.
- Deportes con geometría propia de cancha (`LineasCancha` en `Icon.tsx`): fútbol 5 por la línea central y las áreas; pádel por la red y las líneas de servicio; tenis por las laterales de individuales. Lucide no tiene canchas.
- Cada local muestra el plano de su deporte en la tarjeta y en la cabecera de la ficha. Sin fotos de stock.
- Disponibilidad con tres señales: "Libre" (borde marino + texto), "Ocupado" (relleno neutro + texto, no seleccionable).
- Filtros: chips de deporte, tira de 7 días (el día actual dice "Hoy"), segmentos de franja y radios de techada. Se aplican en vivo con `FormularioVivo` (reescribe la URL sin recargar). Sin JavaScript, el formulario GET sigue funcionando.
- Límite de 4 tamaños tipográficos por pantalla: 40 / 24 / 16 / 14.

### Pendiente (no hecho en esta rama)
- Modo oscuro: `bg-marca` se resuelve a crema en oscuro. Resuelto el 12/12/2026: los bloques de marca usan `bloque` (ver "Niveles" más abajo), que en oscuro es marino de noche y nunca amarillo.
- Botón "Ver N locales" en la hoja móvil de filtros.
- Estados de carga con esqueleto; estado "En proceso" (hold) y "Cancelado/bloqueado" en horarios: el dato no llega al cliente hoy.
- Tarifa pico desde las 18 h: no hay dato de tarifa por franja en la lectura pública.
- Pie de página y navegación inferior en móvil.

## Portada `/`, excepción del 12/12/2026 ("cartel de club")

Excepción acotada a la ruta `/` (componentes en `apps/web/src/components/landing/portada/`). El resto de la app sigue las reglas de arriba sin cambios.

### Cinco licencias autorizadas (solo en `/`)
1. **Sombra plana dura**: desplazada, sin desenfoque. 4 px en botones y píldoras, 6 px en tarjetas, planillas y comprobante; 0.055 em en las palabras gigantes.
2. **Palabras gigantes**: Figtree 800, mayúsculas, tamaño en vw (o ajustado al ancho por `motion/fit.ts`), interlineado 0.85, tracking −0.035 em. Son decorativas (`aria-hidden`) salvo "¡HOY SE JUEGA!", que es el h2 de su sección.
3. **Bloques de color a pantalla completa**: cada sección o paso tiene un tono (`data-tono`: marino, papel, amarillo, noche).
4. **Movimiento con el scroll en pantallas grandes**: solo con ≥1024 px, puntero fino y sin movimiento reducido (secciones fijas, panorama horizontal, parallax). En el resto, todo queda quieto y en flujo normal.
5. **Un sello que gira**: `Sello` (140 px; 104 px en móvil), 18 s por vuelta. Se detiene con movimiento reducido.

### Tema fijo de cartel
- Variables propias `--lp-marino`, `--lp-amarillo`, `--lp-papel`, `--lp-noche`, `--lp-tinta` (y derivadas) tomadas de `--tuki-paleta-*`; `color-scheme: light`. La portada no cambia con el tema oscuro y no usa `bg-marca` ni `bg-bloque`.
- Los controles del layout que aparecen sobre el cartel (selector de ciudad, menú) van dentro de `.lp-claro`, que fija los tokens semánticos en sus valores claros.
- Amarillo nunca como texto sobre papel (1.20:1).

### Contraste medido (WCAG, mismas fórmulas que arriba)
| Par | Ratio |
|---|---|
| Amarillo sobre marino | 10.44 |
| Papel sobre marino | 12.54 |
| Blanco sobre marino (botón marino) | 13.30 |
| Marino sobre amarillo | 10.44 |
| Amarillo sobre noche | 14.47 |
| Papel sobre noche | 17.37 |
| Tinta sobre papel | 16.21 |
| Tinta 2 sobre papel | 7.18 |
| Marino sobre marino claro (etiqueta, tarjeta) | 11.41 |
| Ámbar sobre ámbar suave ("Esperando seña") | 5.76 |
| Tinta 2 sobre papel hundido (celda ocupada) | 6.57 |

### Forma
- Bordes de 2 px; radios solo `--tuki-radio-sm` (8 px) y `--tuki-radio-md` (12 px); botones en píldora de 48 px de alto con 24 px de relleno lateral.
- Tamaños de texto: 14, 16, 24 y 40/48 (h1 y títulos de sección). Las palabras gigantes son gráfico.
- Separación entre secciones: ≥96 px en escritorio, ≥64 px en móvil.

### Dibujos
Todo SVG hecho a mano, sin fotos ni bancos de imágenes ni bibliotecas de ilustración. Las canchas salen de una sola geometría en metros (`components/LineasCancha.tsx`): pádel 20×10 (servicio a 6.95 m de la red, vidrios punteados 0.4 m afuera), fútbol 5 40×20 (círculo r3, áreas semicirculares r6, puntos a 6 y 10 m, arcos 3×1), fútbol 7 50×30, tenis 23.77×10.97 (dobles 1.37 m, servicio a 6.40 m). Grosor de línea 1/70 del lado corto, mínimo 2 px. El wordmark sale de `public/tuki-wordmark.svg` sin cambios de forma (se separa por letra para animarlo).

### Honestidad
- Las planillas y el comprobante son ejemplos con datos ficticios: llevan la etiqueta "Ejemplo" y el cierre lo aclara en texto.
- Sin reseñas, cifras, precios reales, pagos online, avisos por email o WhatsApp ni app nativa.
- La ficha de auditoría se reemplazó por "Torneos" (los locales no tienen vista de auditoría) y "Caja y gastos" quedó "Caja del día" (el panel no registra gastos).

### Recursos externos
GSAP 3.15.0 (ScrollTrigger; licencia estándar de GSAP, uso comercial permitido) y Lenis 1.3.27 (MIT), cargados con `import()` dinámico solo en `/`. Íconos Lucide del sistema (`Icon.tsx`). No se usaron SVGO ni plugins DrawSVG/MorphSVG: los SVG se optimizaron a mano y los trazos se animan con `pathLength=1` + `stroke-dashoffset`. No hay recursos de terceros que registrar en `docs/ASSETS.md`.

## Niveles del cartel en toda la app (12/12/2026)

La identidad de la portada se aplica en tres niveles. Cada ruta tiene uno; no se mezclan.

| Nivel | Rutas | Se hereda | No |
|---|---|---|---|
| A. Cartel liviano | `/explorar`, `/v/[slug]`, `/reservar*`, `/reserva/[codigo]` | Cabecera de bloque, planos de cancha, sombra dura de 4 px en la acción principal y tarjetas destacadas, planilla Libre/Ocupado/Elegido, cuenta regresiva amarilla sobre el bloque | Secciones fijas, Lenis, canvas, parallax |
| B. Cuenta y comunidad | Ingreso, registro, perfil, mis turnos, buscar equipo, torneos, ciudad, legales, registrar local | Cabecera compacta (96–160 px), tipografía y botones del kit | Sombra dura salvo en el botón principal; planos grandes salvo en estados vacíos |
| C. Herramienta | `/panel/*`, `/admin` | Tokens, tipografía, botones sin sombra, foco, estados y densidad | Sombra dura, palabras gigantes, animación de más de 150 ms |

### Kit compartido (`apps/web/src/components/cartel/`)
- `PlanoCancha.tsx`: única geometría de canchas (antes `components/LineasCancha.tsx`), `PlanoCancha` toma `currentColor` y `deporteDeCategoria(slug)` mapea la categoría de la base al plano.
- `Pelota.tsx`, `Planilla.tsx` (`PlanillaHorarios`, `CeldaHorario`, `clasesCelda`), `ComprobanteReserva.tsx` (`ejemplo` para la portada, modo real con código de 40 px), `EtiquetaEstado`, `CabeceraBloque.tsx` (normal y `compacta`), `Boton.tsx` (`Boton`, `BotonEnlace`, `clasesBoton`; variantes primario, secundario, peligro, peligro-lleno (acciones destructivas del panel y el admin), acento e inverso; `sombra` solo en A y B) y `Campos.tsx` (`Campo`, `Selector`, `Chip`, `Segmentado`).
- Estilos en `cartel.css` (capa `components` de Tailwind, clases `ct-*`). Los colores son variables `--ct-*` con respaldo en los tokens del tema, así funcionan en claro y oscuro. La portada las fija a sus `--lp-*` sobre cada pieza en `portada.css`.
- La portada ya usa el kit. Comparación de capturas antes y después (página completa, movimiento reducido, 360/768/1440 en claro y oscuro): 5 de 6 idénticas byte a byte; en 360 claro difieren 50 píxeles del borde redondeado del selector de ciudad (diferencia máxima 12/255, antialias; el selector no es parte del kit). Dos capturas seguidas del mismo build salen idénticas.

### Panel del local (fase 5, nivel C)

- Campos y botones del kit vía las constantes de `components/panel/datos.ts`, sin sombra.
- Radios de 4 px y bordes de 2 px en métricas y casilleros. Transiciones de 150 ms como máximo.
- Escala del panel: 14/16/24 px. No hay 12 px: las etiquetas de la grilla y la barra inferior van a 14.
- El segmento elegido de `Controles` va relleno en marca. El aviso flotante se separa del fondo con un anillo, no con sombra.

### Administración (fase 6, nivel C)

- Mismas constantes que el panel. Las acciones secundarias van con el botón secundario del kit.
- Los filtros son `ct-chip` con tilde.
- Escala 14/16/24 px; la clave temporal va a 24 px en mono.

### Pasos y comprobante real (fase 1)

- `Progreso`: tres casilleros de 32 px (Horario, Datos, Confirmar).
  - Actual: en bloque con el número en amarillo; sobre la cabecera, se invierte a amarillo con el número en bloque.
  - Hechos: con tilde. Pendientes: borde de control.
  - Debajo de 400 px, el número va arriba del texto.
- `ComprobanteReserva` real:
  - borde de control de 2 px y sombra dura;
  - valores a 16 px que se cortan sin desbordar;
  - código a `clamp(24px, 10vw, 40px)`, leído letra por letra para lectores de pantalla.
- `CabeceraBloque ancho="lectura" | "escritorio"`: alinea el título con la columna del contenido.
- `ct-turno` (ficha del local), casillero de 80 px:
  - libre: borde marca y hora; al pasar se levanta 2 px con sombra dura;
  - ocupado: punteado sobre hundido, con ícono y texto.
- Chips del kit en los filtros: la tilde aparece al elegir, así el estado no depende solo del color.

### Estados, 404 y errores (fase 4)

- Ilustraciones de línea (`Ilustracion`):
  - vacío: pádel con la pelota en un rincón;
  - error: tenis con la pelota en la red;
  - 404: fútbol 5 con la pelota afuera.
  - Usan `currentColor` (marca, `texto-2` o `sobre-bloque`) y la pelota amarilla del kit, sin sombra.
- `PantallaEstado` para páginas enteras, en niveles A y B.
- `EstadoVacio`, `EstadoError` y los esqueletos sirven en los tres niveles: sin sombra dura y título a 16 px.

### Tokens nuevos de bloque
| Token | Claro | Oscuro |
|---|---|---|
| `bloque` | `#002D69` | `#16244A` |
| `sobreBloque` | `#FFFFFF` | `#F2EEE4` |
| `sobreBloque2` (texto secundario) | `#E8EEF8` | `#BAC1D0` |
| `bloqueAcento` (dígitos, detalles) | `#FFE374` | `#FFE374` |
| `sombraDura` | `#0B1424` | `#000000` |

Contraste medido (WCAG / APCA): sobreBloque sobre bloque 13.30 / 102.4 en claro y 13.08 / 93.7 en oscuro; sobreBloque2 11.41 / 90.9 y 8.39 / 65.8; bloqueAcento 10.44 / 84.9 y 11.90 / 87.2. Los tres pares quedaron en `contraste.test.ts`. El bloque oscuro contra el fondo oscuro es 1.22:1: es una banda de fondo, no un borde de control, y el título dentro del bloque tiene 13:1.
