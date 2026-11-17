-- Propósito: cargar los 3 usuarios de prueba (uno por rol).
-- La contraseña llega como variable de psql (password_prueba) y se guarda como hash BCrypt (pgcrypto).
-- Se ejecuta desde la base: TechAssetDB (usuario postgres). Es idempotente.
-- Comando:
--   psql -h localhost -p 5432 -U postgres -d TechAssetDB -v ON_ERROR_STOP=1 -v password_prueba="<clave de prueba>" -f database/05_datos_prueba.sql

-- Los scripts están en UTF-8: se fija la codificación del cliente para que psql no use la de la consola (en Windows,
-- sin esto, "á" se guardaba como "Ã¡").
\encoding UTF8

\if :{?password_prueba}
\else
    \echo 'Falta la variable password_prueba (use -v password_prueba=...)'
    \quit
\endif

BEGIN;

INSERT INTO usuarios (nombre_completo, correo, rol, contrasena_hash)
SELECT v.nombre, v.correo, v.rol, crypt(:'password_prueba', gen_salt('bf', 11))
FROM (VALUES
    ('Carla Rojas',  'carla.rojas@innovatech.com.pe',  'Administrador'),
    ('Mario Huamán', 'mario.huaman@innovatech.com.pe', 'ResponsableTecnologia'),
    ('Ana Torres',   'ana.torres@innovatech.com.pe',   'Colaborador')
) AS v (nombre, correo, rol)
ON CONFLICT (correo) DO NOTHING;

COMMIT;
