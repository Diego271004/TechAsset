#!/bin/bash
# Variables y utilidades que comparten los scripts de WSL (se cargan con «source»). Nada secreto vive en el repositorio:
# las claves se generan al azar la primera vez y se guardan en $SEC (fuera del repositorio, modo 600).
#
# Todo se puede mover con variables de entorno (la prueba «desde cero» usa otras rutas y otro puerto):
#   TECHASSET_SEC     carpeta de secretos            (por defecto ~/.techasset)
#   TECHASSET_PGDATA  datos de la instancia PostgreSQL (por defecto ~/techasset-pg)
#   TECHASSET_PGPORT  puerto de PostgreSQL           (por defecto 55432)
#   TECHASSET_COPIA   copia del código para compilar (por defecto ~/techasset)
#   TECHASSET_API_PUERTO  puerto de la API            (por defecto 5263)
#   TECHASSET_REPO    carpeta del repositorio vista desde WSL (la fija demo.mjs)
SEC="${TECHASSET_SEC:-$HOME/.techasset}"
PGDATA_DIR="${TECHASSET_PGDATA:-$HOME/techasset-pg}"
PGPORT="${TECHASSET_PGPORT:-55432}"
COPIA="${TECHASSET_COPIA:-$HOME/techasset}"
PGBIN=/usr/lib/postgresql/18/bin
API_PUERTO="${TECHASSET_API_PUERTO:-5263}"
export DOTNET_ROOT="$HOME/.dotnet" PATH="$HOME/.dotnet:$PATH" DOTNET_CLI_TELEMETRY_OPTOUT=1 DOTNET_NOLOGO=1

falla() { echo "ERROR: $*" >&2; exit 1; }

comprobar_requisitos() {
  [ -x "$PGBIN/initdb" ] || falla "falta PostgreSQL 18 en $PGBIN (sudo apt install postgresql-18 en WSL)"
  [ -x "$HOME/.dotnet/dotnet" ] || falla "falta el SDK de .NET 8 en ~/.dotnet (ver README: «Requisitos»)"
  [ -n "$TECHASSET_REPO" ] && [ -d "$TECHASSET_REPO/database" ] || falla "TECHASSET_REPO no apunta al repositorio"
  command -v rsync > /dev/null || falla "falta rsync en WSL (sudo apt install rsync)"
}

aleatoria() { head -c 40 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c "$1"; }

# Crea las claves que falten. Si la clave de los usuarios de prueba es nueva, la base existente ya no la conoce:
# se marca para recrear la base con la clave nueva.
asegurar_secretos() {
  mkdir -p "$SEC" && chmod 700 "$SEC"
  [ -s "$SEC/pg_super.txt" ] || { aleatoria 24 > "$SEC/pg_super.txt"; }
  [ -s "$SEC/app_password.txt" ] || { aleatoria 24 > "$SEC/app_password.txt"; }
  [ -s "$SEC/jwt.txt" ] || { head -c 48 /dev/urandom | base64 -w0 > "$SEC/jwt.txt"; }
  if [ ! -s "$SEC/clave_prueba.txt" ]; then
    printf 'Td%s9a' "$(aleatoria 12)" > "$SEC/clave_prueba.txt" # letras y números, como pide la regla de contraseñas
    touch "$SEC/clave_nueva"
  fi
  chmod 600 "$SEC"/*.txt
}

# El archivo que leen las pruebas del backend (probar-backend.sh): misma instancia, mismas claves.
escribir_entorno() {
  cat > "$SEC/entorno.env" <<EOF
export TECHASSET_TEST_DB="Host=localhost;Port=$PGPORT;Database=TechAssetDB;Username=techasset_app;Password=$(cat "$SEC/app_password.txt")"
export TECHASSET_TEST_DB_ADMIN="Host=localhost;Port=$PGPORT;Database=TechAssetDB;Username=postgres;Password=$(cat "$SEC/pg_super.txt")"
export TECHASSET_TEST_PASSWORD="$(cat "$SEC/clave_prueba.txt")"
EOF
  chmod 600 "$SEC/entorno.env"
}

psql_admin() { PGPASSWORD="$(cat "$SEC/pg_super.txt")" "$PGBIN/psql" -h localhost -p "$PGPORT" -U postgres -v ON_ERROR_STOP=1 -X -q "$@"; }

api_responde() { curl -sf -m 3 "http://localhost:$API_PUERTO/api/salud" > /dev/null 2>&1; }

# Copia el código a ext4 (sin frontend ni binarios) para compilar y probar allí.
sincronizar() {
  mkdir -p "$COPIA"
  rsync -a --delete --exclude frontend --exclude bin --exclude obj --exclude node_modules --exclude .git "$TECHASSET_REPO/" "$COPIA/"
}
