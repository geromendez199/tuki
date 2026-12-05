#!/bin/bash
# Concurrencia real: dos sesiones intentan el mismo turno a la vez.
# La primera mantiene su transacción abierta 3 s; la segunda debe esperar y fallar con turno_ocupado.
# Requiere: entorno_local.sql, las migraciones y fase_1_1.sql aplicados en la base indicada.
#
# uso: supabase/tests/concurrencia_hold.sh <host> <puerto> <usuario> <base>
set -euo pipefail
HOST=${1:?host}; PORT=${2:?puerto}; USER_DB=${3:?usuario}; DB=${4:?base}
export PGHOST=$HOST PGPORT=$PORT PGUSER=$USER_DB PGDATABASE=$DB
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

RECURSO=$(psql -tAc "select id from public.resources where nombre = 'Cancha N1' limit 1")
[ -n "$RECURSO" ] || { echo "FALLO: no existe la cancha de prueba"; exit 1; }
INSTANTE="2028-01-10 20:00:00-03"

cat > "$TMP/a.sql" <<SQL
begin;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e2"}', true);
select 'A' as sesion, estado from public.crear_hold('$RECURSO'::uuid, '$INSTANTE'::timestamptz, 'Sesion A', '+5493491000010');
select pg_sleep(3);
commit;
SQL

cat > "$TMP/b.sql" <<SQL
begin;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e3"}', true);
select 'B' as sesion, estado from public.crear_hold('$RECURSO'::uuid, '$INSTANTE'::timestamptz, 'Sesion B', '+5493491000011');
commit;
SQL

psql -v ON_ERROR_STOP=1 -q -f "$TMP/a.sql" > "$TMP/a.out" 2>&1 &
PID_A=$!
sleep 1
set +e
psql -v ON_ERROR_STOP=1 -q -f "$TMP/b.sql" > "$TMP/b.out" 2>&1
RC_B=$?
wait $PID_A
RC_A=$?
set -e

echo "--- sesión A (primera en llegar):"; cat "$TMP/a.out"
echo "--- sesión B (concurrente):"; cat "$TMP/b.out"

[ "$RC_A" -eq 0 ] || { echo "FALLO: la sesión A debía crear el hold (rc=$RC_A)"; exit 1; }
grep -q "turno_ocupado" "$TMP/b.out" || { echo "FALLO: la sesión B debía recibir turno_ocupado"; exit 1; }
[ "$RC_B" -ne 0 ] || { echo "FALLO: la sesión B no debía terminar bien"; exit 1; }

HOLDS=$(psql -tAc "select count(*) from public.bookings where resource_id = '$RECURSO'::uuid and inicia_en = '$INSTANTE'::timestamptz and estado = 'hold'")
[ "$HOLDS" = "1" ] || { echo "FALLO: debe quedar exactamente 1 hold para el turno, hay $HOLDS"; exit 1; }
echo "CONCURRENCIA: un solo hold para el turno; la segunda sesión recibió turno_ocupado"
