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
- Modo oscuro: `bg-marca` se resuelve a amarillo en oscuro; los bloques de marca pasan a amarillo. Hay que definir un token de bloque de marca propio para oscuro.
- Botón "Ver N locales" en la hoja móvil de filtros.
- Estados de carga con esqueleto; estado "En proceso" (hold) y "Cancelado/bloqueado" en horarios: el dato no llega al cliente hoy.
- Tarifa pico desde las 18 h: no hay dato de tarifa por franja en la lectura pública.
- Pie de página y navegación inferior en móvil.
