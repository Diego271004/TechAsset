-- Propósito: crear la base TechAssetDB con codificación UTF8 (si no existe).
-- Se ejecuta desde la base: postgres (usuario postgres). Es idempotente.
-- Comando:
--   psql -h localhost -p 5432 -U postgres -d postgres -v ON_ERROR_STOP=1 -f database/01_crear_bd.sql

-- Los scripts están en UTF-8: se fija la codificación del cliente para que psql no use la de la consola (en Windows,
-- sin esto, "á" se guardaba como "Ã¡").
\encoding UTF8

SELECT 'CREATE DATABASE "TechAssetDB" WITH ENCODING = ''UTF8'' TEMPLATE = template0'
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'TechAssetDB')
\gexec
