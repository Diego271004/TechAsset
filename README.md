# TechAsset

Sistema web de inventario y préstamo de equipos tecnológicos de **Innovatech Solutions S.A.C.**, construido como caso integrador del curso *Construcción de Software*. Backend en ASP.NET Core (.NET 8) con Clean Architecture, base de datos PostgreSQL y frontend en React + Vite.

## Propósito y alcance

Hoy el inventario y los préstamos de equipos se llevan en hojas de cálculo: no hay un estado confiable de cada equipo ni rastro de quién lo tiene. TechAsset registra cada equipo con su estado, el ciclo de cada préstamo (solicitud, aprobación, devolución) y un historial de movimientos, con tres roles:

| Rol | Qué hace |
|---|---|
| **Administrador** | Gestiona usuarios (registrar, actualizar, consultar, deshabilitar), equipos y ve reportes y el historial de movimientos |
| **Responsable de Tecnología** | Gestiona equipos, aprueba o rechaza solicitudes, registra devoluciones y ve reportes |
| **Colaborador** | Consulta el inventario, solicita préstamos y ve los suyos |

Cubre los requisitos funcionales RF-01 a RF-17 y las reglas de negocio RN-01 a RN-10 del caso. Los siete escenarios de evaluación (registrar usuario, equipo, préstamo y devolución; consultar inventario, historial de préstamos y dashboard) están automatizados de extremo a extremo. **Fuera de alcance** (no está en el caso): compras y altas contables, depreciación, mantenimiento programado, notificaciones por correo, integración con otros sistemas y cancelar o editar un préstamo. Tampoco incluye el despliegue en producción.

## Documentación para la evaluación

Todo lo que pide cada criterio de la rúbrica está en el repositorio:

| Criterio | Documento | Dónde está en el sistema |
|---|---|---|
| 1. Análisis y planificación | [Análisis](docs/01-analisis.md) (problema, actores, escenarios, supuestos, estándares), [Planificación](docs/04-planificacion.md) (ciclo de vida, fases, riesgos), [Modelo de datos](docs/03-modelo-de-datos.md), [RF y RN](docs/05-requisitos-y-reglas.md) | `database/`, `backend/TechAsset.Domain` |
| 2. Entrada de datos | [Validación campo por campo](docs/07-validaciones.md) | `frontend/src/utils/validators.js`, `backend/TechAsset.Application/Validators`, `database/03_crear_tablas.sql` |
| 3. Reutilización y refinamiento | [Trazabilidad](docs/02-trazabilidad.md), sección «Decisiones y estándares» de este README | `frontend/src/components/ui`, `frontend/src/pages/ListadoPage.jsx`, `frontend/src/hooks/useListado.js` |
| 4. Salida de datos | [Escenarios 5 a 7 con capturas](docs/evidencias/escenarios.md) | Listados, Inicio, Reportes y Movimientos |
| 5. Integración | [Escenarios 1 a 7 de punta a punta](docs/evidencias/escenarios.md), [guion de demostración](docs/08-guion-demostracion.md) | `tools/e2e/escenarios.mjs` |
| 6. Evaluación funcional | [Informe de los 7 escenarios](docs/evidencias/escenarios.md), [capturas](docs/evidencias/capturas), [pruebas por regla](docs/06-pruebas-por-regla.md) | `tools/e2e` |

## Requisitos

Hay dos formas de ejecutarlo. Las dos usan los mismos scripts de `database/` y el mismo código.

| Forma | Qué se necesita |
|---|---|
| **A. Windows, sin WSL** (recomendada para revisar) | SDK de .NET 8, Node.js 20 o superior y PostgreSQL 16 o superior instalados en Windows, con la clave del usuario `postgres` |
| B. Windows + WSL | En Windows: Node.js 20 o superior. En WSL (Ubuntu): PostgreSQL 18 (`/usr/lib/postgresql/18/bin`), SDK de .NET 8 en `~/.dotnet` y `rsync` |

Los scripts comprueban todo esto al arrancar y dicen qué falta.

## A. Arranque en Windows sin WSL

Desde la raíz del repositorio, en PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File tools\windows\techasset.ps1 iniciar
```

El script:

1. Comprueba .NET 8, Node.js y `psql` (lo busca en el PATH o en `C:\Program Files\PostgreSQL\<versión>\bin`).
2. Pide **una vez** la clave del usuario `postgres`. No la guarda; si ya está en la variable `PGPASSWORD`, no la pide.
3. Genera al azar la clave del rol de la aplicación, la clave JWT y la clave de los usuarios de prueba. Las guarda en `%LOCALAPPDATA%\TechAsset`, fuera del repositorio.
4. Crea la base `TechAssetDB` con `database/00` a `05`, la verifica con `06` y prueba las restricciones con `07`.
5. Guarda la cadena de conexión y la clave JWT en `user-secrets`, y compila y arranca la API (`http://localhost:5263/swagger`).
6. Instala las dependencias del frontend si faltan y lo arranca (`http://localhost:5180`).
7. Al final imprime la dirección, la clave de prueba y los usuarios.

| Comando (`powershell -ExecutionPolicy Bypass -File tools\windows\techasset.ps1 …`) | Para qué |
|---|---|
| `iniciar` | Base (si falta), API y frontend |
| `reiniciar-datos` | Borra y vuelve a crear la base con los datos de prueba; si la API está en marcha, la reinicia |
| `probar-backend` | Las 4 suites del backend contra esa base; falla si alguna prueba falla **o se omite** |
| `clave` | Muestra la clave de los usuarios de prueba |
| `estado` | Dice si la API y el frontend responden |
| `detener` | Detiene la API y el frontend iniciados por el script |

Si PostgreSQL no usa el puerto 5432, defínelo antes: `$env:TECHASSET_PGPORT = '5433'`. Si `psql.exe` está en otra carpeta: `$env:TECHASSET_PSQL = 'D:\PostgreSQL\bin\psql.exe'`.

**Atención:** `iniciar` y `reiniciar-datos` borran y recrean la base `TechAssetDB` y el rol `techasset_app` de ese servidor. No tocan otras bases.

## B. Arranque con WSL

Desde la raíz del repositorio, en Windows:

```bash
node tools/demo/demo.mjs iniciar
```

Deja funcionando la base de datos, la API (`http://localhost:5263`) y el frontend (`http://localhost:5180`) con los datos de prueba, sobre **una sola instancia de PostgreSQL**, y al final imprime las direcciones y los usuarios. Sin pasos manuales: crea la instancia (puerto 55432) si no existe, **genera al azar** todas las claves en `~/.techasset` de WSL (fuera del repositorio, modo 600), crea la base con `database/00` a `05`, la verifica, compila y arranca la API, instala las dependencias del frontend si faltan y espera a que todo responda.

| Comando | Para qué |
|---|---|
| `node tools/demo/demo.mjs reiniciar-datos` | Vuelve los datos a su estado inicial (menos de un minuto) |
| `node tools/demo/demo.mjs clave` | Imprime la clave de los usuarios de prueba |
| `node tools/demo/demo.mjs estado` | Qué está en marcha |
| `node tools/demo/demo.mjs detener [todo]` | Detiene la API y el frontend por PID (con `todo`, también PostgreSQL) |

**Cuándo usar WSL.** En esta forma, PostgreSQL y la API corren dentro de WSL y el frontend en Windows. Sirve en equipos donde Smart App Control de Windows bloquea los binarios .NET compilados en Windows. Si Smart App Control está desactivado, como en la mayoría de equipos, usa la forma A. Las suites de navegador (`demo.mjs e2e …`) usan esta forma.

### Usuarios de prueba

Todos comparten una clave que solo vale para demostraciones locales; se genera al azar la primera vez y se imprime con `node tools/demo/demo.mjs clave`. No hay claves reales en el repositorio.

| Rol | Correo |
|---|---|
| Administrador | `carla.rojas@innovatech.com.pe` (también `jorge.paredes@…`, `lucia.mendoza@…`) |
| Responsable de Tecnología | `mario.huaman@innovatech.com.pe` (también `sofia.quispe@…`, `renzo.vega@…`) |
| Colaborador | `ana.torres@innovatech.com.pe` (también `luis.campos@…`, `rosa.flores@…`, `pedro.ramos@…`, `elena.castillo@…`) |
| Colaborador deshabilitado | `miguel.soto@innovatech.com.pe` (no puede iniciar sesión) |

Los datos: 12 usuarios, 30 equipos de 7 categorías en los 4 estados y 29 préstamos en los 4 estados (con préstamos activos vencidos; las fechas son relativas al día en que se cargan).

## Pruebas

Cada suite se corre por separado y todas están en verde en la versión entregada (totales en [docs/05-requisitos-y-reglas.md](docs/05-requisitos-y-reglas.md) y evidencia en [docs/evidencias](docs/evidencias/escenarios.md)).

| Suite | Comando | Qué prueba |
|---|---|---|
| Backend | `powershell -ExecutionPolicy Bypass -File tools\windows\techasset.ps1 probar-backend` (Windows) o `bash backend/probar-backend.sh` (WSL) | Dominio, Application, Infrastructure y API contra la base real; falla si alguna prueba falla **o se omite** (código 0 solo si todo pasó) |
| Frontend | `cd frontend && npm ci && npm run lint && npm run build && npm test` | Componentes, páginas, hooks y utilidades (Vitest) |
| Escenarios 1 a 7 | `node tools/demo/demo.mjs e2e escenarios.mjs` | Los siete escenarios del caso en un solo guion, con la API, la base y el navegador reales; escribe un informe con capturas |
| Repetición | `node tools/e2e/repetir-escenarios.mjs 3` | Repite los escenarios 3 veces desde datos iniciales y compara los resultados |
| Seguridad | `node tools/demo/demo.mjs e2e seguridad.mjs` | Matriz rol × recurso, recursos ajenos por id, SQL hostil, login genérico y límite de intentos, cabeceras, CORS, registros y token en el navegador |
| Accesibilidad | `node tools/demo/demo.mjs e2e axe-entrada.mjs` | axe (WCAG 2.2 AA) en 30 pantallas, claro y oscuro, a 1280, 375 y 320 px y con los tres tamaños de letra |
| Recorrido | `node tools/demo/demo.mjs e2e recorrido.mjs` | Navegación por rol y teclado |
| Disposición | `node tools/demo/demo.mjs e2e disposicion.mjs` | Cada pantalla × tres tamaños de letra × 1280, 768, 375 y 320 px × claro y oscuro: falla si dos cajas se solapan, hay texto cortado o scroll horizontal, un control queda tapado, una etiqueta se parte, un diálogo no cabe o **un control recibe el foco con Tab sin verse** |
| Sesión | `node tools/demo/demo.mjs e2e sesion-real.mjs` | Aviso de sesión por expirar, renovación, expiración y borrador de formularios en navegador real (levantar la API con `Jwt__MinutosExpiracion=4`) |
| Identidad e inclusión | `node tools/demo/demo.mjs e2e identidad-real.mjs` | Favicon y manifest, botones de pausa, movimiento reducido y menú «Aa» con teclado |

Antes de las suites de navegador, una sola vez: `cd tools/e2e && npm ci`. El inicio de sesión admite 5 intentos por minuto y por IP: los guiones se ejecutan **uno tras otro, nunca en paralelo**, y esperan solos cuando lo necesitan. En WSL, las pruebas del backend leen `~/.techasset/entorno.env`, que el mismo arranque escribe; en Windows, el script les pasa las mismas variables.

Medir la duplicación de código (jscpd; la configuración está versionada en la raíz):

```bash
npx jscpd@4 frontend --config .jscpd.frontend.json -o <salida>
npx jscpd@4 backend --config .jscpd.backend.json -o <salida>
npx jscpd@4 backend --config .jscpd.backend-sin-using.json -o <salida>   # sin las directivas using de C#
```

## Estructura del repositorio

```
backend/     TechAsset.Domain · .Application · .Infrastructure · .API y sus cuatro proyectos de pruebas; postman/
frontend/    React 19 + Vite (JavaScript, CSS Modules con tokens de diseño); src/{components,pages,hooks,services,utils}
database/    scripts SQL numerados 00 a 07, ejecutados con psql (sin migraciones ni EnsureCreated)
tools/demo/  arranque único de la demostración (Node en Windows + scripts de WSL)
tools/e2e/   pruebas de extremo a extremo con Playwright: escenarios, seguridad, axe y recorridos
```

La documentación del proyecto (análisis, planificación, trazabilidad y evidencias) está en [`docs/`](docs/README.md).

## Arquitectura

```mermaid
flowchart LR
  subgraph Cliente
    FE["Frontend React<br/>guía al usuario, no decide"]
  end
  subgraph Servidor["Backend .NET 8"]
    API["API<br/>controladores delgados · JWT · roles"]
    APP["Application<br/>casos de uso · validadores · reglas IReglaPrestamo"]
    DOM["Domain<br/>entidades e invariantes"]
    INF["Infrastructure<br/>EF Core · repositorios · BCrypt · JWT"]
  end
  BD[("PostgreSQL<br/>CHECK · triggers · índices · permisos")]
  FE -- "HTTP + JWT" --> API
  API --> APP
  APP --> DOM
  INF --> APP
  INF --> DOM
  INF -- "rol techasset_app" --> BD
```

Las dependencias apuntan hacia adentro: **Domain** no referencia nada, **Application** solo referencia Domain (una prueba lo exige) y **Infrastructure** implementa sus interfaces; la API solo une las capas en `Program.cs`.

```mermaid
sequenceDiagram
  actor R as Responsable
  participant F as Frontend
  participant A as API
  participant S as PrestamoService
  participant B as PostgreSQL
  R->>F: Aprobar solicitud
  F->>A: POST /api/prestamos/{id}/aprobar (JWT)
  A->>S: caso de uso (el controlador solo traduce)
  S->>S: reglas IReglaPrestamo (RN-01 a RN-04)
  S->>B: guarda préstamo y equipo en una transacción
  B-->>S: trigger y restricciones: la última barrera
  S-->>A: ResultadoOperacion
  A-->>F: 200, o 409 con { mensaje, codigo, campo }
```

**La misma regla se aplica en tres capas** (defensa en profundidad): el formulario la anticipa para guiar, Application la decide y el dominio la protege como invariante, y la base de datos la garantiza como última barrera (restricciones `CHECK`, índices únicos parciales y triggers). Si el formulario falla, la API rechaza; si la API falla, lo rechaza la base.

## Decisiones y estándares

- **Reglas extensibles (abierto/cerrado):** cada regla de préstamo es una clase que implementa `IReglaPrestamo`; agregar una regla no modifica el servicio.
- **Resultados, no excepciones, para lo esperable:** los casos de uso devuelven `ResultadoOperacion<T>`; la API lo traduce a `400`, `403`, `404` o `409`.
- **Sin `DELETE`:** un usuario se deshabilita y un equipo se da de baja (RN-06); el rol de la aplicación no tiene permiso de `DELETE` en la base.
- **Consultas seguras:** acceso a datos solo con LINQ parametrizado; el orden de los listados sale de listas fijas de columnas.
- **Concurrencia:** `xmin` como token de concurrencia y un índice único parcial garantizan un solo préstamo activo por equipo (RN-01) aun con peticiones simultáneas.
- **Seguridad:** contraseñas solo como hash BCrypt; JWT de 60 minutos que además se valida contra el usuario en cada petición (deshabilitar o cambiar de rol corta la sesión); límite de 5 intentos por minuto en el login con mensaje genérico; cabeceras de seguridad y CORS restringido; los secretos viven en `dotnet user-secrets` y variables de entorno.
- **Sesión renovable con tope:** `POST /api/auth/renovar` entrega un token nuevo mientras el actual siga vigente. El token lleva `sesion_inicio` y la sesión no puede superar `Jwt:MinutosMaximosSesion` (720 minutos, 11 o más renovaciones) aunque se renueve sin parar; límite de 10 renovaciones por minuto y por persona. Una prueba de configuración falla si el tope deja de permitir al menos 10 extensiones (WCAG 2.2.1).
- **Frontend:** componentes reutilizables y CSS Modules con tokens; accesibilidad WCAG 2.2 AA verificada con axe; los listados guardan filtros, orden y página en la URL.
- **Preferencias de la persona:** tamaño de letra (normal, grande, muy grande) desde un botón «Aa» también antes de iniciar sesión; tema claro u oscuro según el sistema operativo; alto contraste (`prefers-contrast`) y colores forzados de Windows; movimiento reducido. Todo el movimiento de la landing y del login se puede pausar y queda quieto con «reducir movimiento».
- **Aviso de sesión y borrador:** 2 minutos antes de expirar aparece un diálogo accesible con «Seguir conectado» (renueva) y «Cerrar sesión»; el lector de pantalla lo anuncia una sola vez, no cada segundo. Los formularios guardan un borrador (nunca contraseñas) que se restaura al volver a entrar.
- **Marca:** el logo (etiqueta de inventario con una T) vive en `frontend/public` (favicon adaptable al tema, iconos y manifest) y en el componente `Marca`; dentro del sistema es siempre estático y solo se anima en la landing y el login.
- **Estándares:** nombres en español del dominio, `.editorconfig`, ESLint y Prettier en el frontend, commits en español con el formato «tipo: descripción», una rama por fase y fusión con `--no-ff`.

## API

Los listados aceptan `pagina` y `tamano` (máximo 100) y filtran en el servidor. Los errores son `ProblemDetails` sin datos internos: `400` con errores por campo, `401` genérico (igual para clave errónea, correo inexistente y usuario deshabilitado), `403`, `404`, `409` con `{ mensaje, codigo, campo }` (por ejemplo `RN-01`) y `429` en el login.

| Recurso | Endpoints | Quién |
|---|---|---|
| Sesión | `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/renovar` (token vigente; `401` si la persona fue deshabilitada, cambió de rol o la sesión llegó a su duración máxima; `429` tras 10 por minuto) | todos |
| Usuarios (RF-01 a RF-04) | `GET`, `GET /{id}`, `POST`, `PUT /{id}`, `PATCH /{id}/estado` en `/api/usuarios` | Administrador |
| Equipos (RF-05 a RF-08) | `GET` y `GET /{id}` en `/api/equipos`: todos; `POST`, `PUT /{id}`, `PATCH /{id}/estado`: Administrador y Responsable | ver columna |
| Préstamos (RF-09 a RF-12) | `POST /api/prestamos`: Colaborador; `POST /{id}/aprobar`, `/rechazar`, `/devolucion`: Responsable; `GET` y `GET /{id}`: todos (el Colaborador, solo los suyos); `GET /activos`: Administrador y Responsable | ver columna |
| Reportes (RF-13 a RF-16) | `GET /api/reportes/dashboard`, `/equipos-por-estado`, `/equipos-mas-utilizados`, `/prestamos-por-area` | Administrador y Responsable |
| Movimientos (RF-17) | `GET /api/movimientos` | Administrador |

Swagger está disponible solo en Development. La colección de Postman con los siete escenarios está en `backend/postman/` (defina la variable secreta `clave`).

## Ejecutar sin el arranque único

Los scripts de `database/` se ejecutan con `psql` (`-h localhost -p 5432 -v ON_ERROR_STOP=1`) en este orden: `00_eliminar_bd`, `01_crear_bd`, `02_crear_rol` (con `-v app_password=<clave>`), `03_crear_tablas`, `04_permisos`, `05_datos_prueba` (con `-v password_prueba=<clave>`), `06_verificacion` y `07_pruebas_restricciones` (intenta violar cada regla y termina en `ROLLBACK`). Después, los secretos y la API:

En PowerShell (Windows):

```powershell
cd backend
dotnet user-secrets set "ConnectionStrings:TechAssetDB" "Host=localhost;Port=5432;Database=TechAssetDB;Username=techasset_app;Password=<clave del rol>" --project TechAsset.API\TechAsset.API.csproj
dotnet user-secrets set "Jwt:Key" "<clave aleatoria de 64 caracteres o más>" --project TechAsset.API\TechAsset.API.csproj
$env:ASPNETCORE_ENVIRONMENT = 'Development'
dotnet run --project TechAsset.API\TechAsset.API.csproj --urls http://localhost:5263
```

En otra ventana de PowerShell:

```powershell
cd frontend
npm ci
npm run dev    # http://localhost:5180
```

En bash (WSL, Linux o macOS), la línea de la API es `ASPNETCORE_ENVIRONMENT=Development dotnet run --project TechAsset.API/TechAsset.API.csproj --urls http://localhost:5263`.

## Limitaciones conocidas

- **Entorno de demostración, no de producción:** corre en HTTP local. HTTPS, HSTS y las cabeceras del servidor estático son responsabilidad del despliegue y **no se verificaron**; tampoco se usaron herramientas de pruebas de penetración.
- **Dos formas de ejecución:** la forma A (Windows sin WSL) se probó de punta a punta en Windows 11: creación de la base, 481 pruebas del backend, API, frontend e inicio de sesión. Las suites de navegador se ejecutan con la forma B (WSL).
- **Sesión sin cierre en el servidor:** el JWT no se revoca al cerrar sesión (solo al deshabilitar a la persona o cambiarle el rol); vive 60 minutos, se renueva hasta un máximo de 12 horas desde el inicio y se guarda en `sessionStorage`. Un token emitido antes de existir la renovación no trae `sesion_inicio` y no se renueva: esa persona inicia sesión de nuevo una vez.
- **Aviso de sesión con el reloj del navegador:** si el reloj de la persona está atrasado, el aviso aparece tarde; al llegar a 0 se intenta una última renovación.
- **Lector de pantalla no probado:** la accesibilidad se verificó con axe, pruebas de componentes y navegador real, pero **no con NVDA ni otro lector**; la guía para hacerlo está preparada.
- **Límite de intentos por IP**, no por cuenta; detrás de un proxy compartiría la IP.
- **Historial de git:** una versión antigua del README mostraba la clave de los datos de demostración (ya no existe: se genera al azar por instalación). El historial no se reescribió; si esa clave se usó fuera de la demostración, cámbiela.
- **Supuestos por confirmar con el docente** (correo institucional, fecha de devolución real, entre otros) están en la lista de pendientes de la entrega.
- La prueba de usabilidad con usuarios reales queda preparada pero no ejecutada.
