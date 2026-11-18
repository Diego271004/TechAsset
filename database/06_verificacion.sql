-- Propósito: comprobar que el esquema, las restricciones, el trigger, los permisos y los datos de prueba están completos
-- y son coherentes. Falla (RAISE EXCEPTION) si algo no cumple. No muestra hashes de contraseña.
-- Se ejecuta desde la base: TechAssetDB (usuario postgres).
-- Comando:
--   psql -h localhost -p 5432 -U postgres -d TechAssetDB -v ON_ERROR_STOP=1 -f database/06_verificacion.sql

-- Los scripts están en UTF-8: se fija la codificación del cliente para que psql no use la de la consola (en Windows,
-- sin esto, "á" se guardaba como "Ã¡").
\encoding UTF8

\echo '== Tablas =='
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;

\echo '== Restricciones por tabla (p = clave primaria, f = clave foránea, u = única, c = CHECK) =='
SELECT conrelid::regclass AS tabla, conname, contype
FROM pg_constraint
WHERE connamespace = 'public'::regnamespace AND contype IN ('p', 'f', 'u', 'c')
ORDER BY conrelid::regclass::text, contype, conname;

\echo '== Índice único parcial (RN-01) y trigger (RN-02 y RN-03) =='
SELECT indexname, indexdef FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'ux_prestamos_equipo_activo';
SELECT tgname, tgrelid::regclass AS tabla, tgenabled FROM pg_trigger WHERE NOT tgisinternal;

\echo '== Claves foráneas con ON DELETE RESTRICT (RN-06) =='
SELECT conrelid::regclass AS tabla, conname, confdeltype AS al_borrar FROM pg_constraint
WHERE contype = 'f' AND connamespace = 'public'::regnamespace ORDER BY conname;

\echo '== Cantidades =='
SELECT 'usuarios' AS tabla, count(*) AS filas FROM usuarios
UNION ALL SELECT 'equipos', count(*) FROM equipos
UNION ALL SELECT 'prestamos', count(*) FROM prestamos
UNION ALL SELECT 'movimientos', count(*) FROM movimientos;

\echo '== Usuarios por rol (sin hash) =='
SELECT rol, count(*) AS total, count(*) FILTER (WHERE estado) AS habilitados,
       bool_and(contrasena_hash LIKE '$2a$%') AS hash_bcrypt_2a
FROM usuarios GROUP BY rol ORDER BY rol;

\echo '== Equipos por categoría y estado =='
SELECT categoria, count(*) AS total,
       count(*) FILTER (WHERE estado = 'Disponible')    AS disponible,
       count(*) FILTER (WHERE estado = 'Prestado')      AS prestado,
       count(*) FILTER (WHERE estado = 'Mantenimiento') AS mantenimiento,
       count(*) FILTER (WHERE estado = 'Baja')          AS baja
FROM equipos GROUP BY categoria ORDER BY categoria;

\echo '== Préstamos por estado =='
SELECT estado, count(*) AS total, count(*) FILTER (WHERE estado = 'Activo' AND fecha_devolucion < current_date) AS vencidos
FROM prestamos GROUP BY estado ORDER BY estado;

\echo '== Permisos del rol techasset_app =='
SELECT t.table_name,
       has_table_privilege('techasset_app', t.table_name, 'SELECT')   AS select_,
       has_table_privilege('techasset_app', t.table_name, 'INSERT')   AS insert_,
       has_table_privilege('techasset_app', t.table_name, 'UPDATE')   AS update_,
       has_table_privilege('techasset_app', t.table_name, 'DELETE')   AS delete_,
       has_table_privilege('techasset_app', t.table_name, 'TRUNCATE') AS truncate_
FROM information_schema.tables t WHERE t.table_schema = 'public' ORDER BY t.table_name;

\echo '== Comprobaciones (cada una falla si no se cumple) =='
DO $$
DECLARE
    v_n integer;
BEGIN
    -- Esquema
    SELECT count(*) INTO v_n FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'ux_prestamos_equipo_activo'
        AND indexdef LIKE '%UNIQUE%' AND indexdef LIKE '%Activo%';
    IF v_n <> 1 THEN RAISE EXCEPTION 'Falta el índice único parcial ux_prestamos_equipo_activo (RN-01)'; END IF;

    SELECT count(*) INTO v_n FROM pg_trigger WHERE tgname = 'trg_prestamo_activo_exige_equipo_prestable' AND NOT tgisinternal;
    IF v_n <> 1 THEN RAISE EXCEPTION 'Falta el trigger de RN-02 y RN-03'; END IF;

    SELECT count(*) INTO v_n FROM pg_trigger WHERE tgname = 'trg_equipo_con_prestamo_activo_no_sale_de_servicio' AND NOT tgisinternal;
    IF v_n <> 1 THEN RAISE EXCEPTION 'Falta el trigger de equipo con préstamo activo'; END IF;

    SELECT count(*) INTO v_n FROM pg_constraint WHERE contype = 'f' AND connamespace = 'public'::regnamespace
        AND confdeltype <> 'r';
    IF v_n <> 0 THEN RAISE EXCEPTION 'Hay claves foráneas que no son ON DELETE RESTRICT (RN-06)'; END IF;

    -- Permisos: la aplicación no borra, no trunca y el historial es de solo inserción
    SELECT count(*) INTO v_n FROM pg_class c WHERE c.relnamespace = 'public'::regnamespace AND c.relkind = 'r'
        AND (has_table_privilege('techasset_app', c.oid, 'DELETE')
          OR has_table_privilege('techasset_app', c.oid, 'TRUNCATE'));
    IF v_n <> 0 THEN RAISE EXCEPTION 'techasset_app tiene DELETE o TRUNCATE'; END IF;
    IF has_table_privilege('techasset_app', 'movimientos', 'UPDATE') THEN
        RAISE EXCEPTION 'techasset_app puede modificar movimientos'; END IF;
    IF has_schema_privilege('techasset_app', 'public', 'CREATE') THEN
        RAISE EXCEPTION 'techasset_app puede crear objetos (DDL)'; END IF;

    -- Datos de prueba
    SELECT count(*) INTO v_n FROM usuarios WHERE rol = 'Administrador' AND estado;
    IF v_n < 3 THEN RAISE EXCEPTION 'Faltan Administradores habilitados (%)', v_n; END IF;
    SELECT count(*) INTO v_n FROM usuarios WHERE rol = 'ResponsableTecnologia' AND estado;
    IF v_n < 3 THEN RAISE EXCEPTION 'Faltan Responsables habilitados (%)', v_n; END IF;
    SELECT count(*) INTO v_n FROM usuarios WHERE rol = 'Colaborador' AND estado;
    IF v_n < 3 THEN RAISE EXCEPTION 'Faltan Colaboradores habilitados (%)', v_n; END IF;
    SELECT count(*) INTO v_n FROM usuarios WHERE NOT estado;
    IF v_n < 1 THEN RAISE EXCEPTION 'Falta un usuario deshabilitado'; END IF;
    SELECT count(DISTINCT categoria) INTO v_n FROM equipos;
    IF v_n <> 7 THEN RAISE EXCEPTION 'Se esperaban 7 categorías con equipos y hay %', v_n; END IF;
    SELECT count(DISTINCT estado) INTO v_n FROM equipos;
    IF v_n <> 4 THEN RAISE EXCEPTION 'Se esperaban los 4 estados de equipo y hay %', v_n; END IF;
    SELECT count(DISTINCT estado) INTO v_n FROM prestamos;
    IF v_n <> 4 THEN RAISE EXCEPTION 'Se esperaban los 4 estados de préstamo y hay %', v_n; END IF;
    SELECT count(*) INTO v_n FROM prestamos WHERE estado = 'Activo' AND fecha_devolucion < current_date;
    IF v_n < 1 THEN RAISE EXCEPTION 'Debe haber al menos un préstamo Activo vencido'; END IF;

    -- Coherencia entre tablas: un equipo Prestado tiene exactamente un préstamo Activo, y al revés
    SELECT count(*) INTO v_n FROM equipos e
    WHERE (e.estado = 'Prestado') <> EXISTS (SELECT 1 FROM prestamos p WHERE p.equipo_id = e.id AND p.estado = 'Activo');
    IF v_n <> 0 THEN RAISE EXCEPTION 'Hay % equipos cuyo estado no coincide con sus préstamos Activo', v_n; END IF;

    SELECT count(*) INTO v_n FROM prestamos WHERE estado IN ('Activo', 'Devuelto', 'Rechazado') AND aprobado_por IS NULL;
    IF v_n <> 0 THEN RAISE EXCEPTION 'Hay % préstamos decididos sin aprobado_por', v_n; END IF;

    -- Codificación de los textos (no debe haber "Ã¡" ni caracteres parecidos)
    SELECT count(*) INTO v_n FROM usuarios WHERE nombres ~ 'Ã' OR apellidos ~ 'Ã' OR area ~ 'Ã';
    IF v_n <> 0 THEN
        RAISE EXCEPTION 'Hay textos con doble codificación: ejecute los scripts con la codificación UTF8 del cliente.';
    END IF;

    RAISE NOTICE 'OK  esquema, permisos y datos de prueba verificados';
END $$;
