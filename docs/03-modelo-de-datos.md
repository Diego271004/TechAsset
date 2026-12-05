# Modelo de datos y modelo orientado a objetos

Parte del modelo referencial del caso (sección 8). Lo que el caso no trae y se añadió está marcado con su supuesto (S-nn, ver [`01-analisis.md`](01-analisis.md), sección h) o decisión (D-nn, al final de este documento).

## e) Modelo de datos inicial

### Diagrama entidad-relación

```mermaid
erDiagram
    USUARIO ||--o{ PRESTAMO : "solicita (usuario_id)"
    USUARIO |o--o{ PRESTAMO : "aprueba o rechaza (aprobado_por, auditoria)"
    EQUIPO ||--o{ PRESTAMO : "equipo_id"
    USUARIO ||--o{ MOVIMIENTO : "actor_id"

    USUARIO {
        uuid id PK
        varchar_100 nombres "NOT NULL"
        varchar_100 apellidos "NOT NULL"
        varchar_150 correo UK "RN-08, en minusculas"
        varchar_100 area "NOT NULL"
        boolean estado "true = habilitado"
        varchar_30 rol "S-02, CHECK de 3 valores"
        varchar_100 contrasena_hash "S-02, solo BCrypt"
    }
    EQUIPO {
        uuid id PK
        varchar_50 codigo_patrimonial UK "RN-07, normalizado"
        varchar_100 nombre "NOT NULL"
        varchar_50 categoria "S-14, CHECK de 7 valores"
        varchar_50 marca "NOT NULL"
        varchar_30 estado "Disponible, Prestado, Mantenimiento, Baja"
    }
    PRESTAMO {
        uuid id PK
        uuid usuario_id FK "RN-05, NOT NULL, quien recibe el equipo"
        uuid equipo_id FK "RN-06, ON DELETE RESTRICT"
        uuid aprobado_por FK "S-05, opcional, solo auditoria"
        date fecha_prestamo "NOT NULL"
        date fecha_devolucion "RN-04, prevista, NOT NULL"
        date fecha_devolucion_real "S-06, NULL hasta devolver"
        text observacion "RN-10 al devolver"
        varchar_20 estado "Pendiente, Activo, Devuelto, Rechazado"
        timestamptz creado_en "adicional, orden de solicitudes"
    }
    MOVIMIENTO {
        uuid id PK
        timestamptz fecha_hora "NOT NULL"
        uuid actor_id FK "quien hizo el cambio"
        varchar_20 entidad "Usuario, Equipo, Prestamo"
        uuid entidad_id "NOT NULL"
        varchar_40 accion "NOT NULL"
        varchar_30 estado_anterior "NULL si no aplica"
        varchar_30 estado_nuevo "NULL si no aplica"
        text detalle "S-09"
    }
```

Los campos del caso conservan su nombre y su tipo (Id UUID, VARCHAR(100), VARCHAR(150), VARCHAR(50), VARCHAR(30), DATE, TEXT, BOOLEAN): en préstamo, `usuario_id`, `equipo_id`, `fecha_prestamo`, `fecha_devolucion` (la **prevista**, sujeta a RN-04) y `observacion`. **Columnas adicionales, todas documentadas:** `rol` y `contrasena_hash` en usuarios (S-02); `estado`, `fecha_devolucion_real` (anulable, la devolución efectiva: puede ser anterior a la prevista y nunca anterior a `fecha_prestamo`), `aprobado_por` (opcional, FK a usuarios, solo auditoría de quién aprueba o rechaza, S-05) y `creado_en` en préstamos (S-04, S-06); y la tabla `movimientos` (S-09). El «responsable» de RN-05 es `usuario_id` (S-05, decidido). En la base los nombres van en minúsculas con guion bajo y las tablas en plural (`usuarios`, `equipos`, `prestamos`, `movimientos`).

### Restricciones por tabla (SQL real en `database/03_crear_tablas.sql`; cada una se prueba en `07_pruebas_restricciones.sql`)

| Tabla | Restricción (nombre real) | Regla | Forma | Error al violarla |
|---|---|---|---|---|
| usuarios | `pk_usuarios` con `DEFAULT gen_random_uuid()` | caso: Id UUID | PK | — |
| usuarios | `uq_usuarios_correo` UNIQUE, `ck_usuarios_correo_normalizado` (`correo = lower(btrim(correo))`) y `ck_usuarios_correo_formato` | RN-08 | UNIQUE + CHECK | 23505 · 23514 |
| usuarios | `ck_usuarios_rol` (3 valores) y `ck_usuarios_nombres` (sin textos vacíos) | S-02 | CHECK | 23514 |
| usuarios | `ck_usuarios_hash_bcrypt`: solo un hash BCrypt (`$2a$`, `$2b$`…) | seguridad | CHECK | 23514 |
| equipos | `uq_equipos_codigo` UNIQUE y `ck_equipos_codigo_normalizado` (mayúsculas, no vacío, sin espacios) | RN-07, S-15 | UNIQUE + CHECK | 23505 · 23514 |
| equipos | `ck_equipos_estado` (4 valores) y `ck_equipos_categoria` (7 valores) | S-03, S-14 | CHECK | 23514 |
| prestamos | `fk_prestamos_equipo`, `fk_prestamos_usuario` y `fk_prestamos_aprobado_por`, todas `ON DELETE RESTRICT` | RN-06 | FK | 23001 (restrict) · 23503 al insertar |
| prestamos | `usuario_id` `NOT NULL` + `fk_prestamos_usuario` | **RN-05** (S-05) | NOT NULL + FK | 23502 · 23503 |
| prestamos | **Índice único parcial** `ux_prestamos_equipo_activo` sobre `(equipo_id) WHERE estado = 'Activo'` | **RN-01** | índice | 23505 |
| prestamos | `ck_prestamos_rn04_devolucion_posterior`: `fecha_devolucion > fecha_prestamo` | **RN-04** | CHECK | 23514 |
| prestamos | `ck_prestamos_devolucion_real`: `fecha_devolucion_real IS NULL OR fecha_devolucion_real >= fecha_prestamo` | RN-04 (S-06) | CHECK | 23514 |
| prestamos | `ck_prestamos_devuelto_con_fecha_real`: `(estado = 'Devuelto') = (fecha_devolucion_real IS NOT NULL)` | coherencia | CHECK | 23514 |
| prestamos | `ck_prestamos_rn10_observacion_al_devolver`: Devuelto exige `observacion` no vacía | **RN-10** | CHECK | 23514 |
| prestamos | `ck_prestamos_estado` (4 valores) y `ck_prestamos_pendiente_sin_aprobador` (`Pendiente` no tiene `aprobado_por`) | S-04, S-05 | CHECK | 23514 |
| prestamos | Trigger `trg_prestamo_activo_exige_equipo_prestable`: al **entrar** en `Activo`, el equipo no puede estar en Mantenimiento ni en Baja | **RN-02 y RN-03** (D-02) | trigger | `RN002` · `RN003` (códigos propios) |
| equipos | Trigger `trg_equipo_con_prestamo_activo_no_sale_de_servicio`: no pasa a Mantenimiento ni a Baja con un préstamo Activo | RF-08 (inverso de RN-02 y RN-03) | trigger | `EQ001` · `EQ002` |
| movimientos | `fk_movimientos_actor` (RESTRICT) y `ck_movimientos_entidad`; el rol de la aplicación solo tiene `SELECT` e `INSERT` | RF-17 (D-04) | FK + CHECK + permisos | 23503 · 23514 · 42501 |

**Diferencias con el diseño inicial** (registradas al escribir el SQL): (1) se quitó `responsable_id` y `fecha_devolucion_prevista`: el responsable es `usuario_id` y `fecha_devolucion` es la prevista, como en el caso (decisiones del estudiante sobre S-05 y S-06); (2) el trigger se llama `..._prestable` y solo bloquea Mantenimiento y Baja (el caso «Prestado» lo cubre el índice único, que además resuelve la concurrencia); (3) se añadió `ck_prestamos_pendiente_sin_aprobador`; (4) la FK con `RESTRICT` responde `23001`, no `23503`; (5) cada `debe_fallar` de la prueba comprueba código y nombre de restricción, no solo que «algo falle».

**RN-09** no tiene barrera de datos (D-03). Lo que la base sí garantiza: la aplicación no puede borrar usuarios (sin `DELETE`), así que solo se deshabilitan con `usuarios.estado`; quién puede hacerlo lo decide la API (Fase 3).

Permisos del rol `techasset_app` (`04_permisos.sql`): `SELECT, INSERT, UPDATE` sobre usuarios, equipos y préstamos; `SELECT, INSERT` sobre movimientos; sin `DELETE`, `TRUNCATE`, `REFERENCES`, `TRIGGER` ni DDL (no crea objetos en `public`). Los Id son UUID: no hay secuencias que conceder.

Índices de consulta (rendimiento de los listados, S-17): `ix_prestamos_usuario_fecha`, `ix_prestamos_equipo`, `ix_prestamos_estado`, `ix_equipos_estado_categoria`, `ix_usuarios_rol_estado`, `ix_movimientos_fecha` y `ix_movimientos_entidad`.

### Estados y transiciones válidas

```mermaid
stateDiagram-v2
    [*] --> Disponible : registrar equipo (RF-05)
    Disponible --> Prestado : aprobar préstamo
    Prestado --> Disponible : registrar devolución
    Disponible --> Mantenimiento : cambiar estado (RF-08)
    Mantenimiento --> Disponible : cambiar estado (RF-08)
    Disponible --> Baja : dar de baja
    Mantenimiento --> Baja : dar de baja
    Baja --> [*]
```

Reglas del equipo (S-03): `Prestado` solo se entra y se sale por un préstamo (aprobar y devolver); no se cambia a mano. `Baja` es terminal. Un equipo en `Mantenimiento` o `Baja` no se presta (RN-02, RN-03).

```mermaid
stateDiagram-v2
    [*] --> Pendiente : el Colaborador solicita (RF-09)
    Pendiente --> Activo : el Responsable aprueba
    Pendiente --> Rechazado : el Responsable rechaza
    Activo --> Devuelto : el Responsable registra la devolución (RF-10)
    Devuelto --> [*]
    Rechazado --> [*]
```

Reglas del préstamo (S-04, S-07): varias solicitudes `Pendiente` pueden coexistir para el mismo equipo; solo una puede pasar a `Activo` (RN-01). `Devuelto` y `Rechazado` son finales. No hay cancelar ni editar un préstamo (fuera de alcance).

## f) Modelo orientado a objetos

Esta sección responde la parte de POO de la pregunta de reflexión del caso. El criterio de diseño: las reglas de negocio viven en el Domain y no se pueden saltar desde un controlador, un servicio o una pantalla.

### Entidades con comportamiento (encapsulación)

Todas con constructor o método de fábrica que valida y con **setters privados**: el estado solo cambia por métodos con nombre del negocio.

| Entidad | Comportamiento | Invariantes que protege |
|---|---|---|
| `Usuario` | `Crear(...)`, `ActualizarDatos(...)`, `Deshabilitar(actor)`, `Habilitar(actor)` | correo normalizado (RN-08); solo un actor Administrador deshabilita (RN-09); no se deshabilita a sí mismo (S-13) |
| `Equipo` | `Registrar(...)`, `ActualizarDatos(...)`, `CambiarEstado(nuevo, actor)`, `MarcarPrestado()`, `Liberar()` | tabla de transiciones válidas (RF-08); `MarcarPrestado` solo si está Disponible (RN-01, 02, 03); código normalizado (RN-07) |
| `Prestamo` | `Solicitar(...)` (fábrica), `Aprobar(responsable, reglas)`, `Rechazar(responsable, motivo)`, `Devolver(fecha, observaciones)` | solo `Pendiente` se aprueba o rechaza; solo `Activo` se devuelve; fechas coherentes (RN-04); quien aprueba o rechaza queda en `aprobado_por` (auditoría, S-05); el solicitante (`usuario_id`) es obligatorio (RN-05); observaciones obligatorias (RN-10) |
| `Movimiento` | `Registrar(...)`: se crea y no se modifica | inmutable: sin setters ni métodos de cambio (RF-17) |

Violar una invariante lanza `ReglaDeNegocioException(codigo, mensaje)` con el código de la regla (por ejemplo `RN-02`). La API la traduce a un `ProblemDetails` 409 o 422 sin detalles internos. Así el mismo error llega al frontend con el mismo mensaje.

### Reglas como estrategias (polimorfismo)

Las reglas RN-01 a RN-04 aplican al aprobar un préstamo y cambian con el negocio. Cada una es una clase pequeña que implementa una interfaz común:

```csharp
public interface IReglaPrestamo
{
    string Codigo { get; }                       // "RN-02"
    ResultadoRegla Evaluar(ContextoPrestamo c);  // Cumple | Incumple(mensaje)
}
```

| Clase | Regla | Decide con |
|---|---|---|
| `ReglaEquipoSinPrestamoActivo` | RN-01 | `c.ExistePrestamoActivoDelEquipo` (el servicio lo consulta antes) |
| `ReglaEquipoNoEnMantenimiento` | RN-02 | `c.Equipo.Estado` |
| `ReglaEquipoNoDadoDeBaja` | RN-03 | `c.Equipo.Estado` |
| `ReglaFechaDevolucionPosterior` | RN-04 | `c.Prestamo.FechaPrestamo` y `FechaDevolucion` (la prevista) |

`PrestamoService` recibe un `IEnumerable<IReglaPrestamo>` por inyección de dependencias y las evalúa todas. Agregar una regla nueva es crear una clase y registrarla: el servicio no cambia (abierto a extensión, cerrado a modificación). Cada regla se prueba sola, sin base de datos (`Regla...Tests`). El patrón State para el equipo se evaluó y se descartó: con cuatro estados, una tabla de transiciones dentro de `Equipo` es más corta y se prueba con un `Theory`.

### Interfaces y por qué existen (inversión de dependencias)

Application define las interfaces; Infrastructure las implementa; Application nunca referencia a Infrastructure (lo vigila `ArquitecturaTests`).

| Interfaz | La implementa | Por qué |
|---|---|---|
| `IUsuarioRepository`, `IEquipoRepository`, `IPrestamoRepository`, `IMovimientoRepository` | Infrastructure (EF Core + PostgreSQL) | las pruebas unitarias usan repositorios falsos en memoria; cambiar de base no toca los servicios |
| `IUnidadDeTrabajo` | Infrastructure | aprobar un préstamo cambia el préstamo, el equipo y los movimientos en **una transacción** |
| `IReglaPrestamo` | Application (las 4 reglas) | estrategia: reglas intercambiables y probables por separado |
| `IUsuarioService`, `IEquipoService`, `IPrestamoService`, `IReporteService`, `IAuthService` | Application | los controladores dependen del contrato, no de la clase |
| `IReloj` | Infrastructure (y uno fijo en pruebas) | «hoy» (zona de Lima, S-19) es una dependencia: sin ella no se pueden probar las fechas |
| `IHasherDeContrasenas`, `IGeneradorDeToken` | Infrastructure (BCrypt, JWT) | ya existen en la base; mantienen los servicios sin conocer la tecnología |

Los controladores son delgados: reciben la petición, llaman al servicio y traducen el resultado a HTTP. No contienen lógica de negocio.

### Concurrencia de RN-01

Dos aprobaciones simultáneas del mismo equipo se resuelven en la base de datos: ambas intentan pasar un préstamo a `Activo` y el **índice único parcial** deja pasar solo una; la otra recibe `unique_violation`, que el servicio traduce a `409` con el mensaje de RN-01. Se agrega un token de concurrencia (`xmin` de PostgreSQL) en `Equipo` para no perder actualizaciones simultáneas (D-05). La prueba usa la base real con dos tareas lanzadas a la vez.

### Cómo contribuye la POO a calidad, mantenibilidad y escalabilidad

- **Calidad**: las invariantes dentro de la entidad hacen imposible un estado inválido desde cualquier entrada (API, pruebas, un futuro script).
- **Mantenibilidad**: cada regla del negocio está en un solo lugar con nombre y prueba propios; cambiar RN-04 es tocar una clase.
- **Escalabilidad**: reglas y repositorios se extienden por interfaz (nueva regla, nuevo reporte, otra base) sin modificar lo existente.

## Decisiones técnicas de modelado

| Id | Decisión | Razón |
|---|---|---|
| D-01 | **Revisada en la Fase 3 (S-29):** el Id UUID lo genera el Domain al crear la entidad (`Guid.NewGuid`); la base conserva `gen_random_uuid()` como valor por defecto para los scripts | el movimiento necesita el Id del préstamo antes de guardar, y préstamo, equipo y movimiento se confirman en una sola transacción |
| D-02 | RN-02 y RN-03 llevan un trigger en la BD | son restricciones entre dos tablas: un CHECK no puede expresarlas, y el caso pide reglas protegidas en la última capa |
| D-03 | RN-09 no tiene barrera en la BD | la BD no conoce los roles de la aplicación; se respalda con permisos del rol de PostgreSQL y con la autorización de la API |
| D-04 | `movimientos` es de solo inserción para la aplicación | un historial que la propia aplicación no puede alterar es más confiable (RF-17) |
| D-05 | Token de concurrencia `xmin` en `Equipo` y en `Prestamo` (implementado en la Fase 3) | evita que dos ediciones simultáneas se pisen sin aviso; junto con el índice único de RN-01, dos aprobaciones del mismo equipo dejan un solo ganador |
