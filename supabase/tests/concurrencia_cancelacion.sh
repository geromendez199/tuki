#!/bin/bash
# Concurrencia real al cancelar inscripciones de torneo (cancelar_inscripcion toma el mismo bloqueo del torneo
# que inscribir_equipo).
#  1. Dos cancelaciones simultáneas de la misma inscripción: una la cancela, la otra recibe inscripcion_no_cancelable.
#  2. Cancelación y nueva inscripción al último cupo (torneo lleno): la inscripción espera el bloqueo, ve el cupo libre y entra
#     (no recibe torneo_completo); al final hay exactamente 2 inscripciones vigentes (los cupos).
# Requiere: entorno_local.sql, todas las migraciones y fase_1_1.sql en la base indicada.
#
# uso: supabase/tests/concurrencia_cancelacion.sh <host> <puerto> <usuario> <base>
set -euo pipefail
HOST=${1:?host}; PORT=${2:?puerto}; USER_DB=${3:?usuario}; DB=${4:?base}
export PGHOST=$HOST PGPORT=$PORT PGUSER=$USER_DB PGDATABASE=$DB
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

psql -q -c "insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000d1', 'conc-cancel-a@prueba.invalid'),
  ('00000000-0000-4000-8000-0000000000d2', 'conc-cancel-b@prueba.invalid')
  on conflict (id) do nothing"

VENUE=$(psql -tAc "select id from public.venues order by creado_en limit 1")
CAT=$(psql -tAc "select id from public.categories where slug = 'futbol-5'")
[ -n "$VENUE" ] && [ -n "$CAT" ] || { echo "FALLO: falta local o categoría de prueba"; exit 1; }

nuevo_torneo() { # nombre cupos
  psql -tAc "with t as (insert into public.torneos (venue_id, category_id, nombre, nivel, inicio, fin, cierre_inscripcion, cupos, estado)
    values ('$VENUE', '$CAT', '$1', 'libre', now() + interval '30 days', now() + interval '31 days',
            now() + interval '20 days', $2, 'inscripciones_abiertas') returning id) select id from t"
}

sesion() { # archivo usuario sentencia [pausa]
  cat > "$1" <<SQL
begin;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"$2"}', true);
$3
select pg_sleep(${4:-0});
commit;
SQL
}

U1=00000000-0000-4000-8000-0000000000d1
U2=00000000-0000-4000-8000-0000000000d2

# --- 1. Doble cancelación de la misma inscripción
T1=$(nuevo_torneo 'Prueba Cancelación Doble' 2)
I1=$(psql -tAc "with i as (insert into public.torneo_inscripciones (torneo_id, usuario_id, equipo_nombre, contacto_whatsapp, estado)
                values ('$T1', '$U1', 'Prueba Cancel Uno', '+5493491000021', 'confirmada') returning id) select id from i")
sesion "$TMP/a1.sql" $U1 "select 'A' as sesion, estado from public.cancelar_inscripcion('$I1'::uuid);" 3
sesion "$TMP/b1.sql" $U1 "select 'B' as sesion, estado from public.cancelar_inscripcion('$I1'::uuid);"
psql -v ON_ERROR_STOP=1 -q -f "$TMP/a1.sql" > "$TMP/a1.out" 2>&1 &
PID=$!
sleep 1
set +e
psql -v ON_ERROR_STOP=1 -q -f "$TMP/b1.sql" > "$TMP/b1.out" 2>&1
RC_B=$?
wait $PID
RC_A=$?
set -e
echo "--- 1. sesión A:"; cat "$TMP/a1.out"; echo "--- 1. sesión B:"; cat "$TMP/b1.out"
[ "$RC_A" -eq 0 ] || { echo "FALLO: la sesión A debía cancelar (rc=$RC_A)"; exit 1; }
grep -q "inscripcion_no_cancelable" "$TMP/b1.out" || { echo "FALLO: la sesión B debía recibir inscripcion_no_cancelable"; exit 1; }
[ "$RC_B" -ne 0 ] || { echo "FALLO: la sesión B no debía terminar bien"; exit 1; }

# --- 2. Cancelar y anotarse al mismo cupo
T2=$(nuevo_torneo 'Prueba Cancelación Cupo' 2)
psql -q -c "insert into public.torneo_inscripciones (torneo_id, usuario_id, equipo_nombre, contacto_whatsapp, estado)
            values ('$T2', '$U1', 'Prueba Cancel Relleno', '+5493491000024', 'confirmada')"
I2=$(psql -tAc "with i as (insert into public.torneo_inscripciones (torneo_id, usuario_id, equipo_nombre, contacto_whatsapp, estado)
                values ('$T2', '$U1', 'Prueba Cancel Previo', '+5493491000022', 'pendiente') returning id) select id from i")
sesion "$TMP/a2.sql" $U1 "select 'A' as sesion, estado from public.cancelar_inscripcion('$I2'::uuid);" 3
sesion "$TMP/b2.sql" $U2 "select 'B' as sesion, estado from public.inscribir_equipo('$T2'::uuid, 'Prueba Cancel Nuevo', '+5493491000023');"
psql -v ON_ERROR_STOP=1 -q -f "$TMP/a2.sql" > "$TMP/a2.out" 2>&1 &
PID=$!
sleep 1
set +e
psql -v ON_ERROR_STOP=1 -q -f "$TMP/b2.sql" > "$TMP/b2.out" 2>&1
RC_B=$?
wait $PID
RC_A=$?
set -e
echo "--- 2. sesión A:"; cat "$TMP/a2.out"; echo "--- 2. sesión B:"; cat "$TMP/b2.out"
[ "$RC_A" -eq 0 ] || { echo "FALLO: la sesión A debía cancelar (rc=$RC_A)"; exit 1; }
[ "$RC_B" -eq 0 ] || { echo "FALLO: la sesión B debía anotarse en el cupo liberado (rc=$RC_B)"; exit 1; }
ACTIVAS=$(psql -tAc "select count(*) from public.torneo_inscripciones where torneo_id = '$T2'::uuid and estado in ('pendiente','confirmada')")
[ "$ACTIVAS" = "2" ] || { echo "FALLO: deben quedar exactamente 2 inscripciones vigentes (cupos 2), hay $ACTIVAS"; exit 1; }
echo "CONCURRENCIA: una sola cancelación gana; el cupo liberado lo toma la inscripción que esperaba, sin sobreventa"
