# Presupuesto de infraestructura · USD 0

Estado: **sin mediciones reales todavía.** Todo lo de abajo es referencia o estimación, salvo que se indique lo contrario.

## Cuotas de referencia (a verificar antes de fijar límites)

Valores tomados de la directiva del proyecto. Verificar en https://supabase.com/pricing y https://vercel.com/docs/plans/hobby antes de configurar límites definitivos.

| Recurso | Supabase Free (referencia) | Vercel Hobby | Estado |
|---|---|---|---|
| Base de datos | 500 MB | — | Sin medir |
| Storage | 1 GB | — | Sin medir |
| Egress | 5 GB | Transferencia (sin cifra cargada) | Sin medir |
| Realtime | 2 M mensajes/mes, 200 conexiones | — | No usado aún |
| Edge Functions | 500.000 invocaciones | Invocaciones de funciones | No desplegadas |
| Auth | 50.000 MAU | — | Sin medir |

**Restricción de uso:** Vercel Hobby es para uso personal no comercial. Antes de operaciones comerciales reales hay que elegir un hosting autorizado. Bloqueo registrado en `docs/ESTADO.md`.

## Consumo estimado (no medido)

- Por usuario: estimación pendiente hasta tener una cohorte de prueba.
- Por pedido: fila en `pedidos` + eventos + una lectura de catálogo. Tamaño de fila sin medir.
- Por entrega: GPS con frecuencia adaptativa (ver requisitos GPS). Sin GPS real todavía.
- Imágenes: objetivos de tamaño en `docs/DISENO.md`; no se midió el peso real subido a Storage.
- Realtime: no usado en producción; planificado solo para pedidos activos.
- Funciones: ninguna función serverless propia desplegada para la app vecino.

## Margen de seguridad

Objetivo: operar por debajo del 60% de cada cuota cuando la demanda lo permita. Umbrales del Tuki Economy Engine (`packages/core/src/config/economia.ts`): alerta 60%, ECO 75%, CONSERVATION 85%, CAPACITY_LIMIT 90%.

## Medidas de reducción ya aplicadas

- Consultas con columnas seleccionadas en `packages/core/src/backend/api.ts`.
- Catálogo cacheado por React Query; sin refetch al enfocar la ventana.
- Imágenes servidas con dimensiones y carga diferida en listas.
- Feature flags apagan funciones que dependen de proveedores pagos (`packages/core/src/config/flags.ts`).

## Dependencias que podrían generar costos

- Vercel: superar el plan gratuito o usar el sitio con fines comerciales.
- Supabase: superar Storage, egress o MAU; pausa por inactividad en el plan gratuito.
- Mercado Pago: comisiones por transacción (no es infraestructura, pero es costo real).
- Mapas: MapTiler tiene cuota gratuita; la clave ya está cargada en Vercel producción.

## Pendiente

- Medir cuotas consumidas desde el dashboard de Supabase y de Vercel, y cargarlas aquí como "medido".
- Definir el hosting comercial autorizado antes de cobrar.
