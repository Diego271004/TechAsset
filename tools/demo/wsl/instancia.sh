#!/bin/bash
# Deja en marcha UNA instancia de PostgreSQL 18 propia (sin sudo): la crea si no existe y la inicia si está detenida.
# Es la única base de la demostración: la usan la API, el frontend (a través de la API), las pruebas del backend y los e2e.
source "$(dirname "$(readlink -f "$0")")/comun.sh"
comprobar_requisitos
asegurar_secretos

if [ ! -d "$PGDATA_DIR/data" ]; then
  echo "Creando la instancia PostgreSQL en $PGDATA_DIR (primera vez)…"
  mkdir -p "$PGDATA_DIR/sock"
  "$PGBIN/initdb" -D "$PGDATA_DIR/data" -U postgres --pwfile="$SEC/pg_super.txt" --auth=scram-sha-256 -E UTF8 --locale=C.UTF-8 \
    > "$PGDATA_DIR/initdb.log" 2>&1 || falla "initdb falló (ver $PGDATA_DIR/initdb.log)"
fi
if ! "$PGBIN/pg_ctl" -D "$PGDATA_DIR/data" status > /dev/null 2>&1; then
  "$PGBIN/pg_ctl" -D "$PGDATA_DIR/data" -o "-p $PGPORT -c listen_addresses=localhost -c unix_socket_directories=$PGDATA_DIR/sock" \
    -l "$PGDATA_DIR/server.log" -w start > /dev/null || falla "PostgreSQL no arrancó (ver $PGDATA_DIR/server.log)"
fi
escribir_entorno
echo "PostgreSQL 18 en marcha: localhost:$PGPORT"
