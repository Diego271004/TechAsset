#!/bin/bash
# Detiene SOLO lo que iniciaron estos scripts, por el PID guardado (nunca por nombre): la API y, con «todo», PostgreSQL.
source "$(dirname "$(readlink -f "$0")")/comun.sh"
PIDFILE="$SEC/api.pid"
PID=$(cat "$PIDFILE" 2>/dev/null)
if [ -n "$PID" ] && kill -0 "$PID" 2>/dev/null && grep -q TechAsset.API.dll "/proc/$PID/cmdline" 2>/dev/null; then
  kill "$PID"
  for _ in 1 2 3 4 5 6 7 8 9 10; do kill -0 "$PID" 2>/dev/null || break; sleep 1; done
  kill -0 "$PID" 2>/dev/null && echo "la API (PID $PID) sigue viva" || echo "API detenida (PID $PID)"
else
  echo "No hay una API iniciada por estos scripts."
fi
rm -f "$PIDFILE"
if [ "$1" = "todo" ] && "$PGBIN/pg_ctl" -D "$PGDATA_DIR/data" status > /dev/null 2>&1; then
  "$PGBIN/pg_ctl" -D "$PGDATA_DIR/data" -m fast stop > /dev/null && echo "PostgreSQL detenido."
fi
exit 0
