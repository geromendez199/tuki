---
name: core-web-vitals
description: "Core Web Vitals y rendimiento percibido para Tuki, SaaS de turnos y reservas en Rafaela. Usar cuando se solicite core Web Vitals y rendimiento percibido o cambios directamente relacionados."
---

# Core Web Vitals y rendimiento percibido

Especialidad: Performance, PWA y observabilidad. Aplicar al código real de Tuki, no a una maqueta desconectada.

## Antes de modificar

- Leer CLAUDE.md y las convenciones aplicables, comprobar git status y localizar rutas, componentes, esquema, scripts y tests relevantes. Preservar cambios ajenos.
- Identificar el stack y versiones reales; el stack real es Expo SDK 58 + Expo Router + React Native Web + Supabase; no asumir otro. Delimitar roles, datos, permisos y comportamiento actual. Si falta evidencia, registrar el supuesto y usar fixtures sintéticas.
- Elegir el cambio mínimo que resuelva el objetivo; reutilizar componentes y herramientas existentes. No exigir cuentas, APIs de pago ni SaaS adicionales. Dependencias libres solo si son necesarias, compatibles y justificadas.

## Procedimiento especializado

1. Medir LCP, INP y CLS con herramientas disponibles.
2. Identificar ruta crítica y optimizar con evidencia.

## Criterios de aceptación

- Comparar condiciones equivalentes; objetivos p75 LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 sin fingir datos de campo.
- Mantener contratos y permisos de los roles existentes. En cambios visuales revisar estados de carga, vacío, error, foco y móvil que correspondan; en cambios de datos comprobar aislamiento y concurrencia cuando aplique.
- Ejecutar las comprobaciones pertinentes que ya existan en el repositorio (lint, typecheck, tests y/o build). Si no es posible, detallar el motivo y la prueba pendiente; no afirmar éxito sin ejecutarla.

## Límites operativos

- Trabajar en rama/diff revisable, con datos sintéticos o entorno local/preview aislado. No tocar producción, aplicar migraciones remotas, desplegar, enviar mensajes reales, cobrar, publicar ni hacer push/merge sin autorización explícita.
- No exponer secretos, tokens, PII ni claves service-role; no desactivar RLS o validaciones para que una prueba pase. No simular éxito de una operación real.

## Entrega

Explicar hallazgos, archivos modificados, decisiones y riesgos; incluir comandos ejecutados con resultados, evidencia visual cuando corresponda, bloqueos y próximos pasos concretos. Si se pide solo auditoría, no modificar código.
