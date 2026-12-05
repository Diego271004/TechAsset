# Guion de demostración (15 minutos)

Recorre los 7 escenarios del caso en el sistema real, en el orden en que se cambia de usuario. Cada paso dice qué hacer, qué debe verse y qué criterio de la rúbrica demuestra.

Todos los resultados de este guion se ensayaron contra la API real con los datos de prueba recién cargados. Si se sigue el orden, los números coinciden.

## Antes de empezar (5 minutos antes)

1. Arranca todo y deja los datos en su estado inicial (forma A del [README](../README.md); con WSL, los comandos equivalentes de `demo.mjs`):

   ```powershell
   powershell -ExecutionPolicy Bypass -File tools\windows\techasset.ps1 iniciar
   powershell -ExecutionPolicy Bypass -File tools\windows\techasset.ps1 reiniciar-datos
   powershell -ExecutionPolicy Bypass -File tools\windows\techasset.ps1 clave
   ```

2. Abre tres pestañas: `http://localhost:5180` (el sistema), el [README](../README.md) en GitHub (tabla «Documentación para la evaluación») y [07-validaciones.md](07-validaciones.md).
3. Ten a mano la clave de prueba. Todos los usuarios de prueba la comparten.
4. **Límite de intentos:** el inicio de sesión admite 5 intentos por minuto. El guion usa 5 sesiones en unos 12 minutos, así que no lo alcanza. Si aparece «Has realizado demasiados intentos», es la protección contra fuerza bruta: espera un minuto y explícalo.

## Mapa de la demostración

| Minuto | Bloque | Usuario | Criterio de la rúbrica |
|---|---|---|---|
| 0–2 | Problema, análisis y plan | — | 1. Análisis y planificación |
| 2–4 | Escenario 1: registrar usuario | Carla (Administrador) | 2. Entrada de datos |
| 4–5 | Escenario 2: registrar equipo | Mario (Responsable) | 2. Entrada de datos |
| 5–7 | Escenario 3 (solicitar), 5 y 6 vistos por la Colaboradora | Ana (Colaborador) | 2, 4. Salida de datos |
| 7–11 | Escenario 3 (aprobar), 4, 5, 6 y 7 | Mario (Responsable) | 2, 4, 5. Integración |
| 11–13 | Movimientos y reportes | Carla (Administrador) | 4, 5 |
| 13–15 | Evidencias y pruebas | — | 3. Reutilización, 6. Evaluación funcional |

## 0. Problema, análisis y plan (2 min)

| Qué mostrar | Qué decir |
|---|---|
| README, tabla «Documentación para la evaluación» | Cada criterio de la rúbrica tiene su documento y su lugar en el código, dentro del repositorio |
| [01-analisis.md](01-analisis.md), sección d) | Los 7 escenarios con su criterio de aceptación medible; los supuestos (S-xx) explican cada decisión que el caso no fijaba |
| [04-planificacion.md](04-planificacion.md) | Ciclo de vida por fases, cada fase con su criterio de cierre; las ramas `feature/*` del repositorio siguen ese plan |

## 1. Escenario 1: registrar usuario (Carla, Administrador)

Inicia sesión con `carla.rojas@innovatech.com.pe`. Menú **Usuarios** → **Nuevo usuario**.

| Paso | Qué hacer | Qué debe verse | Qué demuestra |
|---|---|---|---|
| 1.1 | Pulsa **Registrar usuario** con todo vacío | Un mensaje junto a cada campo («Ingresa los nombres.», «Ingresa los apellidos.», …) y el foco en el primero con error | Campos obligatorios; errores junto al campo |
| 1.2 | Nombres `12345` | «Los nombres solo admiten letras, espacios, apóstrofo, punto y guion. Ejemplo: María José» | Formato del dato (corrección de la retroalimentación) |
| 1.3 | Nombres `Rosa María`, apellidos `Chávez Díaz`, correo `ana.torres@innovatech.com.pe`, área `Ventas`, rol Colaborador, contraseña `Clave2026` | Al registrar: «Ese correo ya está registrado.» junto al correo | RN-08: correo único, comprobado por la API y por la base |
| 1.4 | Cambia el correo a `rosa.chavez@innovatech.com.pe` y registra | Mensaje de éxito; Rosa María aparece en el listado | Registro completo; la contraseña se guarda solo como hash BCrypt |

Cierra sesión.

## 2. Escenario 2: registrar equipo (Mario, Responsable de Tecnología)

Inicia sesión con `mario.huaman@innovatech.com.pe`. Menú **Equipos** → **Nuevo equipo**.

| Paso | Qué hacer | Qué debe verse | Qué demuestra |
|---|---|---|---|
| 2.1 | Código `INV 0031` (con espacio) | El mensaje de formato del código, con los signos permitidos | Formato; la misma regla está en la base (`ck_equipos_codigo_patron`) |
| 2.2 | Código `INV-0001`, nombre `Laptop Vostro 3520`, categoría Laptops, marca `Dell` | «Ese código patrimonial ya está registrado.» | RN-07: código único |
| 2.3 | Código `inv-0031` (en minúsculas) y registra | Se guarda como **INV-0031**, en estado **Disponible** | Normalización (mayúsculas) antes de validar |

Cierra sesión.

## 3. Ana, Colaboradora: solicita y consulta

Inicia sesión con `ana.torres@innovatech.com.pe`.

| Paso | Qué hacer | Qué debe verse | Qué demuestra |
|---|---|---|---|
| 3.1 | **Equipos**: filtra por estado Disponible | 19 equipos (los 18 iniciales más INV-0031); la Colaboradora **no** ve botones de editar ni de cambiar estado | Escenario 5; permisos por rol en la interfaz |
| 3.2 | Busca `zzzz` | El estado vacío, con un mensaje claro | Escenario 5: estado vacío |
| 3.3 | **Préstamos** → **Solicitar préstamo**; busca `INV-0005` | Aparece deshabilitado, diciendo que está en mantenimiento | RN-02 prevenido en la interfaz; la API (409) y la base (trigger) también lo impiden |
| 3.4 | Elige INV-0031; fecha de préstamo hoy y devolución también hoy | «La fecha de devolución debe ser posterior a la fecha de préstamo.» | RN-04 |
| 3.5 | Devolución dentro de 5 días; solicita | El préstamo queda **Pendiente**; el equipo sigue **Disponible** | Escenario 3, primera mitad |
| 3.6 | **Mis préstamos** | 6 préstamos, todos de Ana (incluido el nuevo) | Escenario 6: la Colaboradora ve solo los suyos |

Cierra sesión.

## 4. Mario, Responsable: aprueba, recibe y consulta

Inicia sesión con `mario.huaman@innovatech.com.pe`. Menú **Préstamos**.

| Paso | Qué hacer | Qué debe verse | Qué demuestra |
|---|---|---|---|
| 4.1 | Pestaña **Pendientes** → **Aprobar** el de INV-0031 y confirma | El préstamo pasa a **Activo** e INV-0031 a **Prestado** | Escenario 3 completo: el préstamo y el equipo se guardan juntos en una sola unidad de trabajo |
| 4.2 | Pestaña **Activos** → **Registrar devolución** de INV-0031; deja las observaciones vacías | «Ingresa las observaciones de la devolución.» y nada cambia | RN-10 |
| 4.3 | Fecha de devolución real mañana | «La fecha de devolución no puede ser posterior a hoy.» | Fecha real obligatoria y válida (corrección de la retroalimentación) |
| 4.4 | Fecha de hoy y observaciones `Devuelto con cargador, sin daños.`; registra | Préstamo **Devuelto**; INV-0031 vuelve a **Disponible** | Escenario 4 |
| 4.5 | Pestaña **Historial** | 30 préstamos de todas las personas, con filtros por estado y fechas | Escenario 6 visto por el Responsable |
| 4.6 | **Inicio** | Total de equipos 31 · Disponibles 19 · Prestados 6 · En mantenimiento 3 · Total de préstamos 23 · Área con mayor uso: Finanzas (5) | Escenario 7: los 6 indicadores; una prueba los compara con SQL directo |

Cierra sesión.

## 5. Carla, Administrador: trazabilidad y reportes

Inicia sesión con `carla.rojas@innovatech.com.pe`.

| Paso | Qué hacer | Qué debe verse | Qué demuestra |
|---|---|---|---|
| 5.1 | **Movimientos** | Las 7 acciones de la demostración, de la más reciente a la más antigua: Liberar, Devolver, Prestar, Aprobar, Solicitar, Registrar, Crear, con quién y cuándo | Integración: cada cambio queda registrado |
| 5.2 | **Reportes** → «Por área» | Préstamos agrupados por el área actual de quien los recibió (supuesto S-11) | Salida de datos |
| 5.3 | **Reportes** → **Exportar CSV** e **Imprimir** | Se descarga el CSV y se abre la vista de impresión | Salida en otros formatos |

## 6. Evidencias y pruebas (2 min)

| Qué mostrar | Qué decir |
|---|---|
| [07-validaciones.md](07-validaciones.md) | Cada campo se valida igual en la pantalla, la API y la base; una prueba compara los mensajes de las dos primeras capas |
| [evidencias/escenarios.md](evidencias/escenarios.md) | Los 7 escenarios corridos de punta a punta por un guion automático, tres veces, con capturas |
| [05-requisitos-y-reglas.md](05-requisitos-y-reglas.md) | 481 pruebas del backend y 958 del frontend, sin fallos ni omitidas |
| (Opcional, 1 min) `tools\windows\techasset.ps1 probar-backend` | Las pruebas corren en vivo contra la base real |
| `frontend/src/components/ui` | Reutilización: los mismos campos, tablas y diálogos en todas las pantallas |

## Preguntas probables

| Pregunta | Respuesta corta |
|---|---|
| ¿Por qué validar en tres capas? | La pantalla ayuda a la persona; la API protege aunque alguien la llame directo; la base protege aunque falle la API. Las reglas y los mensajes son los mismos |
| ¿Por qué el correo tiene 150 caracteres y no 254? | El caso define la columna como `VARCHAR(150)`. La API y la pantalla usan el mismo límite y una prueba compara las tres cifras |
| ¿Qué pasa si dos Responsables aprueban el mismo equipo a la vez? | Uno queda Activo y el otro recibe 409 (RN-01). Lo impide un índice único en la base y lo prueba `ConcurrenciaRn01Tests` |
| ¿Por qué «Préstamos por área» usa el área actual? | El caso guarda el área solo en el usuario (supuesto S-11). Guardarla en cada préstamo cambiaría el modelo del caso |
| ¿Por qué un usuario deshabilitado recibe el mismo mensaje que una clave errónea? | Para no revelar qué cuentas existen |

## Si algo falla

| Síntoma | Qué hacer |
|---|---|
| «Has realizado demasiados intentos» | Espera un minuto (5 intentos por minuto por IP) |
| Los números no coinciden | Los datos no estaban en su estado inicial: `reiniciar-datos` y vuelve a empezar (menos de un minuto) |
| La página no carga | `tools\windows\techasset.ps1 estado`; si algo está detenido, `iniciar` |
| No hay tiempo para todo | Prioriza 1.2, 1.3, 3.3, 3.4, 4.1, 4.2, 4.4 y 4.6: cubren entrada, reglas, integración y salida |
