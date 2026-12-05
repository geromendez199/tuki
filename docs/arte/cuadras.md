# Cuadras

*Filosofía algorítmica de las portadas de Tuki.*

Una ciudad de llanura se lee desde arriba como una partitura: manzanas iguales, calles que se repiten, y de vez en cuando un bulevar que respira más ancho. **Cuadras** parte de esa regularidad y deja que la vida aparezca en los desvíos. El algoritmo no dibuja un mapa; dibuja la sensación de barrio, ese orden doméstico en el que cada lote tiene un frente distinto aunque todos compartan la misma vereda. Es un sistema meticulosamente calibrado, ajustado parámetro por parámetro hasta que la repetición deja de sentirse mecánica y empieza a sentirse vivida.

La estructura nace de un damero con semilla. Cada cuántas calles aparece un bulevar, cuán grande es una manzana y cuánto se tuerce el plano son decisiones del azar determinista: la misma semilla vuelve siempre al mismo barrio, en un teléfono de gama baja, en un iPad o en el navegador. El giro es apenas perceptible, como el norte de un plano que nadie cuadró del todo. Los bulevares llevan su hilera de árboles; una sola manzana se vuelve plaza, con senderos en cruz y una fuente, porque toda trama de pueblo necesita un centro donde pararse.

Dentro de cada manzana, las parcelas se subdividen con un ruido de valor suave que cambia de a poco entre vecinas. Ese ruido es el carácter del barrio: donde sube, los lotes se fragmentan y los tonos se aclaran, como las cuadras comerciales; donde baja, quedan terrenos amplios y oscuros, como las calles residenciales a la hora de la cena. Los cortes nunca producen astillas: cada frente tiene una medida mínima, el producto de una implementación paciente que prefiere la proporción a la sorpresa gratuita.

La luz es escasa a propósito. Unas pocas vidrieras se encienden en el amarillo de la marca, más probables donde el barrio es denso. Y una parcela, cerca del tercio derecho, se enciende entera con un halo de calle iluminada: es el local. La composición deja aire a la izquierda, ocupado por la plaza, para que la mirada viaje del centro del barrio a ese único punto que importa. Es una jerarquía compuesta con el cuidado de alguien que pasó horas mirando cómo cae la luz de una persiana a las nueve de la noche.

Cuadras no decora: reemplaza la foto que todavía no existe con una imagen honesta que identifica a cada comercio sin fingir un producto. La paleta es la de Tuki (azul noche, azul marino y el amarillo del logo), el número de formas está acotado para que un teléfono económico lo dibuje sin esfuerzo, y cada semilla produce una variación reconocible. La belleza está en el proceso: un sistema chico, de reglas claras, refinado hasta que cada cuadra parezca puesta a mano.

## Implementación

- Algoritmo: `packages/core/src/arte/cuadras.ts` (puro, determinista, probado en `cuadras.test.ts`).
- En la app: pendiente (Fase 2). El componente de portada anterior (`PortadaLocal.tsx`, react-native-svg) se eliminó con la app de Expo. La semilla será el hash FNV-1a del id del local.
- Visor para explorar semillas y parámetros: `docs/arte/cuadras.html` (p5.js, mismo algoritmo empaquetado).
