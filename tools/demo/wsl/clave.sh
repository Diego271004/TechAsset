#!/bin/bash
# Imprime la clave de los usuarios de prueba (se genera al azar la primera vez; vive en ~/.techasset, fuera del repositorio).
source "$(dirname "$(readlink -f "$0")")/comun.sh"
cat "$SEC/clave_prueba.txt" 2>/dev/null || falla "todavía no hay clave: corre primero «node tools/demo/demo.mjs iniciar»"
