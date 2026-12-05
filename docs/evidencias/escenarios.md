# Informe de los 7 escenarios del caso

Generado el 2026-11-21T00:42:33.359Z por `tools/e2e/escenarios.mjs` (API, base y navegador reales; sin interceptar ninguna ruta).

| # | Escenario | Pasos comprobados | Resultado esperado | Resultado obtenido | Prueba que lo cubre | Captura |
|---|---|---:|---|---|---|---|
| 1 | Registrar un usuario | 21 | El Administrador registra un usuario con nombres, apellidos, correo institucional, área, rol y contraseña inicial; los campos vacíos y el correo de otro dominio se rechazan junto al campo; un correo repetido da 409 (RN-08); el usuario aparece en el listado y puede iniciar sesión. | **CUMPLE**: 21 OK, 0 fallos | FlujosDelCasoTests.Escenario1_*; UsuarioServiceTests; UsuarioFormPage.test; UsuariosPage.test | [capturas/1-*](capturas) (9 archivos) |
| 2 | Registrar un equipo | 18 | El Responsable registra un equipo con código patrimonial, nombre, categoría y marca; queda Disponible; un código repetido da 409 (RN-07) junto al campo; el equipo aparece en el inventario. | **CUMPLE**: 18 OK, 0 fallos | FlujosDelCasoTests.Escenario2_*; EquipoServiceTests; EquipoFormPage.test; EquiposPage.test | [capturas/2-*](capturas) (8 archivos) |
| 3 | Registrar un préstamo | 18 | El Colaborador solicita un equipo Disponible; el Responsable lo aprueba (queda Activo y el equipo Prestado) o lo registra directo (S-31); un equipo ya prestado, en mantenimiento o dado de baja no se puede elegir (RN-01 a RN-03) y la devolución debe ser posterior (RN-04). | **CUMPLE**: 18 OK, 0 fallos | FlujosDelCasoTests.Escenarios_3_y_4_*; PrestamoServiceTests; FlujoDePrestamoBdTests; PrestamoFormPage.test; PrestamosPage.test | [capturas/3-*](capturas) (8 archivos) |
| 4 | Registrar una devolución | 11 | El Responsable registra la devolución de un préstamo Activo con observaciones obligatorias (RN-10); el préstamo pasa a Devuelto y el equipo vuelve a Disponible; el historial lo muestra. | **CUMPLE**: 11 OK, 0 fallos | FlujosDelCasoTests.Escenarios_3_y_4_*; PrestamoServiceTests (Devolver_*); DevolucionPage.test | [capturas/4-*](capturas) (5 archivos) |
| 5 | Consultar el inventario | 31 | Cualquier rol consulta el inventario con búsqueda, filtros combinables (estado, categoría, marca), orden y paginación en el servidor; el total, los chips y la URL reflejan la vista; el Colaborador solo lee. | **CUMPLE**: 31 OK, 0 fallos | FlujosDelCasoTests.Escenario5_*, Escenario5b_*; ListadosOrdenadosTests; Listados.salida.test | [capturas/5-*](capturas) (5 archivos) |
| 6 | Consultar préstamos (historial y activos) | 17 | El Responsable ve los préstamos activos por vencimiento con los vencidos marcados con texto, y el historial con texto y rango de fechas; el Colaborador solo ve los suyos. | **CUMPLE**: 17 OK, 0 fallos | FlujosDelCasoTests.Escenario6_*; ListadosOrdenadosTests.Prestamos_*; PrestamosPage.test | [capturas/6-*](capturas) (4 archivos) |
| 7 | Dashboard, reportes y movimientos | 35 | El Administrador ve los seis indicadores y los gráficos (con tabla alternativa) con las cifras de la API (S-20); exporta CSV con BOM y sin inyección de fórmulas; imprime; consulta los movimientos; el Responsable no ve movimientos. | **CUMPLE**: 35 OK, 0 fallos | FlujosDelCasoTests.Escenario7_*; ConsultasDeReportesTests; DashboardYReportes.test; csv.test | [capturas/7-*](capturas) (6 archivos) |

Errores de consola del navegador: cero errores de consola en todos los recorridos (0) · cero errores de consola en todos los recorridos (0).

Códigos de salida de los guiones: {"entrada-datos.mjs":0,"salida-datos.mjs":0}.

## Pasos por escenario

### 1. Registrar un usuario: CUMPLE

- OK: 1-usuario-formulario-vacio-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: vacío: error junto a «Nombres»
- OK: vacío: error junto a la contraseña
- OK: vacío: el foco va al primer campo con error
- OK: 1-usuario-errores-de-validacion-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: correo de otro dominio: el mismo mensaje del backend
- OK: 1-usuario-formulario-lleno-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: el formulario avisa que todos los campos son obligatorios
- OK: 1-usuario-salir-sin-guardar-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: con cambios, «Volver» pregunta y «Seguir editando» conserva lo escrito
- OK: éxito: vuelve a /usuarios con el aviso «Usuario registrado.»
- OK: 1-usuario-en-el-listado-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: la API lo devuelve con el correo normalizado (e2e.mwpooivd@innovatech.com.pe)
- OK: la API nunca devuelve el hash de la contraseña
- OK: correo repetido (409, RN-08): error junto al campo y con el foco
- OK: 1-usuario-correo-repetido-409-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: 1-usuario-modal-deshabilitar-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: deshabilitar: la API confirma que el usuario quedó deshabilitado
- OK: el Administrador no puede deshabilitar su propia cuenta (no hay botón)
- OK: 1-usuario-formulario-375.png sin scroll horizontal (375px de contenido en 375px visibles)
- OK: 1-usuario-formulario-oscuro-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)


### 2. Registrar un equipo: CUMPLE

- OK: el formato y un ejemplo del código están visibles junto al campo
- OK: la ayuda ilustrada del código está junto al campo
- OK: 2-equipo-formulario-vacio-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: vacío: error junto al código
- OK: vacío: el foco va al código
- OK: 2-equipo-errores-de-validacion-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: código con espacios: el mismo mensaje del backend
- OK: éxito: vuelve a /equipos con el aviso «Equipo registrado.»
- OK: 2-equipo-en-el-inventario-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: la API lo guarda con el código en mayúsculas y estado Disponible
- OK: código repetido (409, RN-07): error junto al campo y con el foco
- OK: 2-equipo-codigo-repetido-409-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: un equipo Prestado no ofrece cambios de estado y explica por qué
- OK: 2-equipo-modal-prestado-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: 2-equipo-modal-cambiar-estado-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: cambiar estado: la API confirma Mantenimiento
- OK: 2-equipo-formulario-375.png sin scroll horizontal (375px de contenido en 375px visibles)
- OK: 2-equipo-formulario-oscuro-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)


### 3. Registrar un préstamo: CUMPLE

- OK: el selector solo permite elegir los equipos Disponibles
- OK: los equipos Prestado, en Mantenimiento y de Baja explican por qué no se pueden elegir
- OK: 3-prestamo-selector-de-equipo-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: vacío: pide elegir un equipo
- OK: vacío: pide la fecha de devolución
- OK: RN-04: devolución el mismo día → mensaje del backend junto al campo
- OK: 3-prestamo-rn04-en-el-cliente-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: éxito: la solicitud queda registrada y vuelve a «Mis préstamos»
- OK: 3-prestamo-mis-prestamos-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: la API la guarda Pendiente, a nombre del colaborador
- OK: 3-prestamo-bandeja-de-pendientes-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: 3-prestamo-modal-aprobar-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: aprobar: la API lo deja Activo con el Responsable como aprobador
- OK: aprobar: el equipo queda Prestado
- OK: 3-prestamo-registro-directo-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: registro directo (S-31): queda Activo y aprobado por el propio Responsable
- OK: 3-prestamo-solicitud-375.png sin scroll horizontal (375px de contenido en 375px visibles)
- OK: 3-prestamo-solicitud-oscuro-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)


### 4. Registrar una devolución: CUMPLE

- OK: 4-devolucion-formulario-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: RN-10: sin observaciones, error junto al campo
- OK: RN-10: el foco va a las observaciones
- OK: 4-devolucion-sin-observaciones-rn10-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: RN-10: el préstamo sigue Activo (no se envió nada)
- OK: la API deja el préstamo Devuelto con sus observaciones
- OK: el equipo vuelve a estar Disponible
- OK: 4-devolucion-en-el-historial-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: el historial de movimientos registró cada paso (Equipo:Liberar, Prestamo:Devolver, Equipo:Prestar, Prestamo:Aprobar, Prestamo:Solicitar, Equipo:CambiarEstado, Equipo:Registrar)
- OK: 4-devolucion-formulario-375.png sin scroll horizontal (375px de contenido en 375px visibles)
- OK: 4-devolucion-formulario-oscuro-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)


### 5. Consultar el inventario: CUMPLE

- OK: el inventario muestra el total de la API (31 equipos)
- OK: inventario: ninguna palabra de las tablas se parte a mitad
- OK: 5-inventario-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: la primera página trae 10 filas (tamaño 10)
- OK: aria-sort ascendente tras pulsar el encabezado
- OK: la primera fila es la que la API da primero al ordenar por nombre
- OK: aria-sort descendente en la segunda pulsación
- OK: el filtro de estado queda en la URL
- OK: el filtro activo aparece como chip
- OK: estado + categoría combinados: 2 resultados, igual que la API
- OK: 5-inventario-filtrado-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: el enlace compartido reproduce el filtro de estado
- OK: el enlace compartido reproduce el filtro de categoría
- OK: «Quitar todos los filtros» deja la URL limpia
- OK: marca «dell»: 5 resultados, igual que la API
- OK: texto «latitude» (código o nombre): 1 resultados, igual que la API
- OK: sin resultados ofrece «Limpiar filtros»
- OK: 5-inventario-sin-resultados-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: la página 2 de la URL trae las filas de la página 2 de la API
- OK: Tab desde la búsqueda llega al filtro de estado
- OK: elegir el estado con el teclado cambia el filtro y la URL
- OK: Tab llega al filtro de categoría
- OK: Tab llega al filtro de marca
- OK: el siguiente Tab llega a un chip o a un encabezado ordenable (Quitar el filtro Búsqueda)
- OK: Enter en un encabezado ordena por esa columna
- OK: Enter en un chip quita el filtro
- OK: en 375 px el orden se elige en «Ordenar por»
- OK: 375 px sin scroll horizontal en el inventario
- OK: 5-inventario-375.png sin scroll horizontal (375px de contenido en 375px visibles)
- OK: 5-inventario-oscuro-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: el Colaborador consulta el inventario sin columna de acciones


### 6. Consultar préstamos (historial y activos): CUMPLE

- OK: préstamos activos: 7, igual que la API
- OK: los vencidos se destacan con el texto «Vencido» (2 en la página; la API tiene 2)
- OK: los activos salen por vencimiento: primero el que vence antes, como en la API
- OK: prestamos-activos: ninguna palabra de las tablas se parte a mitad
- OK: 6-prestamos-activos-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: historial completo: 31 préstamos, igual que la API
- OK: búsqueda «torres» (equipo o persona): 7 préstamos, igual que la API
- OK: rango de fechas 01/11 a 30/11: 18 préstamos, igual que la API
- OK: las fechas viajan como ISO en la URL
- OK: 6-prestamos-historial-filtrado-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: una fecha que no existe se dice junto al campo
- OK: la API solo devuelve préstamos del Colaborador
- OK: aunque pida los de otra persona, el Colaborador solo recibe los suyos
- OK: «Mis préstamos» no muestra la columna de persona
- OK: 6-prestamos-colaborador-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: 375 px sin scroll horizontal en préstamos
- OK: 6-prestamos-activos-375.png sin scroll horizontal (375px de contenido en 375px visibles)


### 7. Dashboard, reportes y movimientos: CUMPLE

- OK: indicador «Total de equipos»: 31, igual que la API
- OK: indicador «Equipos disponibles»: 18, igual que la API
- OK: indicador «Equipos prestados»: 7, igual que la API
- OK: indicador «Equipos en mantenimiento»: 3, igual que la API
- OK: indicador «Total de préstamos»: 24, igual que la API
- OK: indicador «Área con mayor uso»: Finanzas, igual que la API
- OK: gráfico por estado: Disponible = 18
- OK: gráfico por estado: Prestado = 7
- OK: gráfico por estado: Mantenimiento = 3
- OK: gráfico por estado: Baja = 3
- OK: préstamos por área (S-20): Finanzas = 6, igual que la API
- OK: 7-dashboard-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: cada gráfico tiene su tabla alternativa
- OK: 7-dashboard-tabla-alternativa-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: 375 px sin scroll horizontal en el dashboard
- OK: 7-dashboard-375.png sin scroll horizontal (375px de contenido en 375px visibles)
- OK: 7-dashboard-oscuro-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: equipo de prueba con nombre «=1+1» creado para comprobar el escape de fórmulas
- OK: reporte «Equipos disponibles»: 19 filas, igual que la API
- OK: el CSV empieza con la marca BOM de UTF-8 (EF BB BF)
- OK: el CSV lleva el encabezado con acentos
- OK: el CSV tiene 19 filas de datos, igual que la API (19)
- OK: una celda que empieza con «=» se exporta como «'=1+1» (sin inyección de fórmulas)
- OK: ninguna celda del CSV empieza con = + - @
- OK: el Administrador tiene el reporte de movimientos históricos
- OK: 7-reporte-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: al imprimir se oculta el menú lateral
- OK: al imprimir se ocultan los botones
- OK: al imprimir aparece quién y cuándo generó el reporte
- OK: vista imprimible: PDF generado con la regla de impresión
- OK: movimientos: 13, igual que la API
- OK: filtro por entidad «Préstamo»: 4, igual que la API
- OK: 7-movimientos-1280.png sin scroll horizontal (1280px de contenido en 1280px visibles)
- OK: el Responsable que abre /movimientos recibe la pantalla de sin permiso
- OK: el menú del Responsable no ofrece «Movimientos»

