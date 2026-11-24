# Dirección de arte y design system

## Personalidad
Almacén de barrio confiable: cálido, concreto, directo. Tuki ayuda a resolver la cena o un problema con un pedido; no vende, acompaña. Nada de estética de dashboard ni de landing.

## Color (60/30/10)
- **60 %, base:** papel cálido `#FBF8F1` (claro) / azul noche `#0B1424` (oscuro).
- **30 %, tinta:** `#101B30` y grises cálidos para jerarquía.
- **10 %, marca:** azul marino `#002D69` para acciones (en oscuro la acción pasa al amarillo) y amarillo `#FFE374` del logo como acento, uno por pantalla.
- Semánticos con fondo suave: verde (listo, entregado), ámbar (atención, prueba), rojo (error). Siempre con texto o ícono, nunca solo color.
- Tokens en `packages/core/src/ui/tokens.ts`; tema en `tema.tsx` (sigue al sistema).

## Rasgo propio: el marcador
Un trazo amarillo detrás de la cifra o el dato decisivo (el total del pedido, la hora estimada, la mejor propuesta), tomado del relleno del logo. Como máximo uno por pantalla.

## Tipografía
Figtree en 400, 600 y 800. Escala: display 30, título 22, cuerpo 16, etiqueta/nota 14, micro 12. Hasta 4 tamaños por pantalla. Números tabulares en importes y horas. Escalado de texto permitido hasta ×2 (títulos ×1,5).

## Forma y espacio
Grilla de 4 px. Radios 12 (controles) y 16 (contenedores); píldoras solo en chips. Bordes de 1 px cálidos, sin sombras decorativas. Las secciones se separan con espacio (32 px) y las listas con divisores, no con tarjetas anidadas. Columna de lectura de 640 px en tablets y escritorio. Objetivos táctiles de 48 px o más.

## Componentes (`packages/core/src/ui`)
`Texto`, `Boton` (primario, secundario, fantasma, peligro; carga, deshabilitado, foco), `BotonIcono`, `Chip` (opción o acción), `Segmentado`, `Contador` (ajustable con lector de pantalla), `Campo` (error y ayuda), `Pantalla` (márgenes del sistema, teclado, pie fijo), `BarraSuperior`, `Encabezado`, `Seccion`, `Grupo`/`Fila`, `Pie`, `Aviso`, `EstadoVacio`, `EstadoCarga`, `EstadoError`, `Insignia` (punto más texto), `Precio` (con marcador), `ProgresoPasos`, `LineaTiempo`, `PortadaLocal`, `ErrorFrontera`, `PuertaSesion`.

## Movimiento y respuesta háptica
Presionado discreto (opacidad y escala de 0,985, sin animaciones largas). Hápticos solo en nativo: selección al cambiar una opción, toque en acciones, éxito o error al confirmar. Se respeta "reducir movimiento".

## Íconos
Lucide con trazo de 1,85, centralizados en `Icon.tsx` con nombres semánticos. Sin emojis como íconos.

## Portadas "Cuadras"
Damero generativo con semilla en el id del local: bulevares, plaza, parcelas y unas pocas vidrieras encendidas; el local brilla. Filosofía en `docs/arte/cuadras.md`, visor para explorar semillas en `docs/arte/cuadras.html`.

## Qué evitar (directiva del proyecto)
Degradados violetas, glassmorphism, tarjetas dentro de tarjetas, radios exagerados, neón, badges en exceso, textos de relleno. Cuando una skill sugiera algo de esto, manda esta guía.
