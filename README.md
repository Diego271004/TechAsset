# TechAsset

Sistema web de inventario y préstamo de equipos tecnológicos de Innovatech Solutions S.A.C. (caso práctico integrador del curso Construcción de Software). Backend en ASP.NET Core (.NET 8) con Clean Architecture, PostgreSQL y frontend en React + Vite.

> **Estado: Fase 7 (integración y evaluación funcional) construida.** Todo el sistema se levanta con un comando (`node tools/demo/demo.mjs iniciar`) sobre una sola instancia de PostgreSQL; los 7 escenarios del caso corren en un solo guion contra la API, la base y el navegador reales y generan su informe (`node tools/demo/demo.mjs e2e escenarios.mjs`); hay una revisión de seguridad con evidencia (`tools/e2e/seguridad.mjs`): la sesión se corta al deshabilitar o cambiar de rol a una persona, la API envía cabeceras de seguridad y no quedan dependencias con vulnerabilidades conocidas. La entrada de datos (Fase 4), la salida de datos (Fase 6), los reportes con CSV e impresión y el historial de movimientos ya funcionan por la interfaz. El README completo y el empaquetado final llegan en la Fase 8.

```
backend/    TechAsset.Domain · .Application · .Infrastructure · .API y sus proyectos de pruebas
frontend/   React + Vite (JavaScript, CSS Modules con tokens de diseño)
database/   scripts SQL numerados, ejecutados con psql
tools/demo/ arranque único de la demostración (PostgreSQL + API + frontend)
tools/e2e/  pruebas de extremo a extremo (Playwright): escenarios, seguridad, axe y recorridos
```

## Alcance del caso

- **Actores:** Administrador, Responsable de Tecnología y Colaborador.
- **Funciones (RF-01 a RF-17):** registrar, actualizar, consultar y deshabilitar usuarios; registrar, actualizar y consultar equipos y su estado; registrar préstamos y devoluciones; historial y préstamos activos; dashboard, equipos por estado, equipos más utilizados, préstamos por área e historial de movimientos.
- **Reglas de negocio (RN-01 a RN-10):** un equipo con un solo préstamo activo; no se presta un equipo en Mantenimiento ni en Baja; fecha de devolución posterior a la de préstamo; todo préstamo con responsable; no se elimina un equipo con historial; código patrimonial y correo únicos; solo el Administrador deshabilita usuarios; toda devolución con observaciones.
- **Escenarios de evaluación:** registrar usuario, registrar equipo, registrar préstamo, registrar devolución, consultar inventario, consultar historial de préstamos y consultar dashboard.

## Arranque único para la sustentación

Un comando deja funcionando la base de datos, la API y el frontend, con los datos de prueba, sobre **una sola instancia de PostgreSQL**:

```bash
node tools/demo/demo.mjs iniciar            # crea lo que falte y arranca todo; imprime las direcciones y los usuarios
node tools/demo/demo.mjs reiniciar-datos    # vuelve los datos a su estado inicial (menos de un minuto)
node tools/demo/demo.mjs clave              # imprime la clave de los usuarios de prueba
node tools/demo/demo.mjs estado             # qué está en marcha
node tools/demo/demo.mjs detener [todo]     # detiene la API y el frontend (con «todo», también PostgreSQL)
node tools/demo/demo.mjs e2e escenarios.mjs # los 7 escenarios del caso en un guion, con informe
node tools/demo/demo.mjs e2e seguridad.mjs   # revisión de seguridad contra la API real (matriz de roles, SQL hostil, login, cabeceras, CORS, registros, token)
node tools/e2e/repetir-escenarios.mjs 3      # repite los 7 escenarios 3 veces desde datos iniciales y compara
```

**Ruta de la demostración: WSL.** PostgreSQL 18 y la API corren dentro de WSL; el frontend corre en Windows y llega a la API por `localhost:5263`. Es la única ruta probada de punta a punta, y la razón es técnica: Smart App Control de Windows bloquea los binarios .NET compilados en Windows, y desde WSL no se alcanza el PostgreSQL de Windows (`localhost:5432`). **La base de Windows no participa en la demostración**: los scripts `database/` se ejecutaron y verificaron también sobre ella (sección «Base de datos»), pero la API no se prueba contra ella.

| Requisito en WSL (Ubuntu) | Cómo comprobarlo |
|---|---|
| PostgreSQL 18 (`/usr/lib/postgresql/18/bin`) | `ls /usr/lib/postgresql/18/bin/initdb` |
| SDK de .NET 8 en `~/.dotnet` | `~/.dotnet/dotnet --version` |
| `rsync` | `rsync --version` |

Y en Windows: Node 20 o superior y WSL con una distribución Ubuntu. Los scripts lo comprueban y dicen qué falta.

Qué hace `iniciar`, sin pasos manuales: crea la instancia de PostgreSQL en `~/techasset-pg` (puerto 55432, sin sudo) si no existe; **genera al azar** las claves (postgres, rol de la aplicación, JWT y la clave de los usuarios de prueba) en `~/.techasset`, fuera del repositorio y con modo 600; crea la base con los scripts `database/00` a `05` y corre la verificación; compila la API sobre una copia en el disco de WSL y la arranca; instala las dependencias del frontend si faltan y lo arranca; y espera a que todo responda. Solo detiene lo que él mismo inició, por PID. Las variables `TECHASSET_SEC`, `TECHASSET_PGDATA`, `TECHASSET_PGPORT` y `TECHASSET_COPIA` mueven esas rutas y el puerto (así se probó el arranque desde cero sin tocar la instalación de trabajo). Las pruebas del backend (`backend/probar-backend.sh`) leen `~/.techasset/entorno.env`, que el mismo arranque escribe: **la misma instancia sirve a la demostración, a las pruebas y a los e2e**.

## Requisitos
| Herramienta | Versión |
|---|---|
| .NET SDK | 8.x |
| Node.js y npm | Node 20 o superior |
| PostgreSQL | 18 (`localhost:5432`); incluye `psql` en el PATH |

## Base de datos (por terminal)
Los scripts viven en `database/` y se ejecutan con `psql` desde la raíz del repositorio. Nunca se usan migraciones ni `EnsureCreated`. Ningún script contiene claves: llegan como variables de `psql`. Cada script empieza con `\encoding UTF8`.

```powershell
$env:PGPASSWORD = '<clave de postgres>'
$psql = @('-h','localhost','-p','5432','-U','postgres','-v','ON_ERROR_STOP=1')

psql @psql -d postgres     -f database/00_eliminar_bd.sql
psql @psql -d postgres     -f database/01_crear_bd.sql
psql @psql -d postgres     -v app_password="<clave del rol techasset_app>" -f database/02_crear_rol.sql
psql @psql -d TechAssetDB  -f database/03_crear_tablas.sql
psql @psql -d TechAssetDB  -f database/04_permisos.sql
psql @psql -d TechAssetDB  -v password_prueba="<clave de prueba>" -f database/05_datos_prueba.sql
psql @psql -d TechAssetDB  -f database/06_verificacion.sql
psql @psql -d TechAssetDB  -f database/07_pruebas_restricciones.sql
```

`07` intenta violar cada regla (RN-01 a RN-10) y cada permiso del rol de la aplicación, comprueba que la base lo rechaza con el error esperado y termina en `ROLLBACK`: no deja datos. Los scripts 00 a 05 son idempotentes.

La aplicación se conecta con el rol `techasset_app` (sin privilegios de administración, sin `DELETE` ni DDL), nunca con `postgres`. Solo puede leer, insertar y modificar usuarios, equipos y préstamos; en `movimientos` solo lee e inserta.

### Datos y usuarios de prueba
`05` carga 12 usuarios, 30 equipos de las 7 categorías en los 4 estados y 29 préstamos en los 4 estados (hay préstamos Activo vencidos; las fechas son relativas a la fecha en que se ejecuta). Todos los usuarios de prueba comparten una clave que solo vale para demostraciones locales: con el arranque único se genera al azar la primera vez y se imprime con `node tools/demo/demo.mjs clave`; en la ruta manual se pasa a `05` como `password_prueba` (elige la que quieras).

| Rol | Correo |
|---|---|
| Administrador | `carla.rojas@innovatech.com.pe` (también `jorge.paredes@…` y `lucia.mendoza@…`) |
| Responsable de Tecnología | `mario.huaman@innovatech.com.pe` (también `sofia.quispe@…` y `renzo.vega@…`) |
| Colaborador | `ana.torres@innovatech.com.pe` (también `luis.campos@…`, `rosa.flores@…`, `pedro.ramos@…`, `elena.castillo@…`) |
| Colaborador deshabilitado | `miguel.soto@innovatech.com.pe` |

## Secretos (`dotnet user-secrets`)
La cadena de conexión y la clave JWT no están en el repositorio. Desde `backend/`:

```bash
dotnet user-secrets set "ConnectionStrings:TechAssetDB" "Host=localhost;Port=5432;Database=TechAssetDB;Username=techasset_app;Password=<clave del rol techasset_app>" --project TechAsset.API/TechAsset.API.csproj
dotnet user-secrets set "Jwt:Key" "<clave aleatoria de 64 caracteres o más>" --project TechAsset.API/TechAsset.API.csproj
```

## Ejecutar
```bash
# API en http://localhost:5263 (Swagger solo en Development)
cd backend
ASPNETCORE_ENVIRONMENT=Development dotnet run --project TechAsset.API/TechAsset.API.csproj --urls http://localhost:5263

# Frontend en http://localhost:5180 (puerto fijo)
cd frontend
npm ci
npm run dev
```

## API
Todos los listados aceptan `pagina` y `tamano` (máximo 100) y filtran en el servidor. Los errores son `ProblemDetails` sin datos internos: `400` con los errores por campo, `401` genérico (igual para clave errónea, correo inexistente y usuario deshabilitado), `403`, `404`, `409` con `{ mensaje, codigo, campo }` (por ejemplo `RN-01`) y `429` en el login (5 intentos por minuto y por IP).

| Recurso | Endpoints | Quién |
|---|---|---|
| Sesión | `POST /api/auth/login`, `GET /api/auth/me` | todos |
| Usuarios (RF-01 a RF-04) | `GET`, `GET /{id}`, `POST`, `PUT /{id}`, `PATCH /{id}/estado` en `/api/usuarios` | Administrador |
| Equipos (RF-05 a RF-08) | `GET` y `GET /{id}` en `/api/equipos`: todos; `POST`, `PUT /{id}`, `PATCH /{id}/estado`: Administrador y Responsable | ver columna |
| Préstamos (RF-09 a RF-12) | `POST /api/prestamos`: Colaborador; `POST /{id}/aprobar`, `/rechazar`, `/devolucion`: Responsable (el Administrador no aprueba); `GET` y `GET /{id}`: todos (el Colaborador, solo los suyos); `GET /activos`: Administrador y Responsable | ver columna |
| Reportes (RF-13 a RF-16) | `GET /api/reportes/dashboard`, `/equipos-por-estado`, `/equipos-mas-utilizados`, `/prestamos-por-area` | Administrador y Responsable |
| Movimientos (RF-17) | `GET /api/movimientos` | Administrador |

No existe `DELETE` de ningún recurso: un usuario se deshabilita y un equipo se da de baja (RN-06). Swagger está disponible solo en Development. La colección de Postman con los siete escenarios y las reglas está en `backend/postman/` (importe la colección y el entorno «TechAsset local» y defina la variable secreta `clave`; ejecute la carpeta «0. Preparación» una sola vez por minuto, por el límite de intentos del login).

## Pruebas
```bash
# Backend, TODAS las pruebas con la base real (desde WSL): falla si falta una variable, si una prueba falla o si alguna se omite
bash backend/probar-backend.sh

# Frontend
cd frontend && npm run build && npm run lint && npm run test
```

`probar-backend.sh` compila, ejecuta los cuatro proyectos de prueba con `-m:1` y termina con código **0** solo si todo pasó y no hubo omitidas; **1** si hay pruebas fallidas u omitidas; **2** si faltan las variables; **3** si no compila. Lee las variables de la sesión o, si no están, de `~/.techasset/entorno.env` (un archivo fuera del repositorio que las exporta; créalo con las tres líneas `export …` de abajo). Corre sobre una copia en `~/techasset` cuando el repositorio está en el disco de Windows.

Las pruebas con base real leen tres variables de entorno (nunca se guardan en archivos): `TECHASSET_TEST_DB` (cadena de conexión con el rol `techasset_app`), `TECHASSET_TEST_DB_ADMIN` (cadena con un rol que pueda borrar, solo para limpiar lo que crean las pruebas) y `TECHASSET_TEST_PASSWORD` (la clave de prueba de los usuarios sembrados). Sin ellas esas pruebas se **omiten** y el resultado lo dice. La base se crea con los scripts `database/00` a `05`; las pruebas crean filas con las marcas `tst.` y `TST-` y las borran al terminar. Se ejecutan con `-m:1` porque los proyectos de pruebas comparten la misma base.

Prueba de extremo a extremo del login real (API y base reales, frontend en el puerto 5180):

```bash
cd tools/e2e && CLAVE_PRUEBA=<clave de prueba> node login-real.mjs
```

Pruebas de extremo a extremo de la entrada de datos (escenarios 1 a 4 del caso con la API y la base reales; el rate limit del login es de 5 por minuto, los guiones esperan solos):

```bash
cd tools/e2e
CLAVE_PRUEBA=<clave de prueba> node entrada-datos.mjs   # registrar usuario, equipo, préstamo y devolución, con capturas
CLAVE_PRUEBA=<clave de prueba> node axe-entrada.mjs     # axe (WCAG 2.2 AA) en 30 pantallas, claro y oscuro, 1280, 375 y 320 px
CLAVE_PRUEBA=<clave de prueba> node salida-datos.mjs      # escenarios 5 a 7: inventario, préstamos, dashboard, reportes (CSV e impresión) y movimientos, cada número contra la API
```

Medir la duplicación (jscpd; los parámetros y la política sobre los `using` de C# están en los archivos de configuración de la raíz):

```bash
npx jscpd@4 backend --config .jscpd.backend.json -o <salida>             # backend completo
npx jscpd@4 backend --config .jscpd.backend-sin-using.json -o <salida>   # sin las directivas using (se reportan las dos)
npx jscpd@4 frontend/src tools/e2e --config .jscpd.frontend.json -o <salida>
```
