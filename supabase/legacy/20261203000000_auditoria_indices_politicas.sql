-- Auditoría de advisors de Supabase (28/11/2026).
-- 1) Índices para claves foráneas sin índice: acelera joins y evita bloqueos largos al borrar filas referenciadas.
create index if not exists ix_invitaciones_local_id on public.invitaciones (local_id);
create index if not exists ix_locales_rubro on public.locales (rubro);
create index if not exists ix_solicitudes_alta_rubro on public.solicitudes_alta (rubro);
create index if not exists ix_turnos_local_id on public.turnos (local_id);
create index if not exists ix_servicios_local_id on public.servicios (local_id);
create index if not exists ix_turnos_cliente_id on public.turnos (cliente_id);
create index if not exists ix_notificaciones_pedido_id on public.notificaciones (pedido_id);
create index if not exists ix_ops_traspasos_sesion_desde on ops.traspasos_sesion (desde);
create index if not exists ix_ops_refunds_approved_by on ops.refunds (approved_by);
create index if not exists ix_ops_refunds_requested_by on ops.refunds (requested_by);
create index if not exists ix_ops_merchant_ops_state_forced_by on ops.merchant_ops_state (forced_by);
create index if not exists ix_ops_catalog_change_requests_requested_by on ops.catalog_change_requests (requested_by);
create index if not exists ix_ops_catalog_change_requests_reviewed_by on ops.catalog_change_requests (reviewed_by);
create index if not exists ix_ops_staff_created_by on ops.staff (created_by);
create index if not exists ix_ops_zones_updated_by on ops.zones (updated_by);
create index if not exists ix_ops_zone_surge_history_set_by on ops.zone_surge_history (set_by);
create index if not exists ix_ops_order_cancellations_cancelled_by on ops.order_cancellations (cancelled_by);
create index if not exists ix_ops_merchant_kyb_reviewed_by on ops.merchant_kyb (reviewed_by);
create index if not exists ix_ops_merchant_bank_accounts_verified_by on ops.merchant_bank_accounts (verified_by);
create index if not exists ix_ops_rider_documents_reviewed_by on ops.rider_documents (reviewed_by);
create index if not exists ix_ops_cash_movements_recorded_by on ops.cash_movements (recorded_by);
create index if not exists ix_ops_rider_route_points_rider_id on ops.rider_route_points (rider_id);
create index if not exists ix_ops_settlements_created_by on ops.settlements (created_by);
create index if not exists ix_ops_ledger_entries_settlement_id on ops.ledger_entries (settlement_id);
create index if not exists ix_ops_ledger_entries_created_by on ops.ledger_entries (created_by);
create index if not exists ix_ops_settlement_adjustments_created_by on ops.settlement_adjustments (created_by);
create index if not exists ix_ops_settlement_adjustments_settlement_id on ops.settlement_adjustments (settlement_id);
create index if not exists ix_ops_chargebacks_order_id on ops.chargebacks (order_id);
create index if not exists ix_ops_promotions_created_by on ops.promotions (created_by);
create index if not exists ix_ops_promotions_assigned_user on ops.promotions (assigned_user);
create index if not exists ix_ops_promotion_merchants_local_id on ops.promotion_merchants (local_id);
create index if not exists ix_ops_ad_placements_local_id on ops.ad_placements (local_id);
create index if not exists ix_ops_ad_placements_zone_id on ops.ad_placements (zone_id);
create index if not exists ix_ops_ad_placements_created_by on ops.ad_placements (created_by);
create index if not exists ix_ops_support_tickets_caso_id on ops.support_tickets (caso_id);
create index if not exists ix_ops_support_tickets_assigned_to on ops.support_tickets (assigned_to);
create index if not exists ix_ops_fraud_flags_reviewed_by on ops.fraud_flags (reviewed_by);
create index if not exists ix_ops_dispatch_config_created_by on ops.dispatch_config (created_by);
create index if not exists ix_ops_pricing_distance_tiers_zone_id on ops.pricing_distance_tiers (zone_id);
create index if not exists ix_ops_service_fee_rules_zone_id on ops.service_fee_rules (zone_id);
create index if not exists ix_ops_weather_surge_rules_zone_id on ops.weather_surge_rules (zone_id);
create index if not exists ix_ops_subscriptions_plan_id on ops.subscriptions (plan_id);
create index if not exists ix_ops_webhook_events_order_id on ops.webhook_events (order_id);
create index if not exists ix_ops_webhook_retries_event_id on ops.webhook_retries (event_id);
create index if not exists ix_ops_webhook_retries_retried_by on ops.webhook_retries (retried_by);
create index if not exists ix_ops_feature_flags_updated_by on ops.feature_flags (updated_by);
create index if not exists ix_ops_merchant_documents_uploaded_by on ops.merchant_documents (uploaded_by);

-- 2) Una sola política SELECT por rol (Postgres evalúa todas las permisivas en cada fila). Mismo acceso que antes.
drop policy if exists servicios_lectura on public.servicios;
drop policy if exists servicios_operador_lee on public.servicios;
create policy servicios_lectura_publica on public.servicios for select to anon using (activo);
create policy servicios_lectura on public.servicios for select to authenticated
  using (activo or (select privado.es_operador()));

drop policy if exists turnos_del_cliente on public.turnos;
drop policy if exists turnos_del_personal on public.turnos;
create policy turnos_lectura on public.turnos for select to authenticated
  using (cliente_id = (select auth.uid()) or privado.es_staff(local_id));

-- 3) Clave primaria para las métricas por franja (una fila por zona y franja de 15 minutos).
alter table ops.metrics_15m add primary key (bucket, zone_id);
create index if not exists ix_ops_metrics_15m_zone_id on ops.metrics_15m (zone_id);

-- 4) search_path fijo en funciones de ops (solo usan funciones de pg_catalog).
alter function ops.valid_cuit(text) set search_path = '';
alter function ops.valid_cbu(text) set search_path = '';
alter function ops.tg_immutable() set search_path = '';
alter function ops.tg_ledger_guard() set search_path = '';
