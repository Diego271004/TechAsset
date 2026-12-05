# Validaciones por campo

Cada dato se valida en tres capas con la **misma regla y el mismo mensaje**:

- **Frontend:** [`validators.js`](../frontend/src/utils/validators.js) avisa al salir del campo y al enviar.
- **API:** los validadores de `TechAsset.Application/Validators` responden 400 con el error en su campo.
- **Base de datos:** las restricciones de [`03_crear_tablas.sql`](../database/03_crear_tablas.sql) protegen los datos aunque alguien salte la API.

Los mensajes están en [`MensajesValidacion.cs`](../backend/TechAsset.Domain/Common/MensajesValidacion.cs) y su espejo [`messages.js`](../frontend/src/constants/messages.js). Una prueba (`messages.test.js`) falla si un texto difiere entre los dos.

Columna **BD:** tipo de la columna y restricción `CHECK` o `UNIQUE` que aplica, o «—» si solo valida la aplicación.

## Inicio de sesión

| Campo | Obligatorio | Formato y límites | Frontend | API | BD |
|---|---|---|---|---|---|
| Correo | Sí | Se recorta y pasa a minúsculas; `nombre@dominio.ext`; dominio `@innovatech.com.pe`; máx. 150 | `validarCorreo` | `ReglasCorreo` | `varchar(150)`, `ck_usuarios_correo_normalizado`, `ck_usuarios_correo_formato` |
| Contraseña | Sí | Máx. 128. No se revela ninguna regla de complejidad | `validarContrasenaLogin` | `LoginRequestValidator` | Solo hash BCrypt (`ck_usuarios_hash_bcrypt`) |

## Usuario (crear y editar)

| Campo | Obligatorio | Formato y límites | Frontend | API | BD |
|---|---|---|---|---|---|
| Nombres | Sí | Empieza con letra; solo letras (con tildes y ñ), espacios, apóstrofo, punto y guion; máx. 100. Rechaza «12345», «!!!», «Ana2» | `validarNombres` | `ReglasDeUsuario` + `FormatosDeTexto.EsNombrePropio` | `varchar(100)`, `ck_usuarios_nombres` (no vacío) |
| Apellidos | Sí | Igual que nombres; máx. 100 | `validarApellidos` | Igual | `varchar(100)`, `ck_usuarios_nombres` |
| Área | Sí | Debe contener al menos una letra; máx. 100 | `validarArea` | `FormatosDeTexto.TieneLetra` | `varchar(100)`, `ck_usuarios_nombres` |
| Correo | Sí (solo al crear) | Igual que en el inicio de sesión; único (RN-08) | `validarCorreo` | `ReglasCorreo` + consulta de duplicado | `uq_usuarios_correo` |
| Rol | Sí | Administrador, ResponsableTecnologia o Colaborador | `validarRol` | `ValorDeLista` | `ck_usuarios_rol` |
| Contraseña inicial | Sí (solo al crear) | De 8 a 72 caracteres, con al menos una letra y un número | `validarContrasenaInicial` | `CrearUsuarioValidator` | Se guarda solo el hash |

## Equipo (registrar y editar)

| Campo | Obligatorio | Formato y límites | Frontend | API | BD |
|---|---|---|---|---|---|
| Código patrimonial | Sí (solo al registrar) | Se recorta y pasa a mayúsculas. Empieza con letra o número, sigue con letras, números, `.` `_` `/` `-`. Máx. 50. Único (RN-07) | `validarCodigoPatrimonial` | `CodigoPatrimonial` (Domain) | `varchar(50)`, `uq_equipos_codigo`, `ck_equipos_codigo_normalizado`, `ck_equipos_codigo_patron` |
| Nombre | Sí | Debe contener una letra o un número; máx. 100 | `validarNombreEquipo` | `FormatosDeTexto.TieneLetraONumero` | `varchar(100)`, `ck_equipos_textos` |
| Categoría | Sí | Una de la lista de categorías | `validarCategoria` | `ValorDeLista` | `ck_equipos_categoria` |
| Marca | Sí | Debe contener una letra o un número; máx. 50 | `validarMarca` | `FormatosDeTexto.TieneLetraONumero` | `varchar(50)`, `ck_equipos_textos` |

## Préstamo (solicitar y registrar directo)

| Campo | Obligatorio | Formato y límites | Frontend | API | BD |
|---|---|---|---|---|---|
| Equipo | Sí | Un equipo existente y Disponible (RN-01 a RN-03) | `validarPrestamo` | `ReglasDePrestamo` + servicio | `ux_prestamos_equipo_activo` y triggers RN-02, RN-03 |
| Colaborador | Sí (solo registro directo) | Un usuario habilitado | `validarPrestamoDirecto` | `RegistrarPrestamoDirectoValidator` | FK a `usuarios` |
| Fecha de préstamo | Sí | `dd/mm/aaaa`; desde hoy (fecha de Lima) | `validarFechaPrestamo` | `ReglasDePrestamo` | `date NOT NULL` |
| Fecha de devolución prevista | Sí | Posterior a la fecha de préstamo (RN-04) | `validarFechaDevolucion` | `ReglasDePrestamo` | `ck_prestamos_rn04_devolucion_posterior` |

## Devolución y rechazo

| Campo | Obligatorio | Formato y límites | Frontend | API | BD |
|---|---|---|---|---|---|
| Fecha de devolución real | Sí | No futura y no anterior a la fecha de préstamo | `validarDevolucion` | `DevolverPrestamoValidator` (vacía o futura) + servicio (RN-04) | `ck_prestamos_devolucion_real`, `ck_prestamos_devuelto_con_fecha_real` |
| Observaciones de la devolución | Sí (RN-10) | No vacías; máx. 500 | `validarDevolucion` | `DevolverPrestamoValidator` | `ck_prestamos_rn10_observacion_al_devolver`, `ck_prestamos_observacion_longitud` |
| Motivo del rechazo | No | Máx. 500 | `validarRechazo` | `RechazarPrestamoValidator` | `ck_prestamos_observacion_longitud` |

## Filtros de consulta

| Filtro | Regla |
|---|---|
| Desde / Hasta (préstamos y movimientos) | «Desde» no puede ser posterior a «Hasta» (`Orden.ValidarRango`). Los días se cuentan en hora de Lima (`RelojLima.InicioDelDia`), igual que en pantalla. «Hasta» = 31/12/9999 no limita nada y ya no provoca un error 500 |

## Decisiones

- **Correo de 150 caracteres.** El caso define la columna como `VARCHAR(150)`, así que la API y el frontend usan el mismo límite. Una prueba (`validatorsEntrada.test.js`) compara las tres cifras.
- **Fecha real obligatoria.** Antes, la API ponía la fecha de hoy si la fecha real faltaba, mientras que el formulario la exigía. Ahora las dos capas la exigen.
- **Préstamos por área.** El reporte agrupa por el área **actual** de quien recibió el equipo (supuesto S-11 de [01-analisis.md](01-analisis.md)), y la pantalla lo dice así. Guardar el área en cada préstamo sería otra decisión: cambia el modelo del caso.
