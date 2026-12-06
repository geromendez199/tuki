#!/bin/bash
# Concurrencia real en cupos de torneo: dos sesiones inscriben al último cupo a la vez.
# La primera mantiene su transacción abierta 3 s con el lock del torneo; la segunda debe esperar
# y fallar con torneo_completo. Al final no puede haber más inscripciones que cupos.
# Requiere: entorno_local.sql, las migraciones (hasta 20261206050000) y fase_1_1.sql en la base indicada.
#
# uso: supabase/tests/concurrencia_torneo.sh <host> <puerto> <usuario> <base>
set -euo pipefail
HOST=${1:?host}; PORT=${2:?puerto}; USER_DB=${3:?usuario}; DB=${4:?base}
export PGHOST=$HOST PGPORT=$PORT PGUSER=$USER_DB PGDATABASE=$DB
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

# Usuarios sintéticos propios de esta prueba (el trigger de auth crea sus perfiles).
psql -q -c "insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000c1', 'conc-torneo-a@prueba.invalid'),
  ('00000000-0000-4000-8000-0000000000c2', 'conc-torneo-b@prueba.invalid')
  on conflict (id) do nothing"

VENUE=$(psql -tAc "select id from public.venues order by creado_en limit 1")
CAT=$(psql -tAc "select id from public.categories where slug = 'futbol-5'")
[ -n "$VENUE" ] && [ -n "$CAT" ] || { echo "FALLO: falta local o categoría de prueba"; exit 1; }

TORNEO=$(psql -tAc "with t as (insert into public.torneos (venue_id, category_id, nombre, nivel, inicio, fin, cierre_inscripcion, cupos, estado)
  values ('$VENUE', '$CAT', 'Prueba Concurrencia Torneo', 'libre', now() + interval '30 days', now() + interval '31 days',
          now() + interval '20 days', 2, 'inscripciones_abiertas') returning id) select id from t")
psql -q -c "insert into public.torneo_inscripciones (torneo_id, equipo_nombre, contacto_whatsapp)
            values ('$TORNEO', 'Prueba Previo', '+5493491000099')"

cat > "$TMP/a.sql" <<SQL
begin;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000c1"}', true);
select 'A' as sesion, estado from public.inscribir_equipo('$TORNEO'::uuid, 'Prueba Equipo A', '+5493491000010');
select pg_sleep(3);
commit;
SQL

cat > "$TMP/b.sql" <<SQL
begin;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000c2"}', true);
select 'B' as sesion, estado from public.inscribir_equipo('$TORNEO'::uuid, 'Prueba Equipo B', '+5493491000011');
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

[ "$RC_A" -eq 0 ] || { echo "FALLO: la sesión A debía inscribirse (rc=$RC_A)"; exit 1; }
grep -q "torneo_completo" "$TMP/b.out" || { echo "FALLO: la sesión B debía recibir torneo_completo"; exit 1; }
[ "$RC_B" -ne 0 ] || { echo "FALLO: la sesión B no debía terminar bien"; exit 1; }

ACTIVAS=$(psql -tAc "select count(*) from public.torneo_inscripciones where torneo_id = '$TORNEO'::uuid and estado in ('pendiente','confirmada')")
[ "$ACTIVAS" = "2" ] || { echo "FALLO: deben quedar exactamente 2 inscripciones activas (cupos), hay $ACTIVAS"; exit 1; }
echo "CONCURRENCIA: cupos respetados; la segunda sesión recibió torneo_completo"
