#!/usr/bin/env bash
# Propósito: ejecutar TODAS las pruebas del backend (Domain, Application, Infrastructure y API) con la base de datos real.
# Falla (código distinto de cero) si faltan las variables de la base, si alguna prueba falla o si alguna prueba se omite:
# un «pasó» con pruebas omitidas no prueba nada, así que aquí no cuenta como éxito.
# Se ejecuta desde WSL (el .NET 8 del proyecto vive allí) y desde cualquier carpeta:
#   bash backend/probar-backend.sh
# Variables (nunca se guardan en archivos del repositorio):
#   TECHASSET_TEST_DB        cadena de conexión con el rol techasset_app
#   TECHASSET_TEST_DB_ADMIN  cadena con un rol que pueda borrar (solo limpia lo que crean las pruebas)
#   TECHASSET_TEST_PASSWORD  la clave de prueba de los usuarios sembrados por database/05_datos_prueba.sql
# Si no están definidas se leen de ~/.techasset/entorno.env (fuera del repositorio), si existe.
# Códigos de salida: 0 todo pasó · 1 pruebas fallidas u omitidas · 2 faltan variables · 3 no se pudo compilar o ejecutar.
set -u
AQUI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
export DOTNET_ROOT="${DOTNET_ROOT:-$HOME/.dotnet}" PATH="$HOME/.dotnet:$PATH" DOTNET_CLI_TELEMETRY_OPTOUT=1 DOTNET_NOLOGO=1

[ -f "${TECHASSET_SEC:-$HOME/.techasset}/entorno.env" ] && . "${TECHASSET_SEC:-$HOME/.techasset}/entorno.env"

faltan=()
for variable in TECHASSET_TEST_DB TECHASSET_TEST_DB_ADMIN TECHASSET_TEST_PASSWORD; do
  [ -n "${!variable:-}" ] || faltan+=("$variable")
done
if [ ${#faltan[@]} -gt 0 ]; then
  echo "FALLO: faltan las variables: ${faltan[*]}" >&2
  echo "Defínelas o crea ~/.techasset/entorno.env (ver README, sección Pruebas)." >&2
  exit 2
fi
export TECHASSET_TEST_DB TECHASSET_TEST_DB_ADMIN TECHASSET_TEST_PASSWORD

registro="$(mktemp)"
trap 'rm -f "$registro"' EXIT
# Si el repositorio está en el disco de Windows (/mnt/c), se prueba una copia en ~/techasset: compilar sobre OneDrive es lento
# y llena de bin/ y obj/ una carpeta sincronizada.
RAIZ="$(cd "$AQUI/.." && pwd)"
if [[ "$RAIZ" == /mnt/* ]]; then
  COPIA="${TECHASSET_COPIA:-$HOME/techasset}"
  mkdir -p "$COPIA"
  rsync -a --delete --exclude bin --exclude obj --exclude node_modules --exclude .git --exclude frontend "$RAIZ/" "$COPIA/" || exit 3
  cd "$COPIA/backend" || exit 3
else
  cd "$AQUI" || exit 3
fi
dotnet build TechAsset.sln --nologo -v q 2>&1 | grep -E "error|Build succeeded" | sort -u | head -20
if [ "${PIPESTATUS[0]}" -ne 0 ]; then echo "FALLO: no compila." >&2; exit 3; fi

dotnet test TechAsset.sln --no-build -m:1 2>&1 | tee "$registro"
[ -s "$registro" ] || { echo "FALLO: dotnet test no produjo resultados." >&2; exit 3; }

# Cada proyecto termina con «Passed!/Failed! - Failed: N, Passed: N, Skipped: N, Total: N».
resumenes=$(grep -E "^(Passed|Failed)!" "$registro" || true)
proyectos=$(printf '%s\n' "$resumenes" | grep -c . || true)
sumar() { printf '%s\n' "$resumenes" | sed -n "s/.*$1: *\([0-9][0-9]*\).*/\1/p" | awk '{ s += $1 } END { print s + 0 }'; }
fallidas=$(sumar Failed); omitidas=$(sumar Skipped); pasadas=$(sumar Passed)

echo
echo "== Resumen: $proyectos proyectos de prueba · pasaron $pasadas · fallaron $fallidas · omitidas $omitidas =="
if [ "$proyectos" -lt 4 ]; then echo "FALLO: se esperaban 4 proyectos de prueba y se ejecutaron $proyectos." >&2; exit 1; fi
if [ "$fallidas" -gt 0 ]; then echo "FALLO: hay pruebas fallidas." >&2; exit 1; fi
if [ "$omitidas" -gt 0 ]; then echo "FALLO: hay pruebas omitidas (¿faltó la base de datos?). Una omitida no cuenta como éxito." >&2; exit 1; fi
echo "OK: todas las pruebas del backend pasaron, sin omitidas."
