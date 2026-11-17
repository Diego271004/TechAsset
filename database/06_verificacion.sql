-- Propósito: comprobar que el esquema, las restricciones, los permisos y los datos de prueba están completos.
-- No muestra hashes de contraseña. Se ejecuta desde la base: TechAssetDB (usuario postgres).
-- Comando:
--   psql -h localhost -p 5432 -U postgres -d TechAssetDB -v ON_ERROR_STOP=1 -f database/06_verificacion.sql

-- Los scripts están en UTF-8: se fija la codificación del cliente para que psql no use la de la consola (en Windows,
-- sin esto, "á" se guardaba como "Ã¡").
\encoding UTF8

\echo '== Tablas =='
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;

\echo '== Restricciones de usuarios (RN-08) =='
SELECT conname, contype FROM pg_constraint
WHERE conrelid = 'usuarios'::regclass AND contype IN ('c', 'u') ORDER BY conname;

\echo '== Cantidades =='
SELECT 'usuarios' AS tabla, count(*) AS filas FROM usuarios;

\echo '== Codificación de los textos (no debe haber "Ã¡" ni caracteres parecidos) =='
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM usuarios WHERE nombre_completo ~ 'Ã' OR correo ~ 'Ã') THEN
        RAISE EXCEPTION 'Hay textos con doble codificación: ejecute los scripts con la codificación UTF8 del cliente.';
    END IF;
    RAISE NOTICE 'OK  los textos están en UTF-8 correcto';
END $$;

\echo '== Usuarios (sin hash) =='
SELECT nombre_completo, correo, rol, activo, (contrasena_hash LIKE '$2%') AS hash_bcrypt FROM usuarios ORDER BY id;

\echo '== Permisos del rol techasset_app =='
SELECT t.table_name,
       has_table_privilege('techasset_app', t.table_name, 'SELECT') AS select_,
       has_table_privilege('techasset_app', t.table_name, 'INSERT') AS insert_,
       has_table_privilege('techasset_app', t.table_name, 'UPDATE') AS update_,
       has_table_privilege('techasset_app', t.table_name, 'DELETE') AS delete_
FROM information_schema.tables t WHERE t.table_schema = 'public' ORDER BY t.table_name;
