-- Propósito: cargar datos de prueba para las demostraciones y las fases de salida de datos:
--   12 usuarios (3 Administrador, 3 ResponsableTecnologia, 5 Colaborador y 1 Colaborador deshabilitado),
--   30 equipos de las 7 categorías en los 4 estados, y 29 préstamos en los 4 estados (6 Activo, 4 Pendiente, 3 Rechazado y 16 Devuelto).
-- Las fechas de los préstamos son relativas a la fecha actual (current_date), así que siempre hay Activo vencidos.
-- La clave de todos los usuarios de prueba llega como variable de psql (password_prueba) y se guarda como hash BCrypt
-- ($2a$, compatible con BCrypt.Net). El valor de prueba está documentado solo en el README.
-- Se ejecuta desde la base: TechAssetDB (usuario postgres). Es idempotente (no duplica filas).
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

-- Usuarios -------------------------------------------------------------------------------------
INSERT INTO usuarios (nombres, apellidos, correo, area, estado, rol, contrasena_hash)
SELECT v.nombres, v.apellidos, v.correo, v.area, v.estado, v.rol, crypt(:'password_prueba', gen_salt('bf', 11))
FROM (VALUES
    ('Carla',   'Rojas Medina',     'carla.rojas@innovatech.com.pe',     'Gerencia General',    true,  'Administrador'),
    ('Jorge',   'Paredes Lima',     'jorge.paredes@innovatech.com.pe',   'Administración',      true,  'Administrador'),
    ('Lucía',   'Mendoza Ríos',     'lucia.mendoza@innovatech.com.pe',   'Gerencia General',    true,  'Administrador'),
    ('Mario',   'Huamán Soto',      'mario.huaman@innovatech.com.pe',    'Tecnología',          true,  'ResponsableTecnologia'),
    ('Sofía',   'Quispe Vargas',    'sofia.quispe@innovatech.com.pe',    'Tecnología',          true,  'ResponsableTecnologia'),
    ('Renzo',   'Vega Castro',      'renzo.vega@innovatech.com.pe',      'Tecnología',          true,  'ResponsableTecnologia'),
    ('Ana',     'Torres Quiroz',    'ana.torres@innovatech.com.pe',      'Finanzas',            true,  'Colaborador'),
    ('Luis',    'Campos Paz',       'luis.campos@innovatech.com.pe',     'Ventas',              true,  'Colaborador'),
    ('Rosa',    'Flores Aguirre',   'rosa.flores@innovatech.com.pe',     'Recursos Humanos',    true,  'Colaborador'),
    ('Pedro',   'Ramos Vidal',      'pedro.ramos@innovatech.com.pe',     'Logística',           true,  'Colaborador'),
    ('Elena',   'Castillo Navarro', 'elena.castillo@innovatech.com.pe',  'Marketing',           true,  'Colaborador'),
    ('Miguel',  'Soto Barrios',     'miguel.soto@innovatech.com.pe',     'Operaciones',         false, 'Colaborador')
) AS v (nombres, apellidos, correo, area, estado, rol)
ON CONFLICT (correo) DO NOTHING;

-- Equipos --------------------------------------------------------------------------------------
-- Estados: 18 Disponible, 6 Prestado (uno por cada préstamo Activo), 3 Mantenimiento y 3 Baja.
INSERT INTO equipos (codigo_patrimonial, nombre, categoria, marca, estado)
VALUES
    ('INV-0001', 'Laptop Latitude 5440',        'Laptops',           'Dell',     'Disponible'),
    ('INV-0002', 'Laptop ThinkPad E14',         'Laptops',           'Lenovo',   'Prestado'),
    ('INV-0003', 'Laptop EliteBook 840',        'Laptops',           'HP',       'Prestado'),
    ('INV-0004', 'Laptop MacBook Air M2',       'Laptops',           'Apple',    'Disponible'),
    ('INV-0005', 'Laptop ThinkPad L14',         'Laptops',           'Lenovo',   'Mantenimiento'),
    ('INV-0006', 'Laptop Inspiron 15',          'Laptops',           'Dell',     'Baja'),
    ('INV-0007', 'PC OptiPlex 7010',            'PCs de escritorio', 'Dell',     'Disponible'),
    ('INV-0008', 'PC ProDesk 400 G9',           'PCs de escritorio', 'HP',       'Prestado'),
    ('INV-0009', 'PC ThinkCentre M70',          'PCs de escritorio', 'Lenovo',   'Disponible'),
    ('INV-0010', 'PC Veriton X2680',            'PCs de escritorio', 'Acer',     'Baja'),
    ('INV-0011', 'Monitor UltraSharp P2422H',   'Monitores',         'Dell',     'Disponible'),
    ('INV-0012', 'Monitor E24 G5',              'Monitores',         'HP',       'Disponible'),
    ('INV-0013', 'Monitor ThinkVision T24',     'Monitores',         'Lenovo',   'Prestado'),
    ('INV-0014', 'Monitor VA2406',              'Monitores',         'ViewSonic','Disponible'),
    ('INV-0015', 'Monitor Smart S24',           'Monitores',         'Samsung',  'Mantenimiento'),
    ('INV-0016', 'Impresora LaserJet Pro M404', 'Impresoras',        'HP',       'Disponible'),
    ('INV-0017', 'Impresora EcoTank L3250',     'Impresoras',        'Epson',    'Disponible'),
    ('INV-0018', 'Impresora MFC-L2750DW',       'Impresoras',        'Brother',  'Mantenimiento'),
    ('INV-0019', 'Impresora Pixma G3110',       'Impresoras',        'Canon',    'Baja'),
    ('INV-0020', 'Tablet Galaxy Tab A9',        'Tablets',           'Samsung',  'Disponible'),
    ('INV-0021', 'iPad 10.ª generación',        'Tablets',           'Apple',    'Prestado'),
    ('INV-0022', 'Tablet Tab M10',              'Tablets',           'Lenovo',   'Disponible'),
    ('INV-0023', 'Tablet Galaxy Tab S9',        'Tablets',           'Samsung',  'Disponible'),
    ('INV-0024', 'Proyector PowerLite E20',     'Proyectores',       'Epson',    'Disponible'),
    ('INV-0025', 'Proyector VPL-EX575',         'Proyectores',       'Sony',     'Prestado'),
    ('INV-0026', 'Proyector MS560',             'Proyectores',       'BenQ',     'Disponible'),
    ('INV-0027', 'Proyector PA503S',            'Proyectores',       'ViewSonic','Disponible'),
    ('INV-0028', 'Router RB4011',               'Equipos de red',    'MikroTik', 'Disponible'),
    ('INV-0029', 'Switch Catalyst 2960',        'Equipos de red',    'Cisco',    'Disponible'),
    ('INV-0030', 'Switch TL-SG1024',            'Equipos de red',    'TP-Link',  'Disponible')
ON CONFLICT (codigo_patrimonial) DO NOTHING;

-- Préstamos ------------------------------------------------------------------------------------
-- Columnas de la lista: código del equipo, correo del colaborador, correo de quien decidió (NULL si Pendiente),
-- día de préstamo, día de devolución prevista y día de devolución real (desplazamientos desde hoy), estado, observación.
INSERT INTO prestamos (equipo_id, usuario_id, aprobado_por, fecha_prestamo, fecha_devolucion, fecha_devolucion_real,
                       estado, observacion)
SELECT e.id, u.id, a.id,
       current_date + v.d_prestamo, current_date + v.d_prevista,
       CASE WHEN v.d_real IS NULL THEN NULL ELSE current_date + v.d_real END,
       v.estado, v.observacion
FROM (VALUES
    -- Activo (6): dos vencidos (INV-0002 y INV-0008), el resto vigentes. Cada uno deja su equipo en Prestado.
    ('INV-0002', 'luis.campos@innovatech.com.pe',    'mario.huaman@innovatech.com.pe',  -20,  -6, NULL::int, 'Activo',    NULL),
    ('INV-0003', 'rosa.flores@innovatech.com.pe',    'sofia.quispe@innovatech.com.pe',  -10,   4, NULL,      'Activo',    NULL),
    ('INV-0008', 'pedro.ramos@innovatech.com.pe',    'mario.huaman@innovatech.com.pe',  -15,  -1, NULL,      'Activo',    NULL),
    ('INV-0013', 'elena.castillo@innovatech.com.pe', 'renzo.vega@innovatech.com.pe',     -5,   9, NULL,      'Activo',    NULL),
    ('INV-0021', 'ana.torres@innovatech.com.pe',     'sofia.quispe@innovatech.com.pe',   -3,   4, NULL,      'Activo',    NULL),
    ('INV-0025', 'luis.campos@innovatech.com.pe',    'mario.huaman@innovatech.com.pe',   -2,   1, NULL,      'Activo',    NULL),
    -- Pendiente (4): dos solicitudes para el mismo equipo (INV-0001) y una sobre un equipo ya prestado (INV-0003).
    ('INV-0001', 'pedro.ramos@innovatech.com.pe',    NULL,                                0,   7, NULL,      'Pendiente', NULL),
    ('INV-0001', 'elena.castillo@innovatech.com.pe', NULL,                                1,   8, NULL,      'Pendiente', NULL),
    ('INV-0003', 'ana.torres@innovatech.com.pe',     NULL,                                0,   5, NULL,      'Pendiente', NULL),
    ('INV-0024', 'luis.campos@innovatech.com.pe',    NULL,                                2,   6, NULL,      'Pendiente', NULL),
    -- Rechazado (3): la observación guarda el motivo.
    ('INV-0007', 'rosa.flores@innovatech.com.pe',    'renzo.vega@innovatech.com.pe',     -7,  -2, NULL,      'Rechazado', 'Rechazado: el equipo se asigna al área de Finanzas esta semana.'),
    ('INV-0005', 'pedro.ramos@innovatech.com.pe',    'sofia.quispe@innovatech.com.pe',   -4,   3, NULL,      'Rechazado', 'Rechazado: el equipo está en mantenimiento.'),
    ('INV-0020', 'luis.campos@innovatech.com.pe',    'mario.huaman@innovatech.com.pe',  -16, -10, NULL,      'Rechazado', 'Rechazado: la solicitud no indica para qué se usará el equipo.'),
    -- Devuelto (16): fechas variadas; algunos con retraso, otros antes de lo previsto, uno el mismo día del préstamo.
    ('INV-0001', 'ana.torres@innovatech.com.pe',     'mario.huaman@innovatech.com.pe',  -85, -70, -71,      'Devuelto',  'Devuelto en buen estado, con cargador.'),
    ('INV-0001', 'luis.campos@innovatech.com.pe',    'sofia.quispe@innovatech.com.pe',  -60, -50, -48,      'Devuelto',  'Devuelto con dos días de retraso; sin daños.'),
    ('INV-0001', 'rosa.flores@innovatech.com.pe',    'mario.huaman@innovatech.com.pe',  -35, -25, -26,      'Devuelto',  'Funciona bien; se formateó antes de devolver.'),
    ('INV-0004', 'pedro.ramos@innovatech.com.pe',    'sofia.quispe@innovatech.com.pe',  -75, -60, -60,      'Devuelto',  'Sin novedades.'),
    ('INV-0004', 'elena.castillo@innovatech.com.pe', 'mario.huaman@innovatech.com.pe',  -30, -20, -19,      'Devuelto',  'Devuelto con un rayón leve en la tapa.'),
    ('INV-0007', 'ana.torres@innovatech.com.pe',     'renzo.vega@innovatech.com.pe',    -55, -45, -46,      'Devuelto',  'Sin novedades.'),
    ('INV-0007', 'luis.campos@innovatech.com.pe',    'mario.huaman@innovatech.com.pe',  -22, -14, -14,      'Devuelto',  'Entregado con el cable de poder.'),
    ('INV-0011', 'rosa.flores@innovatech.com.pe',    'sofia.quispe@innovatech.com.pe',  -40, -33, -35,      'Devuelto',  'Pantalla sin marcas.'),
    ('INV-0016', 'pedro.ramos@innovatech.com.pe',    'mario.huaman@innovatech.com.pe',  -18, -11, -10,      'Devuelto',  'Se cambió el tóner antes de devolver.'),
    ('INV-0020', 'elena.castillo@innovatech.com.pe', 'sofia.quispe@innovatech.com.pe',  -28, -21, -21,      'Devuelto',  'Funciona; batería al 80 %.'),
    ('INV-0024', 'ana.torres@innovatech.com.pe',     'renzo.vega@innovatech.com.pe',     -9,  -5,  -4,      'Devuelto',  'Devuelto con un día de retraso.'),
    ('INV-0002', 'luis.campos@innovatech.com.pe',    'mario.huaman@innovatech.com.pe',  -50, -40, -41,      'Devuelto',  'Sin novedades.'),
    ('INV-0006', 'rosa.flores@innovatech.com.pe',    'sofia.quispe@innovatech.com.pe',  -95, -80, -81,      'Devuelto',  'Equipo con desgaste; se recomienda dar de baja.'),
    ('INV-0012', 'pedro.ramos@innovatech.com.pe',    'mario.huaman@innovatech.com.pe',  -12,  -6,  -6,      'Devuelto',  'Sin novedades.'),
    ('INV-0026', 'elena.castillo@innovatech.com.pe', 'renzo.vega@innovatech.com.pe',     -8,  -3,  -8,      'Devuelto',  'Se usó solo una mañana; devuelto el mismo día.'),
    ('INV-0009', 'miguel.soto@innovatech.com.pe',    'sofia.quispe@innovatech.com.pe',  -70, -62, -62,      'Devuelto',  'Devuelto antes de que se deshabilitara su cuenta.')
) AS v (codigo, correo_usuario, correo_aprobador, d_prestamo, d_prevista, d_real, estado, observacion)
JOIN equipos  e ON e.codigo_patrimonial = v.codigo
JOIN usuarios u ON u.correo = v.correo_usuario
LEFT JOIN usuarios a ON a.correo = v.correo_aprobador
WHERE NOT EXISTS (
    SELECT 1 FROM prestamos p
    WHERE p.equipo_id = e.id AND p.usuario_id = u.id AND p.fecha_prestamo = current_date + v.d_prestamo);

COMMIT;
