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


## Inicio de compra web

Portada en azul Tuki con una foto WebP de productos de varios rubros en pantallas amplias. La grilla inicial ofrece accesos a comidas, mascotas, farmacias, joyerías, deportes y almacén. El resto de la taxonomía se puede desplegar desde el mismo lugar. El encabezado muestra la dirección predeterminada y el carrito. La grilla muestra el estado por escrito, el rubro, el barrio, la demora estimada y el costo de envío del catálogo. En pantallas angostas se usa una columna.

## Pulido web del recorrido de compra

Inicio mantiene dirección y acciones en una sola fila en móvil. Las fichas dejan las acciones visibles, agrupan productos con precios alineados y muestran la dirección si el mapa falla. En escritorio, el carrito ubica el resumen y el botón principal en una columna lateral. En móvil, la confirmación sigue accesible desde el pie. Los controles web muestran foco por teclado y respetan la preferencia de movimiento reducido.

## Ficha de local (estilo catálogo)

El mapa aparece arriba cuando el comercio tiene coordenadas. El pin y «Cómo llegar» usan el mismo punto del catálogo. La dirección queda junto al nombre.

- Barra superior: nombre del local, favorito y compartir como íconos.
- Encabezado compacto: franja de estado ("Abierto · …" / "Cerrado · abre …"), mapa con el punto del comercio, logo junto al nombre y una línea de datos (rubro · envío · demora).
- Acciones rápidas que pasan a otra línea cuando hace falta (pastillas de 48 px): Pedir turno (principal), WhatsApp, Llamar, Cómo llegar, Horario e info (despliega horario, envío y contacto).
- Buscador dentro del local (más de 8 productos) y filtros en una fila deslizable (categorías y "Solo vegetariano").
- Productos en grilla de 2 columnas con foto cuadrada (3 desde 700 px, 4 desde 1280 px), de a 24 con "Ver más". Fotos de paquetes completas (`contain`); fotos de comida recortadas (`cover`). Sin fotos suficientes, lista.
- Referencia de estructura: apps de pedidos tipo PedidosYa, adaptada a la marca de Tuki (sin violeta, sin degradados ni vidrio).
