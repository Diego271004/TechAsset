-- Propósito: crear extensiones, tablas, restricciones e índices del esquema. En la Fase 0 solo existe `usuarios`
-- (lo necesario para el inicio de sesión); equipos, préstamos y movimientos llegan en la Fase 2.
-- Se ejecuta desde la base: TechAssetDB (usuario postgres). Es idempotente.
-- Comando:
--   psql -h localhost -p 5432 -U postgres -d TechAssetDB -v ON_ERROR_STOP=1 -f database/03_crear_tablas.sql

-- Los scripts están en UTF-8: se fija la codificación del cliente para que psql no use la de la consola (en Windows,
-- sin esto, "á" se guardaba como "Ã¡").
\encoding UTF8

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS usuarios (
    id              integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre_completo varchar(120) NOT NULL,
    correo          varchar(160) NOT NULL,
    rol             varchar(30)  NOT NULL,
    activo          boolean      NOT NULL DEFAULT true,
    contrasena_hash varchar(100) NOT NULL,
    -- RN-08
    CONSTRAINT uq_usuarios_correo UNIQUE (correo),
    CONSTRAINT ck_usuarios_correo_normalizado CHECK (correo = LOWER(TRIM(correo))),
    CONSTRAINT ck_usuarios_rol CHECK (rol IN ('Administrador', 'ResponsableTecnologia', 'Colaborador')),
    -- Solo se guarda un hash BCrypt (la política de la contraseña se valida en la aplicación, antes de hashear): nunca texto plano.
    CONSTRAINT ck_usuarios_hash_bcrypt CHECK (contrasena_hash ~ '^\$2[abxy]\$[0-9]{2}\$.{53}$')
);
