# Dirección de arte y design system

## Personalidad
Agenda de barrio: claro, preciso y sin ruido. Tuki muestra qué horario está libre, cuánto cuesta y qué falta para confirmar. Nada de estética de dashboard ni de landing.

## Marca
- Logo: `apps/web/public/tuki-logo.svg`.
- Azul marino `#002D69` y amarillo `#FFE374`, tokens en `packages/core/src/ui/tokens.ts`.
- Tipografía: Figtree.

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
