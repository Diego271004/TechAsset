#!/bin/bash
# Compila y arranca la API (puerto 5263) contra la instancia de PostgreSQL de WSL. Corre sobre una copia en ext4
# (~/techasset) porque compilar en el disco de Windows es lento y Smart App Control bloquea los binarios de Windows.
# Los secretos (cadena de conexión y clave JWT) van en user-secrets de la copia, nunca en archivos del repositorio.
source "$(dirname "$(readlink -f "$0")")/comun.sh"
comprobar_requisitos
asegurar_secretos
PIDFILE="$SEC/api.pid"

if [ -f "$PIDFILE" ] && kill -0 "$(cat "$PIDFILE")" 2>/dev/null && api_responde; then
  echo "La API ya está en marcha (PID $(cat "$PIDFILE"))."
  exit 0
fi
api_responde && falla "el puerto $API_PUERTO ya responde y no es una API iniciada por estos scripts: libéralo primero"

mkdir -p "$COPIA"
rsync -a --delete --exclude frontend --exclude bin --exclude obj --exclude node_modules --exclude .git "$TECHASSET_REPO/" "$COPIA/"
cd "$COPIA/backend/TechAsset.API" || falla "no se encontró la copia del backend"
echo "Compilando la API…"
dotnet build -c Debug -v q --nologo 2>&1 | grep -E "error|Build succeeded" | sort -u | head -5
[ -f bin/Debug/net8.0/TechAsset.API.dll ] || falla "la compilación no produjo TechAsset.API.dll"

dotnet user-secrets set "ConnectionStrings:TechAssetDB" \
  "Host=localhost;Port=$PGPORT;Database=TechAssetDB;Username=techasset_app;Password=$(cat "$SEC/app_password.txt")" > /dev/null
dotnet user-secrets set "Jwt:Key" "$(cat "$SEC/jwt.txt")" > /dev/null

ASPNETCORE_ENVIRONMENT=Development ASPNETCORE_URLS="http://localhost:$API_PUERTO" \
  nohup setsid dotnet bin/Debug/net8.0/TechAsset.API.dll > "$SEC/api.log" 2>&1 &
echo $! > "$PIDFILE"
for _ in $(seq 1 60); do
  api_responde && { echo "API en marcha: http://localhost:$API_PUERTO (PID $(cat "$PIDFILE"))"; exit 0; }
  kill -0 "$(cat "$PIDFILE")" 2>/dev/null || falla "la API terminó al arrancar (ver $SEC/api.log)"
  sleep 1
done
falla "la API no respondió en 60 s (ver $SEC/api.log)"
