#!/bin/bash
# La base TechAssetDB con los datos de prueba, desde los scripts versionados de database/ (00 a 05).
#   base.sh asegurar [verificar]   crea la base solo si falta (o si la clave de prueba es nueva)
#   base.sh recrear  [verificar]   la borra y la deja en su estado inicial
#   base.sh usuarios               lista los usuarios de prueba (sin claves)
# Con «verificar» corre también 06 (verificación) y 07 (pruebas de restricciones, que se deshacen).
source "$(dirname "$(readlink -f "$0")")/comun.sh"
comprobar_requisitos
asegurar_secretos
DB="$TECHASSET_REPO/database"
P=(psql_admin)

existe() { [ "$(psql_admin -d postgres -Atc "SELECT 1 FROM pg_database WHERE datname = 'TechAssetDB'")" = "1" ]; }

crear() {
  "${P[@]}" -d postgres -f "$DB/00_eliminar_bd.sql" 2>&1 | grep -v NOTICE || true
  "${P[@]}" -d postgres -f "$DB/01_crear_bd.sql"
  "${P[@]}" -d postgres -v app_password="$(cat "$SEC/app_password.txt")" -f "$DB/02_crear_rol.sql"
  "${P[@]}" -d TechAssetDB -f "$DB/03_crear_tablas.sql" 2>&1 | grep -v NOTICE || true
  "${P[@]}" -d TechAssetDB -f "$DB/04_permisos.sql"
  "${P[@]}" -d TechAssetDB -v password_prueba="$(cat "$SEC/clave_prueba.txt")" -f "$DB/05_datos_prueba.sql"
  rm -f "$SEC/clave_nueva"
  echo "Base TechAssetDB creada con los datos de prueba (scripts 00 a 05)."
}

case "$1" in
  asegurar)
    if existe && [ ! -f "$SEC/clave_nueva" ]; then echo "La base TechAssetDB ya existe."; else crear; fi ;;
  recrear) crear ;;
  usuarios)
    psql_admin -d TechAssetDB -At -F ' | ' -c "SELECT correo, rol, CASE WHEN estado THEN 'habilitado' ELSE 'deshabilitado' END FROM usuarios ORDER BY rol, correo"
    exit 0 ;;
  *) falla "uso: base.sh asegurar|recrear|usuarios [verificar]" ;;
esac
if [ "$2" = "verificar" ]; then
  "${P[@]}" -d TechAssetDB -f "$DB/06_verificacion.sql" 2>&1 | tail -1
  "${P[@]}" -d TechAssetDB -f "$DB/07_pruebas_restricciones.sql" 2>&1 | tail -1
fi
