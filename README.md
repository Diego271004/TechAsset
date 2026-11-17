# TechAsset

Sistema web de inventario y préstamo de equipos tecnológicos de Innovatech Solutions S.A.C. (caso práctico integrador del curso Construcción de Software). Backend en ASP.NET Core (.NET 8) con Clean Architecture, PostgreSQL y frontend en React + Vite.

> **Estado: Fase 0 (base).** Están el inicio de sesión, la gestión básica de usuarios y la estructura de capas. Equipos, préstamos, reportes y dashboard llegan en las fases siguientes. Este README se completa en la Fase 8.

```
backend/    TechAsset.Domain · .Application · .Infrastructure · .API y sus proyectos de pruebas
frontend/   React + Vite (JavaScript, CSS Modules con tokens de diseño)
database/   scripts SQL numerados, ejecutados con psql
tools/e2e/  pruebas de extremo a extremo (Playwright)
```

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
```

La aplicación se conecta con el rol `techasset_app` (sin privilegios de administración, sin `DELETE` ni DDL), nunca con `postgres`.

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

## Datos de prueba
`database/05_datos_prueba.sql` crea tres usuarios, uno por rol. La contraseña de los tres es la que se pasa en `password_prueba` al ejecutar el script (no se guarda en el repositorio). El dominio de los correos (`innovatech.com.pe`) es de ejemplo y se configura en `Autenticacion:DominioInstitucional`.

| Persona | Correo | Rol |
|---|---|---|
| Carla Rojas | carla.rojas@innovatech.com.pe | Administrador |
| Mario Huamán | mario.huaman@innovatech.com.pe | Responsable de Tecnología |
| Ana Torres | ana.torres@innovatech.com.pe | Colaborador |

## Pruebas
```bash
cd backend  && dotnet build TechAsset.sln && dotnet test TechAsset.sln
cd frontend && npm run build && npm run lint && npm run test
```
