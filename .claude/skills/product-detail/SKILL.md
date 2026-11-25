---
name: product-detail
description: "Detalle de producto y variantes para un marketplace web de pedidos, servicios y delivery. Usar cuando se solicite detalle de producto y variantes o cambios directamente relacionados."
---

# Detalle de producto y variantes

Especialidad: Cliente: descubrimiento y marketplace. Aplicar al código real del marketplace, no a una maqueta desconectada.

## Antes de modificar

- Leer CLAUDE.md y las convenciones aplicables, comprobar git status y localizar rutas, componentes, esquema, scripts y tests relevantes. Preservar cambios ajenos.
- Identificar el stack y versiones reales; no asumir Next.js, React, Tailwind ni librerías si no existen. Delimitar roles, datos, permisos y comportamiento actual. Si falta evidencia, registrar el supuesto y usar fixtures sintéticas.
- Elegir el cambio mínimo que resuelva el objetivo; reutilizar componentes y herramientas existentes. No exigir cuentas, APIs de pago ni SaaS adicionales. Dependencias libres solo si son necesarias, compatibles y justificadas.

## Procedimiento especializado

1. Mostrar atributos, alérgenos si informados, opciones, cantidad y subtotal.
2. Validar combinaciones permitidas.

## Criterios de aceptación

- Probar requeridos, extras, stock y cambios de precio sin confiar en cliente.
- Mantener contratos y permisos de los roles existentes. En cambios visuales revisar estados de carga, vacío, error, foco y móvil que correspondan; en cambios de datos comprobar aislamiento y concurrencia cuando aplique.
- Ejecutar las comprobaciones pertinentes que ya existan en el repositorio (lint, typecheck, tests y/o build). Si no es posible, detallar el motivo y la prueba pendiente; no afirmar éxito sin ejecutarla.

## Límites operativos

- Trabajar en rama/diff revisable, con datos sintéticos o entorno local/preview aislado. No tocar producción, aplicar migraciones remotas, desplegar, enviar mensajes reales, cobrar, publicar ni hacer push/merge sin autorización explícita.
- No exponer secretos, tokens, PII ni claves service-role; no desactivar RLS o validaciones para que una prueba pase. No simular éxito de una operación real.

## Entrega

Explicar hallazgos, archivos modificados, decisiones y riesgos; incluir comandos ejecutados con resultados, evidencia visual cuando corresponda, bloqueos y próximos pasos concretos. Si se pide solo auditoría, no modificar código.
