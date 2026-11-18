#!/bin/bash
# Paquetes NuGet con vulnerabilidades conocidas (directos y transitivos), sobre la copia que compila la API.
source "$(dirname "$(readlink -f "$0")")/comun.sh"
comprobar_requisitos
sincronizar
cd "$COPIA/backend" || falla "no se pudo preparar la copia"
dotnet restore TechAsset.sln -v q > /dev/null
dotnet list TechAsset.sln package --vulnerable --include-transitive 2>&1 | grep -vE '^\s*$'
