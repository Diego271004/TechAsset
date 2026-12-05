-- Propósito: crear la extensión, las tablas, las restricciones, el trigger y los índices del esquema.
-- Las reglas de negocio se defienden también aquí (defensa en profundidad): ver docs de modelo en el archivo de análisis.
--   RN-01 índice único parcial        RN-02 y RN-03 trigger        RN-04 CHECK de fechas
--   RN-05 NOT NULL + FK                RN-06 FK ON DELETE RESTRICT  RN-07 y RN-08 UNIQUE + CHECK
--   RN-10 CHECK de observación         RN-09 no tiene barrera aquí (la BD no conoce los roles de la aplicación):
--   se respalda con la autorización de la API y con los permisos del rol (sin DELETE, ver 04_permisos.sql).
-- Los Id son UUID generados por la base (gen_random_uuid). Sin migraciones ni EnsureCreated: este script es la fuente del esquema.
-- Se ejecuta desde la base: TechAssetDB (usuario postgres). Es idempotente.
-- Comando:
--   psql -h localhost -p 5432 -U postgres -d TechAssetDB -v ON_ERROR_STOP=1 -f database/03_crear_tablas.sql

-- Los scripts están en UTF-8: se fija la codificación del cliente para que psql no use la de la consola (en Windows,
-- sin esto, "á" se guardaba como "Ã¡").
\encoding UTF8

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------------------------------------
-- usuarios
-- ---------------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
    id              uuid         NOT NULL DEFAULT gen_random_uuid(),
    nombres         varchar(100) NOT NULL,
    apellidos       varchar(100) NOT NULL,
    correo          varchar(150) NOT NULL,
    area            varchar(100) NOT NULL,
    estado          boolean      NOT NULL DEFAULT true,   -- true = habilitado (RN-09 lo cambia solo el Administrador)
    rol             varchar(30)  NOT NULL,                -- adicional (S-02)
    contrasena_hash varchar(100) NOT NULL,                -- adicional (S-02): solo hash BCrypt
    CONSTRAINT pk_usuarios PRIMARY KEY (id),
    -- RN-08: correo único y siempre normalizado (minúsculas, sin espacios en los extremos)
    CONSTRAINT uq_usuarios_correo UNIQUE (correo),
    CONSTRAINT ck_usuarios_correo_normalizado CHECK (correo = lower(btrim(correo))),
    CONSTRAINT ck_usuarios_correo_formato CHECK (correo ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
    CONSTRAINT ck_usuarios_nombres CHECK (btrim(nombres) <> '' AND btrim(apellidos) <> '' AND btrim(area) <> ''),
    CONSTRAINT ck_usuarios_rol CHECK (rol IN ('Administrador', 'ResponsableTecnologia', 'Colaborador')),
    -- Nunca texto plano: solo un hash BCrypt ($2a$ de pgcrypto o $2b$ de BCrypt.Net).
    CONSTRAINT ck_usuarios_hash_bcrypt CHECK (contrasena_hash ~ '^\$2[abxy]\$[0-9]{2}\$.{53}$')
);

-- ---------------------------------------------------------------------------------------------
-- equipos
-- ---------------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS equipos (
    id                 uuid         NOT NULL DEFAULT gen_random_uuid(),
    codigo_patrimonial varchar(50)  NOT NULL,
    nombre             varchar(100) NOT NULL,
    categoria          varchar(50)  NOT NULL,
    marca              varchar(50)  NOT NULL,
    estado             varchar(30)  NOT NULL DEFAULT 'Disponible',
    CONSTRAINT pk_equipos PRIMARY KEY (id),
    -- RN-07: código único y normalizado (mayúsculas, sin espacios: S-15)
    CONSTRAINT uq_equipos_codigo UNIQUE (codigo_patrimonial),
    CONSTRAINT ck_equipos_codigo_normalizado CHECK (
        codigo_patrimonial <> '' AND codigo_patrimonial = upper(codigo_patrimonial) AND codigo_patrimonial !~ '[[:space:]]'),
    -- Mismo formato que CodigoPatrimonial (dominio): empieza con letra o dígito; luego letras, dígitos, punto, guion bajo, barra o guion.
    CONSTRAINT ck_equipos_codigo_patron CHECK (codigo_patrimonial ~ '^[A-Z0-9][A-Z0-9._/-]*$'),
    CONSTRAINT ck_equipos_textos CHECK (btrim(nombre) <> '' AND btrim(marca) <> ''),
    CONSTRAINT ck_equipos_categoria CHECK (categoria IN (
        'Laptops', 'PCs de escritorio', 'Monitores', 'Impresoras', 'Tablets', 'Proyectores', 'Equipos de red')),
    CONSTRAINT ck_equipos_estado CHECK (estado IN ('Disponible', 'Prestado', 'Mantenimiento', 'Baja'))
);

-- ---------------------------------------------------------------------------------------------
-- prestamos
-- Campos del caso: id, fecha_prestamo, fecha_devolucion (prevista), observacion, usuario_id, equipo_id.
-- Columnas adicionales (documentadas en modelo.md): estado, fecha_devolucion_real, aprobado_por, creado_en.
-- ---------------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS prestamos (
    id                    uuid        NOT NULL DEFAULT gen_random_uuid(),
    usuario_id            uuid        NOT NULL,                  -- RN-05: quien recibe el equipo (S-05)
    equipo_id             uuid        NOT NULL,
    fecha_prestamo        date        NOT NULL,
    fecha_devolucion      date        NOT NULL,                  -- fecha de devolución PREVISTA (campo del caso)
    observacion           text,                                  -- notas de la devolución (RN-10) o motivo del rechazo (S-18)
    estado                varchar(20) NOT NULL DEFAULT 'Pendiente',   -- adicional (S-04)
    fecha_devolucion_real date,                                  -- adicional (S-06): NULL hasta devolver
    aprobado_por          uuid,                                  -- adicional (S-05): solo auditoría
    creado_en             timestamptz NOT NULL DEFAULT now(),    -- adicional: orden de las solicitudes
    CONSTRAINT pk_prestamos PRIMARY KEY (id),
    -- RN-05: todo préstamo tiene un responsable (usuario_id NOT NULL + FK). RN-06: ON DELETE RESTRICT.
    CONSTRAINT fk_prestamos_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE RESTRICT,
    CONSTRAINT fk_prestamos_equipo FOREIGN KEY (equipo_id) REFERENCES equipos (id) ON DELETE RESTRICT,
    CONSTRAINT fk_prestamos_aprobado_por FOREIGN KEY (aprobado_por) REFERENCES usuarios (id) ON DELETE RESTRICT,
    CONSTRAINT ck_prestamos_estado CHECK (estado IN ('Pendiente', 'Activo', 'Devuelto', 'Rechazado')),
    -- RN-04: la devolución prevista es estrictamente posterior al préstamo; la real no puede ser anterior al préstamo.
    CONSTRAINT ck_prestamos_rn04_devolucion_posterior CHECK (fecha_devolucion > fecha_prestamo),
    CONSTRAINT ck_prestamos_devolucion_real CHECK (fecha_devolucion_real IS NULL OR fecha_devolucion_real >= fecha_prestamo),
    -- Coherencia: solo un préstamo Devuelto tiene fecha de devolución real.
    CONSTRAINT ck_prestamos_devuelto_con_fecha_real CHECK ((estado = 'Devuelto') = (fecha_devolucion_real IS NOT NULL)),
    -- RN-10: la devolución exige observaciones (no vacías).
    CONSTRAINT ck_prestamos_rn10_observacion_al_devolver CHECK (
        estado <> 'Devuelto' OR length(btrim(coalesce(observacion, ''))) > 0),
    -- Un préstamo Pendiente todavía no tiene quien lo apruebe.
    -- Observaciones (RN-10) y motivo de rechazo: hasta 500 caracteres, igual que la API.
    CONSTRAINT ck_prestamos_observacion_longitud CHECK (observacion IS NULL OR char_length(observacion) <= 500),
    CONSTRAINT ck_prestamos_pendiente_sin_aprobador CHECK (estado <> 'Pendiente' OR aprobado_por IS NULL)
);

-- RN-01: un equipo tiene como máximo UN préstamo Activo. Las solicitudes Pendiente no bloquean (S-07).
CREATE UNIQUE INDEX IF NOT EXISTS ux_prestamos_equipo_activo ON prestamos (equipo_id) WHERE estado = 'Activo';

-- RN-02 y RN-03: no se activa un préstamo sobre un equipo en Mantenimiento o Baja.
-- Es una condición entre dos tablas: un CHECK no puede expresarla, por eso va en un trigger (D-02).
-- Códigos de error propios: RN002 y RN003.
CREATE OR REPLACE FUNCTION fn_prestamo_activo_exige_equipo_prestable() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    v_estado equipos.estado%TYPE;
BEGIN
    -- Solo importa al ENTRAR en Activo (un Activo que se actualiza o se devuelve no se vuelve a comprobar).
    IF TG_OP = 'UPDATE' AND OLD.estado = 'Activo' THEN
        RETURN NEW;
    END IF;

    SELECT estado INTO v_estado FROM equipos WHERE id = NEW.equipo_id FOR SHARE;

    IF v_estado = 'Mantenimiento' THEN
        RAISE EXCEPTION 'RN-02: no se puede prestar un equipo en mantenimiento' USING ERRCODE = 'RN002';
    ELSIF v_estado = 'Baja' THEN
        RAISE EXCEPTION 'RN-03: no se puede prestar un equipo dado de baja' USING ERRCODE = 'RN003';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prestamo_activo_exige_equipo_prestable ON prestamos;
CREATE TRIGGER trg_prestamo_activo_exige_equipo_prestable
    BEFORE INSERT OR UPDATE OF estado, equipo_id ON prestamos
    FOR EACH ROW WHEN (NEW.estado = 'Activo')
    EXECUTE FUNCTION fn_prestamo_activo_exige_equipo_prestable();

-- Regla inversa: un equipo con préstamo Activo no pasa a Mantenimiento ni a Baja (hay que devolverlo antes).
-- Códigos de error propios: EQ001 (Mantenimiento) y EQ002 (Baja).
CREATE OR REPLACE FUNCTION fn_equipo_con_prestamo_activo_no_sale_de_servicio() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM prestamos WHERE equipo_id = NEW.id AND estado = 'Activo') THEN
        IF NEW.estado = 'Mantenimiento' THEN
            RAISE EXCEPTION 'EQ-01: el equipo tiene un préstamo activo y no puede pasar a mantenimiento' USING ERRCODE = 'EQ001';
        END IF;
        RAISE EXCEPTION 'EQ-02: el equipo tiene un préstamo activo y no puede darse de baja' USING ERRCODE = 'EQ002';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_equipo_con_prestamo_activo_no_sale_de_servicio ON equipos;
CREATE TRIGGER trg_equipo_con_prestamo_activo_no_sale_de_servicio
    BEFORE UPDATE OF estado ON equipos
    FOR EACH ROW WHEN (NEW.estado IN ('Mantenimiento', 'Baja') AND OLD.estado IS DISTINCT FROM NEW.estado)
    EXECUTE FUNCTION fn_equipo_con_prestamo_activo_no_sale_de_servicio();

-- ---------------------------------------------------------------------------------------------
-- movimientos: historial de cambios (RF-17, S-09). Para la aplicación es de solo inserción (D-04).
-- ---------------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS movimientos (
    id              uuid         NOT NULL DEFAULT gen_random_uuid(),
    fecha_hora      timestamptz  NOT NULL DEFAULT now(),
    actor_id        uuid         NOT NULL,
    entidad         varchar(20)  NOT NULL,
    entidad_id      uuid         NOT NULL,
    accion          varchar(40)  NOT NULL,
    estado_anterior varchar(30),
    estado_nuevo    varchar(30),
    detalle         text,
    CONSTRAINT pk_movimientos PRIMARY KEY (id),
    CONSTRAINT fk_movimientos_actor FOREIGN KEY (actor_id) REFERENCES usuarios (id) ON DELETE RESTRICT,
    CONSTRAINT ck_movimientos_entidad CHECK (entidad IN ('Usuario', 'Equipo', 'Prestamo')),
    CONSTRAINT ck_movimientos_accion CHECK (btrim(accion) <> '')
);

-- Índices de consulta (listados con búsqueda y paginación, S-17).
CREATE INDEX IF NOT EXISTS ix_prestamos_usuario_fecha ON prestamos (usuario_id, fecha_prestamo DESC);
CREATE INDEX IF NOT EXISTS ix_prestamos_equipo ON prestamos (equipo_id);
CREATE INDEX IF NOT EXISTS ix_prestamos_estado ON prestamos (estado);
CREATE INDEX IF NOT EXISTS ix_equipos_estado_categoria ON equipos (estado, categoria);
CREATE INDEX IF NOT EXISTS ix_usuarios_rol_estado ON usuarios (rol, estado);
CREATE INDEX IF NOT EXISTS ix_movimientos_fecha ON movimientos (fecha_hora DESC);
CREATE INDEX IF NOT EXISTS ix_movimientos_entidad ON movimientos (entidad, entidad_id);

-- Fase 6: índices de los listados (S-17), solo los que la medición justifica (ver mediciones/explain: con 20 000 equipos,
-- 5 000 usuarios, 60 000 préstamos y 120 000 movimientos cada uno redujo el tiempo de su consulta):
--  · RF-12, préstamos activos «los que vencen antes primero»: índice parcial, solo filas Activo;
--  · RF-11, historial de préstamos del más reciente al más antiguo: B-tree por fecha (desempate por id);
--  · RF-17, movimientos de un actor, del más reciente al más antiguo.
-- No se crearon índices trigram para la búsqueda ILIKE '%texto%': a este volumen el planificador no los eligió y la
-- búsqueda tarda unos 7 ms; se reevalúa si el inventario crece unas 50 veces.
CREATE INDEX IF NOT EXISTS ix_prestamos_fecha_prestamo ON prestamos (fecha_prestamo DESC, id);
CREATE INDEX IF NOT EXISTS ix_prestamos_activos_vencimiento ON prestamos (fecha_devolucion, id) WHERE estado = 'Activo';
CREATE INDEX IF NOT EXISTS ix_movimientos_actor_fecha ON movimientos (actor_id, fecha_hora DESC);
