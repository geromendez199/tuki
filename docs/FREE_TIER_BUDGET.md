# Presupuesto de infraestructura · USD 0 mientras sea prueba

Estado: **sin mediciones reales todavía.** Todo lo de abajo es referencia o estimación, salvo que se indique "medido".

## Cuotas de referencia (verificar antes de fijar límites)

Verificar en https://supabase.com/pricing y https://vercel.com/docs/plans/hobby antes de configurar límites definitivos.

| Recurso | Supabase Free (referencia) | Vercel Hobby | Estado |
|---|---|---|---|
| Base de datos | 500 MB | — | Sin medir |
| Storage | 1 GB | — | Sin medir. Buckets: `avatares` (público, 1 MB por archivo), `kyb-docs` (privado, 10 MB). Ambos vacíos al 05/12/2026 |
| Egress | 5 GB | Transferencia | Sin medir |
| Auth | 50.000 MAU | — | Sin medir |
| Edge Functions | 500.000 invocaciones | — | Sin desplegar (webhook de Mercado Pago pendiente) |
| pg_cron | Incluido | — | Activo: `tuki-expirar-reservas` (cada minuto) y `tuki-outbox-colgadas` (cada 5 min) |

**Restricción de uso:** Vercel Hobby es para uso personal no comercial. Antes de operaciones comerciales reales hay que elegir un hosting autorizado. Bloqueo registrado en `docs/ESTADO.md`.

## Consumo estimado (no medido)

- **Reservas:** una fila en `bookings` por turno, más filas en `notification_outbox` (hasta tres por reserva) y `audit_log` (una por cambio de estado).
- **Expiración:** el job de cada minuto recorre solo filas con `expires_at` vencido, con índice parcial.
- **Disponibilidad:** una consulta por recurso y día. Sin caché de servidor todavía.
- **Imágenes:** fotos de locales en Storage, sin límite por ahora más allá del tamaño del bucket. Sin medir.
- **Realtime:** no usado.

## Margen de seguridad

Objetivo: operar por debajo del 60% de cada cuota cuando la demanda lo permita. Medir antes de fijar umbrales.

## Dependencias que podrían generar costos

- Vercel: superar el plan gratuito o usar el sitio con fines comerciales.
- Supabase: superar Storage, egress o MAU; pausa por inactividad en el plan gratuito.
- Mercado Pago: comisiones por transacción. No es infraestructura, pero es costo real por cada seña cobrada.
- Proveedor de email o WhatsApp para los avisos: sin contratar todavía.

## Pendiente

- Medir cuotas consumidas desde los dashboards de Supabase y de Vercel y cargarlas aquí como "medido".
- Definir el hosting comercial autorizado antes de cobrar.
