# Dirección de arte y design system

## Personalidad
Agenda de barrio: claro, preciso y sin ruido. Tuki muestra qué horario está libre, cuánto cuesta y qué falta para confirmar. Nada de estética de dashboard ni de landing.

## Marca
- Logo: `packages/core/assets/tuki-logo.svg` (y copia en `apps/vecino/assets`).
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
