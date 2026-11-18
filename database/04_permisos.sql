-- Propósito: dar al rol de la aplicación solo lo que la API necesita (mínimo privilegio).
--   usuarios, equipos, prestamos: SELECT, INSERT, UPDATE. Ninguno tiene DELETE: no existen las acciones «eliminar»
--     (S-08); RN-06 queda protegida además por las claves foráneas.
--   movimientos: SELECT, INSERT. Sin UPDATE ni DELETE: el historial no se altera desde la aplicación (D-04).
--   Sin DDL (no crea, altera ni borra objetos), sin TRUNCATE, sin REFERENCES ni TRIGGER.
-- Los Id son UUID, así que no hay secuencias que conceder.
-- Se ejecuta desde la base: TechAssetDB (usuario postgres). Es idempotente.
-- Comando:
--   psql -h localhost -p 5432 -U postgres -d TechAssetDB -v ON_ERROR_STOP=1 -f database/04_permisos.sql

-- Los scripts están en UTF-8: se fija la codificación del cliente para que psql no use la de la consola (en Windows,
-- sin esto, "á" se guardaba como "Ã¡").
\encoding UTF8

REVOKE CONNECT ON DATABASE "TechAssetDB" FROM PUBLIC;
GRANT CONNECT ON DATABASE "TechAssetDB" TO techasset_app;

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM techasset_app;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE ALL ON SCHEMA public FROM techasset_app;

GRANT USAGE ON SCHEMA public TO techasset_app;
GRANT SELECT, INSERT, UPDATE ON usuarios, equipos, prestamos TO techasset_app;
GRANT SELECT, INSERT ON movimientos TO techasset_app;
