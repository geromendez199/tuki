# Backoffice v2 · Fase 1 · Arquitectura de datos

Esquema completo: `supabase/proposals/admin_backoffice_schema.sql` (propuesta; **no aplicada** en producción).
Validación: ejecutado entero contra el proyecto Tuki en una transacción revertida → 46 tablas, 46 con RLS, 46 políticas, CUIT válido/ inválido verificado, sin persistir nada.

## Decisiones

| Tema | Decisión |
|---|---|
| Aislamiento | Todo en el esquema `ops`, fuera de la API REST. Lectura con RLS por permiso (`ops.has_permission`); escritura solo por RPC `security definer` (Fase 3). |
| Dinero | `NUMERIC(12,2)` en todo lo nuevo. `public.pedidos` sigue en centavos enteros; se convierte con `/100.0` exacto y se valida que el total cierre. |
| Libro mayor | Partida doble inmutable; cada asiento suma exactamente 0 (trigger diferido). A pagar = `-SUM(amount)` sin liquidar. Corrección = asiento nuevo. |
| Auditoría | `ops.audit_logs` con `old_values`/`new_values` JSONB y cadena de hashes SHA-256; sin UPDATE/DELETE/TRUNCATE. Disparador genérico en 28 tablas críticas. |
| Geografía | PostGIS: `ops.zones` (MultiPolygon), `zone_for_point`, posiciones vivas, ruta real vs. esperada. |
| Estados de pedido | `confirmado` = pendiente de aceptación; `preparacion`; `listo_reparto`/`listo_retiro`; `en_camino`; `entregado`/`retirado`. Bitácora en `ops.order_status_log` por trigger. |
| RBAC | `super_admin`, `ops_manager`, `support_agent`, `finance_analyst`, `merchant_onboarding`. CBU/alias en tabla aparte (`merchants.edit_bank`). Los operadores actuales pasan a `super_admin`. |
| Reembolsos | Regla de cuatro ojos: quien aprueba no puede ser quien solicita. |
| Efectivo | `cash_in_hand` vs `max_cash_limit`; el trigger bloquea pedidos en efectivo hasta registrar el depósito. |

## Bloqueos honestos (no se simulan)

- **Mapa en vivo**: Mapbox/Google Maps necesitan token y tienen costo. Alternativa sin costo: MapLibre + OpenStreetMap (a decidir).
- **Clima automático**: requiere proveedor de API y credenciales; la tabla y las reglas existen, quedan deshabilitadas.
- **Mercado Pago / Stripe / POS**: requieren credenciales; el monitor de webhooks registra eventos reales cuando existan.
- **Redis**: no hace falta; los flags viven en Supabase (`ops.feature_flags` + Realtime).
- **Stack**: lo pedido (Next.js/Tailwind/Shadcn) difiere de la app actual (Expo + React Native Web). Hay que decidir antes de la Fase 2.
- **Hosting**: Vercel Hobby no admite uso comercial.

## Diagrama ER

```mermaid
erDiagram
  STAFF ||--o{ AUDIT_LOGS : "user_id"
  STAFF }o--|| ROLE_PERMISSIONS : "role"
  ZONES ||--o{ NEIGHBORHOODS : contiene
  ZONES ||--o{ PEDIDOS : zone_id
  ZONES ||--o{ ZONE_SURGE_HISTORY : historial
  ZONES ||--o{ PRICING_DISTANCE_TIERS : tarifas
  ZONES ||--o{ WEATHER_SURGE_RULES : clima
  ZONES ||--o{ METRICS_15M : metricas
  LOCALES ||--o| MERCHANT_KYB : verifica
  LOCALES ||--o| MERCHANT_BANK_ACCOUNTS : cobra
  LOCALES ||--o| MERCHANT_OPS_STATE : opera
  LOCALES ||--o{ CATALOG_CHANGE_REQUESTS : cambios
  LOCALES ||--o{ PEDIDOS : recibe
  REPARTIDORES ||--o| RIDER_PROFILES : perfil
  RIDER_PROFILES ||--o{ RIDER_DOCUMENTS : documentos
  RIDER_PROFILES ||--o{ CASH_MOVEMENTS : efectivo
  RIDER_PROFILES ||--o| RIDER_POSITIONS : posicion
  RIDER_PROFILES ||--o{ DELIVERY_OFFERS : ofertas
  PEDIDOS ||--o{ ORDER_STATUS_LOG : estados
  PEDIDOS ||--o| ORDER_CANCELLATIONS : cancela
  PEDIDOS ||--o{ REFUNDS : reembolsos
  PEDIDOS ||--o| ORDER_RATINGS : calificacion
  PEDIDOS ||--o| EXPECTED_ROUTES : ruta_esperada
  PEDIDOS ||--o{ RIDER_ROUTE_POINTS : ruta_real
  PEDIDOS ||--o{ LEDGER_ENTRIES : asientos
  PEDIDOS ||--o{ CHARGEBACKS : contracargos
  PEDIDOS ||--o{ PROMOTION_REDEMPTIONS : cupones
  PEDIDOS ||--o{ SUPPORT_TICKETS : tickets
  PEDIDOS ||--o{ WEBHOOK_EVENTS : eventos
  SETTLEMENTS ||--o{ LEDGER_ENTRIES : liquida
  SETTLEMENTS ||--o{ SETTLEMENT_ADJUSTMENTS : ajustes
  PROMOTIONS ||--o{ PROMOTION_MERCHANTS : comercios
  PROMOTIONS ||--o{ PROMOTION_REDEMPTIONS : usos
  LOCALES ||--o{ AD_PLACEMENTS : publicidad
  SUPPORT_TICKETS ||--o{ TICKET_EVENTS : historial
  CASOS ||--o| SUPPORT_TICKETS : reclamo
  FRAUD_RULES ||--o{ FRAUD_FLAGS : alertas
  SUBSCRIPTION_PLANS ||--o{ SUBSCRIPTIONS : planes
  WEBHOOK_EVENTS ||--o{ WEBHOOK_RETRIES : reintentos
  FEATURE_FLAGS ||--o{ FEATURE_FLAG_OVERRIDES : excepciones
```

Sin relación directa: `dispatch_config` (versionada, una activa), `service_fee_rules`, `weather_observations`, `user_devices`.

## Vistas y funciones

`v_live_exceptions` (Fuegos: >5 min sin aceptar, >10 min sin repartidor, repartidor detenido >7 min), `v_rider_metrics`, `v_party_balance`, `v_multi_account_devices`, `v_not_delivered_rate`, `post_order_ledger`, `refresh_metrics_15m` (UTR, oferta/demanda, costo neto por pedido, preparación vs. entrega), `flag_enabled`, `rider_can_take_cash_orders`.

## Pendiente para aprobar

1. ¿Se aplica el esquema como migración? (cambia producción; agrega columnas a `pedidos`).
2. Stack de la Fase 2: seguir en Expo/RN Web (recomendado, cero costo y un solo código) o Next.js separado.
3. Mapa: MapLibre + OpenStreetMap (gratis) o Mapbox/Google.
