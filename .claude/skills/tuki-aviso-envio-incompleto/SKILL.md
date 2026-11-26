---
name: tuki-aviso-envio-incompleto
description: Usar al tocar el carrito con entrega a domicilio cuando falta barrio o calle. Muestra qué falta antes de que el usuario toque confirmar.
---
# Aviso de envío incompleto (local)

**Origen:** local. **Aplica a:** `apps/vecino/src/app/carrito.tsx` (variables `sinBarrio`, `sinDireccion`, texto `testID="falta-envio"`).

## Procedimiento
1. El texto de ayuda aparece solo si `carrito.entrega === 'envio'`, falta barrio o calle, no se intentó confirmar y no se está enviando.
2. Mensaje según lo que falta: "Falta elegir el barrio de entrega." o "Falta escribir la calle y la altura."
3. Al completar el dato, el aviso desaparece (sin esperar a tocar confirmar).
4. Verificar con `npm run e2e:compra`: "envío: aviso de barrio antes de elegirlo" y "… desaparece al elegirlo".

## Criterio de aceptación
- El aviso existe antes de elegir barrio y no existe después.
- Con la versión anterior, el aviso no existía (falla verificada).
