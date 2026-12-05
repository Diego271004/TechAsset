-- Propósito: intentar violar cada regla de negocio y cada permiso, y comprobar que la base de datos lo rechaza con el
-- error esperado (código SQLSTATE y nombre de la restricción). También comprueba que lo válido sí se acepta.
-- Todo ocurre dentro de una transacción que termina en ROLLBACK: no deja datos ni objetos. Falla (RAISE EXCEPTION) en la
-- primera expectativa que no se cumpla. Requiere los datos de prueba (05) y los permisos (04).
-- Se ejecuta desde la base: TechAssetDB (usuario postgres).
-- Comando:
--   psql -h localhost -p 5432 -U postgres -d TechAssetDB -v ON_ERROR_STOP=1 -f database/07_pruebas_restricciones.sql

-- Los scripts están en UTF-8: se fija la codificación del cliente para que psql no use la de la consola (en Windows,
-- sin esto, "á" se guardaba como "Ã¡").
\encoding UTF8
\set VERBOSITY terse

-- Cantidades antes, para comprobar al final que no quedó nada.
SELECT (SELECT count(*) FROM usuarios) AS n_usuarios, (SELECT count(*) FROM equipos) AS n_equipos,
       (SELECT count(*) FROM prestamos) AS n_prestamos, (SELECT count(*) FROM movimientos) AS n_movimientos \gset antes_

BEGIN;

-- Nota sobre «\gset»: cada llamada a las ayudas termina en \gset, que consume el resultado de la consulta. Así psql no imprime
-- una fila vacía por cada comprobación y solo se ven los avisos «OK» (NOTICE). Al agregar casos nuevos, mantén ese final.
-- Ayudas de prueba (se descartan con el ROLLBACK).
CREATE FUNCTION public.t_u(p_correo text) RETURNS uuid LANGUAGE sql AS $f$ SELECT id FROM usuarios WHERE correo = p_correo $f$;
CREATE FUNCTION public.t_e(p_codigo text) RETURNS uuid LANGUAGE sql AS $f$ SELECT id FROM equipos WHERE codigo_patrimonial = p_codigo $f$;

-- p_esperado: nombre de la restricción, de la columna o del índice que debe fallar ('' si es un error propio o de permisos).
CREATE FUNCTION public.debe_fallar(p_regla text, p_sql text, p_sqlstate text, p_esperado text) RETURNS void
LANGUAGE plpgsql AS $f$
DECLARE
    v_restriccion text;
    v_columna text;
BEGIN
    BEGIN
        EXECUTE p_sql;
    EXCEPTION WHEN OTHERS THEN
        GET STACKED DIAGNOSTICS v_restriccion = CONSTRAINT_NAME, v_columna = COLUMN_NAME;
        IF SQLSTATE <> p_sqlstate THEN
            RAISE EXCEPTION 'FALLO % : se esperaba % y llegó % (%)', p_regla, p_sqlstate, SQLSTATE, SQLERRM;
        END IF;
        IF p_esperado <> '' AND p_esperado IS DISTINCT FROM v_restriccion AND p_esperado IS DISTINCT FROM v_columna THEN
            RAISE EXCEPTION 'FALLO % : falló otra restricción (% / %) en vez de %', p_regla, v_restriccion, v_columna, p_esperado;
        END IF;
        RAISE NOTICE 'OK   %  rechazado [%] %', rpad(p_regla, 34), SQLSTATE, coalesce(nullif(v_restriccion, ''), nullif(v_columna, ''), SQLERRM);
        RETURN;
    END;
    RAISE EXCEPTION 'FALLO % : la base aceptó lo que debía rechazar', p_regla;
END
$f$;

CREATE FUNCTION public.debe_funcionar(p_regla text, p_sql text) RETURNS void
LANGUAGE plpgsql AS $f$
BEGIN
    EXECUTE p_sql;
    RAISE NOTICE 'OK   %  aceptado', rpad(p_regla, 34);
EXCEPTION WHEN OTHERS THEN
    RAISE EXCEPTION 'FALLO % : se esperaba que se aceptara y falló [%] %', p_regla, SQLSTATE, SQLERRM;
END
$f$;

\echo '== RN-01: un equipo, un solo préstamo Activo (índice único parcial) =='
SELECT public.debe_fallar('RN-01 a',
    $t$ INSERT INTO prestamos (usuario_id, equipo_id, aprobado_por, fecha_prestamo, fecha_devolucion, estado)
        VALUES (t_u('ana.torres@innovatech.com.pe'), t_e('INV-0002'), t_u('mario.huaman@innovatech.com.pe'),
                current_date, current_date + 3, 'Activo') $t$,
    '23505', 'ux_prestamos_equipo_activo') \gset
SELECT public.debe_fallar('RN-01 b',
    $t$ UPDATE prestamos SET estado = 'Activo', aprobado_por = t_u('sofia.quispe@innovatech.com.pe')
        WHERE equipo_id = t_e('INV-0003') AND usuario_id = t_u('ana.torres@innovatech.com.pe') AND estado = 'Pendiente' $t$,
    '23505', 'ux_prestamos_equipo_activo') \gset
SELECT public.debe_funcionar('RN-01 c',
    $t$ INSERT INTO prestamos (usuario_id, equipo_id, fecha_prestamo, fecha_devolucion)
        VALUES (t_u('rosa.flores@innovatech.com.pe'), t_e('INV-0004'), current_date, current_date + 2),
               (t_u('pedro.ramos@innovatech.com.pe'), t_e('INV-0004'), current_date, current_date + 2) $t$) \gset
-- Al devolver el préstamo Activo, el equipo se puede volver a aprobar.
SELECT public.debe_funcionar('RN-01 d',
    $t$ UPDATE prestamos SET estado = 'Devuelto', fecha_devolucion_real = current_date, observacion = 'Devuelto en la prueba'
        WHERE equipo_id = t_e('INV-0003') AND estado = 'Activo' $t$) \gset
SELECT public.debe_funcionar('RN-01 e',
    $t$ UPDATE prestamos SET estado = 'Activo', aprobado_por = t_u('sofia.quispe@innovatech.com.pe')
        WHERE equipo_id = t_e('INV-0003') AND usuario_id = t_u('ana.torres@innovatech.com.pe') AND estado = 'Pendiente' $t$) \gset

\echo '== RN-02 y RN-03: no se presta un equipo en Mantenimiento ni en Baja (trigger) =='
SELECT public.debe_fallar('RN-02 a',
    $t$ INSERT INTO prestamos (usuario_id, equipo_id, aprobado_por, fecha_prestamo, fecha_devolucion, estado)
        VALUES (t_u('ana.torres@innovatech.com.pe'), t_e('INV-0005'), t_u('mario.huaman@innovatech.com.pe'),
                current_date, current_date + 3, 'Activo') $t$,
    'RN002', '') \gset
SELECT public.debe_funcionar('RN-02 b (prep.)',
    $t$ INSERT INTO prestamos (usuario_id, equipo_id, fecha_prestamo, fecha_devolucion)
        VALUES (t_u('ana.torres@innovatech.com.pe'), t_e('INV-0018'), current_date, current_date + 3) $t$) \gset
SELECT public.debe_fallar('RN-02 b',
    $t$ UPDATE prestamos SET estado = 'Activo', aprobado_por = t_u('mario.huaman@innovatech.com.pe')
        WHERE equipo_id = t_e('INV-0018') AND estado = 'Pendiente' $t$,
    'RN002', '') \gset
SELECT public.debe_fallar('RN-03 a',
    $t$ INSERT INTO prestamos (usuario_id, equipo_id, aprobado_por, fecha_prestamo, fecha_devolucion, estado)
        VALUES (t_u('ana.torres@innovatech.com.pe'), t_e('INV-0006'), t_u('mario.huaman@innovatech.com.pe'),
                current_date, current_date + 3, 'Activo') $t$,
    'RN003', '') \gset
SELECT public.debe_funcionar('RN-02/03 c',
    $t$ INSERT INTO prestamos (usuario_id, equipo_id, aprobado_por, fecha_prestamo, fecha_devolucion, estado)
        VALUES (t_u('ana.torres@innovatech.com.pe'), t_e('INV-0017'), t_u('mario.huaman@innovatech.com.pe'),
                current_date, current_date + 3, 'Activo') $t$) \gset

\echo '== Equipo con préstamo Activo: no pasa a Mantenimiento ni a Baja (trigger inverso) =='
SELECT public.debe_fallar('EQ-01 Activo -> Mantenimiento',
    $t$ UPDATE equipos SET estado = 'Mantenimiento' WHERE codigo_patrimonial = 'INV-0002' $t$, 'EQ001', '') \gset
SELECT public.debe_fallar('EQ-02 Activo -> Baja',
    $t$ UPDATE equipos SET estado = 'Baja' WHERE codigo_patrimonial = 'INV-0002' $t$, 'EQ002', '') \gset
SELECT public.debe_funcionar('EQ-03 sin Activo -> Mantenimiento',
    $t$ UPDATE equipos SET estado = 'Mantenimiento' WHERE codigo_patrimonial = 'INV-0029' $t$) \gset
SELECT public.debe_funcionar('EQ-04 devuelto -> Baja',
    $t$ UPDATE prestamos SET estado = 'Devuelto', fecha_devolucion_real = current_date, observacion = 'Devuelto en la prueba'
        WHERE equipo_id = t_e('INV-0002') AND estado = 'Activo';
        UPDATE equipos SET estado = 'Baja' WHERE codigo_patrimonial = 'INV-0002' $t$) \gset

\echo '== RN-04: fechas del préstamo (la devolución prevista es posterior; la real no es anterior al préstamo) =='
SELECT public.debe_fallar('RN-04 a',
    $t$ INSERT INTO prestamos (usuario_id, equipo_id, fecha_prestamo, fecha_devolucion)
        VALUES (t_u('ana.torres@innovatech.com.pe'), t_e('INV-0009'), current_date, current_date) $t$,
    '23514', 'ck_prestamos_rn04_devolucion_posterior') \gset
SELECT public.debe_fallar('RN-04 b',
    $t$ INSERT INTO prestamos (usuario_id, equipo_id, fecha_prestamo, fecha_devolucion)
        VALUES (t_u('ana.torres@innovatech.com.pe'), t_e('INV-0009'), current_date, current_date - 1) $t$,
    '23514', 'ck_prestamos_rn04_devolucion_posterior') \gset
SELECT public.debe_fallar('RN-04 c',
    $t$ INSERT INTO prestamos (usuario_id, equipo_id, aprobado_por, fecha_prestamo, fecha_devolucion, fecha_devolucion_real,
                               estado, observacion)
        VALUES (t_u('ana.torres@innovatech.com.pe'), t_e('INV-0009'), t_u('mario.huaman@innovatech.com.pe'),
                current_date - 5, current_date, current_date - 6, 'Devuelto', 'Fecha real anterior al préstamo') $t$,
    '23514', 'ck_prestamos_devolucion_real') \gset
SELECT public.debe_funcionar('RN-04 d (mismo día)',
    $t$ INSERT INTO prestamos (usuario_id, equipo_id, aprobado_por, fecha_prestamo, fecha_devolucion, fecha_devolucion_real,
                               estado, observacion)
        VALUES (t_u('ana.torres@innovatech.com.pe'), t_e('INV-0009'), t_u('mario.huaman@innovatech.com.pe'),
                current_date - 5, current_date, current_date - 5, 'Devuelto', 'Devuelto el mismo día') $t$) \gset
SELECT public.debe_funcionar('RN-04 e (antes de lo previsto)',
    $t$ INSERT INTO prestamos (usuario_id, equipo_id, aprobado_por, fecha_prestamo, fecha_devolucion, fecha_devolucion_real,
                               estado, observacion)
        VALUES (t_u('ana.torres@innovatech.com.pe'), t_e('INV-0009'), t_u('mario.huaman@innovatech.com.pe'),
                current_date - 9, current_date - 2, current_date - 7, 'Devuelto', 'Devuelto antes de lo previsto') $t$) \gset

\echo '== RN-05: todo préstamo tiene un responsable (usuario_id NOT NULL + FK) =='
SELECT public.debe_fallar('RN-05 a',
    $t$ INSERT INTO prestamos (usuario_id, equipo_id, fecha_prestamo, fecha_devolucion)
        VALUES (NULL, t_e('INV-0009'), current_date, current_date + 2) $t$,
    '23502', 'usuario_id') \gset
SELECT public.debe_fallar('RN-05 b',
    $t$ INSERT INTO prestamos (usuario_id, equipo_id, fecha_prestamo, fecha_devolucion)
        VALUES (gen_random_uuid(), t_e('INV-0009'), current_date, current_date + 2) $t$,
    '23503', 'fk_prestamos_usuario') \gset
SELECT public.debe_fallar('RN-05 c',
    $t$ INSERT INTO prestamos (usuario_id, equipo_id, aprobado_por, fecha_prestamo, fecha_devolucion, estado)
        VALUES (t_u('ana.torres@innovatech.com.pe'), t_e('INV-0009'), gen_random_uuid(), current_date, current_date + 2, 'Activo') $t$,
    '23503', 'fk_prestamos_aprobado_por') \gset
SELECT public.debe_fallar('RN-05 d (Pendiente sin aprobador)',
    $t$ INSERT INTO prestamos (usuario_id, equipo_id, aprobado_por, fecha_prestamo, fecha_devolucion)
        VALUES (t_u('ana.torres@innovatech.com.pe'), t_e('INV-0009'), t_u('mario.huaman@innovatech.com.pe'),
                current_date, current_date + 2) $t$,
    '23514', 'ck_prestamos_pendiente_sin_aprobador') \gset

\echo '== RN-06: no se elimina un equipo (ni un usuario) con historial de préstamos (FK ON DELETE RESTRICT) =='
SELECT public.debe_fallar('RN-06 a', $t$ DELETE FROM equipos WHERE codigo_patrimonial = 'INV-0001' $t$, '23001', 'fk_prestamos_equipo') \gset
SELECT public.debe_fallar('RN-06 b', $t$ DELETE FROM usuarios WHERE correo = 'ana.torres@innovatech.com.pe' $t$, '23001', 'fk_prestamos_usuario') \gset
SELECT public.debe_funcionar('RN-06 c (sin historial)',
    $t$ DELETE FROM equipos WHERE codigo_patrimonial = 'INV-0030' $t$) \gset

\echo '== RN-07: código patrimonial único y normalizado =='
SELECT public.debe_fallar('RN-07 a',
    $t$ INSERT INTO equipos (codigo_patrimonial, nombre, categoria, marca) VALUES ('INV-0001', 'Duplicado', 'Laptops', 'Dell') $t$,
    '23505', 'uq_equipos_codigo') \gset
SELECT public.debe_fallar('RN-07 b (minúsculas)',
    $t$ INSERT INTO equipos (codigo_patrimonial, nombre, categoria, marca) VALUES ('inv-9001', 'Nuevo', 'Laptops', 'Dell') $t$,
    '23514', 'ck_equipos_codigo_normalizado') \gset
SELECT public.debe_fallar('RN-07 c (con espacios)',
    $t$ INSERT INTO equipos (codigo_patrimonial, nombre, categoria, marca) VALUES ('INV 9002', 'Nuevo', 'Laptops', 'Dell') $t$,
    '23514', 'ck_equipos_codigo_normalizado') \gset
SELECT public.debe_fallar('RN-07 d (vacío)',
    $t$ INSERT INTO equipos (codigo_patrimonial, nombre, categoria, marca) VALUES ('', 'Nuevo', 'Laptops', 'Dell') $t$,
    '23514', 'ck_equipos_codigo_normalizado') \gset

SELECT public.debe_fallar('RN-07 e (símbolos fuera del formato)',
    $t$ INSERT INTO equipos (codigo_patrimonial, nombre, categoria, marca) VALUES ('INV#9003', 'Nuevo', 'Laptops', 'Dell') $t$,
    '23514', 'ck_equipos_codigo_patron') \gset
SELECT public.debe_fallar('RN-07 f (empieza con guion)',
    $t$ INSERT INTO equipos (codigo_patrimonial, nombre, categoria, marca) VALUES ('-INV9004', 'Nuevo', 'Laptops', 'Dell') $t$,
    '23514', 'ck_equipos_codigo_patron') \gset

\echo '== RN-08: correo único y normalizado =='
SELECT public.debe_fallar('RN-08 a',
    $t$ INSERT INTO usuarios (nombres, apellidos, correo, area, rol, contrasena_hash)
        VALUES ('Otra', 'Persona', 'ana.torres@innovatech.com.pe', 'Finanzas', 'Colaborador', (SELECT contrasena_hash FROM usuarios LIMIT 1)) $t$,
    '23505', 'uq_usuarios_correo') \gset
SELECT public.debe_fallar('RN-08 b (mayúsculas)',
    $t$ INSERT INTO usuarios (nombres, apellidos, correo, area, rol, contrasena_hash)
        VALUES ('Otra', 'Persona', 'Ana.Torres2@innovatech.com.pe', 'Finanzas', 'Colaborador', (SELECT contrasena_hash FROM usuarios LIMIT 1)) $t$,
    '23514', 'ck_usuarios_correo_normalizado') \gset
SELECT public.debe_fallar('RN-08 c (sin arroba)',
    $t$ INSERT INTO usuarios (nombres, apellidos, correo, area, rol, contrasena_hash)
        VALUES ('Otra', 'Persona', 'sin-arroba', 'Finanzas', 'Colaborador', (SELECT contrasena_hash FROM usuarios LIMIT 1)) $t$,
    '23514', 'ck_usuarios_correo_formato') \gset

\echo '== RN-09: solo el Administrador deshabilita usuarios. La BD no conoce los roles de la API (D-03): se respalda =='
\echo '== con la autorización de la API (Fase 3) y con los permisos del rol de la aplicación (sin DELETE, ver abajo). =='

\echo '== RN-10: la devolución exige observaciones =='
SELECT public.debe_fallar('RN-10 a (sin observación)',
    $t$ INSERT INTO prestamos (usuario_id, equipo_id, aprobado_por, fecha_prestamo, fecha_devolucion, fecha_devolucion_real, estado)
        VALUES (t_u('ana.torres@innovatech.com.pe'), t_e('INV-0009'), t_u('mario.huaman@innovatech.com.pe'),
                current_date - 5, current_date, current_date, 'Devuelto') $t$,
    '23514', 'ck_prestamos_rn10_observacion_al_devolver') \gset
SELECT public.debe_fallar('RN-10 b (solo espacios)',
    $t$ INSERT INTO prestamos (usuario_id, equipo_id, aprobado_por, fecha_prestamo, fecha_devolucion, fecha_devolucion_real, estado, observacion)
        VALUES (t_u('ana.torres@innovatech.com.pe'), t_e('INV-0009'), t_u('mario.huaman@innovatech.com.pe'),
                current_date - 5, current_date, current_date, 'Devuelto', '   ') $t$,
    '23514', 'ck_prestamos_rn10_observacion_al_devolver') \gset

SELECT public.debe_fallar('RN-10 c (más de 500 caracteres)',
    $t$ INSERT INTO prestamos (usuario_id, equipo_id, aprobado_por, fecha_prestamo, fecha_devolucion, fecha_devolucion_real, estado, observacion)
        VALUES (t_u('ana.torres@innovatech.com.pe'), t_e('INV-0009'), t_u('mario.huaman@innovatech.com.pe'),
                current_date - 5, current_date, current_date, 'Devuelto', repeat('x', 501)) $t$,
    '23514', 'ck_prestamos_observacion_longitud') \gset

\echo '== Estados, catálogos y coherencia =='
SELECT public.debe_fallar('Estado equipo', $t$ UPDATE equipos SET estado = 'Perdido' WHERE codigo_patrimonial = 'INV-0001' $t$, '23514', 'ck_equipos_estado') \gset
SELECT public.debe_fallar('Categoría', $t$ UPDATE equipos SET categoria = 'Cafeteras' WHERE codigo_patrimonial = 'INV-0001' $t$, '23514', 'ck_equipos_categoria') \gset
SELECT public.debe_fallar('Estado préstamo', $t$ UPDATE prestamos SET estado = 'Cancelado' WHERE estado = 'Pendiente' $t$, '23514', 'ck_prestamos_estado') \gset
SELECT public.debe_fallar('Rol de usuario', $t$ UPDATE usuarios SET rol = 'Invitado' WHERE correo = 'ana.torres@innovatech.com.pe' $t$, '23514', 'ck_usuarios_rol') \gset
SELECT public.debe_fallar('Devuelto sin fecha real',
    $t$ UPDATE prestamos SET estado = 'Devuelto', observacion = 'Sin fecha real' WHERE estado = 'Pendiente' $t$,
    '23514', 'ck_prestamos_devuelto_con_fecha_real') \gset
SELECT public.debe_fallar('Fecha real sin devolver',
    $t$ UPDATE prestamos SET fecha_devolucion_real = current_date WHERE estado = 'Activo' $t$,
    '23514', 'ck_prestamos_devuelto_con_fecha_real') \gset
SELECT public.debe_fallar('Contraseña en texto plano',
    $t$ UPDATE usuarios SET contrasena_hash = 'texto-plano-sin-hash' WHERE correo = 'ana.torres@innovatech.com.pe' $t$,
    '23514', 'ck_usuarios_hash_bcrypt') \gset
SELECT public.debe_fallar('Movimiento con actor inexistente',
    $t$ INSERT INTO movimientos (actor_id, entidad, entidad_id, accion) VALUES (gen_random_uuid(), 'Equipo', gen_random_uuid(), 'Prueba') $t$,
    '23503', 'fk_movimientos_actor') \gset
SELECT public.debe_fallar('Entidad de movimiento',
    $t$ INSERT INTO movimientos (actor_id, entidad, entidad_id, accion)
        VALUES (t_u('ana.torres@innovatech.com.pe'), 'Otra', gen_random_uuid(), 'Prueba') $t$,
    '23514', 'ck_movimientos_entidad') \gset

\echo '== Permisos del rol de la aplicación (techasset_app): sin DELETE, sin DDL, historial de solo inserción =='
SET LOCAL ROLE techasset_app;
SELECT public.debe_fallar('Rol: DELETE usuarios', $t$ DELETE FROM usuarios WHERE correo = 'ana.torres@innovatech.com.pe' $t$, '42501', '') \gset
SELECT public.debe_fallar('Rol: DELETE equipos', $t$ DELETE FROM equipos WHERE codigo_patrimonial = 'INV-0029' $t$, '42501', '') \gset
SELECT public.debe_fallar('Rol: DELETE prestamos', $t$ DELETE FROM prestamos WHERE estado = 'Rechazado' $t$, '42501', '') \gset
SELECT public.debe_fallar('Rol: UPDATE movimientos', $t$ UPDATE movimientos SET detalle = 'alterado' $t$, '42501', '') \gset
SELECT public.debe_fallar('Rol: DELETE movimientos', $t$ DELETE FROM movimientos $t$, '42501', '') \gset
SELECT public.debe_fallar('Rol: TRUNCATE', $t$ TRUNCATE TABLE equipos CASCADE $t$, '42501', '') \gset
SELECT public.debe_fallar('Rol: CREATE TABLE', $t$ CREATE TABLE tabla_intrusa (id int) $t$, '42501', '') \gset
SELECT public.debe_fallar('Rol: ALTER TABLE', $t$ ALTER TABLE equipos ADD COLUMN intruso text $t$, '42501', '') \gset
SELECT public.debe_fallar('Rol: DROP TABLE', $t$ DROP TABLE prestamos CASCADE $t$, '42501', '') \gset
SELECT public.debe_fallar('Rol: DROP TRIGGER', $t$ DROP TRIGGER trg_prestamo_activo_exige_equipo_prestable ON prestamos $t$, '42501', '') \gset
SELECT public.debe_funcionar('Rol: SELECT', $t$ SELECT count(*) FROM equipos $t$) \gset
SELECT public.debe_funcionar('Rol: INSERT movimientos',
    $t$ INSERT INTO movimientos (actor_id, entidad, entidad_id, accion, estado_anterior, estado_nuevo)
        VALUES (t_u('ana.torres@innovatech.com.pe'), 'Prestamo', gen_random_uuid(), 'PruebaDePermiso', 'Pendiente', 'Activo') $t$) \gset
SELECT public.debe_funcionar('Rol: UPDATE equipos', $t$ UPDATE equipos SET marca = marca WHERE codigo_patrimonial = 'INV-0029' $t$) \gset
RESET ROLE;

ROLLBACK;

-- Después del ROLLBACK la base debe tener exactamente lo de antes.
SELECT (SELECT count(*) FROM usuarios) AS n_usuarios, (SELECT count(*) FROM equipos) AS n_equipos,
       (SELECT count(*) FROM prestamos) AS n_prestamos, (SELECT count(*) FROM movimientos) AS n_movimientos \gset despues_
SELECT (:antes_n_usuarios = :despues_n_usuarios AND :antes_n_equipos = :despues_n_equipos
        AND :antes_n_prestamos = :despues_n_prestamos AND :antes_n_movimientos = :despues_n_movimientos) AS sin_cambios,
       to_regproc('public.debe_fallar') IS NULL AS sin_ayudas \gset
\if :sin_cambios
    \if :sin_ayudas
        \echo 'OK   ROLLBACK: la base quedó igual que antes y sin objetos de prueba'
    \else
        DO $$ BEGIN RAISE EXCEPTION 'FALLO: quedaron funciones de prueba'; END $$;
    \endif
\else
    DO $$ BEGIN RAISE EXCEPTION 'FALLO: el ROLLBACK no restauró las cantidades'; END $$;
\endif
\echo 'Todas las pruebas de restricciones pasaron.'
