-- Tipo de asiento para depósitos de efectivo. Va en su propia migración: un valor nuevo de enum no se puede usar en la transacción que lo crea.
alter type ops.ledger_entry_type add value if not exists 'cash_deposit';
