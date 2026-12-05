# TechAsset en Windows, sin WSL: usa el PostgreSQL, el .NET 8 y el Node.js instalados en Windows.
#
#   powershell -ExecutionPolicy Bypass -File tools\windows\techasset.ps1 <comando>
#
#   iniciar           crea la base (si falta), compila y arranca la API (5263) y el frontend (5180)
#   reiniciar-datos   borra y vuelve a crear la base con los datos de prueba (00 a 07); si la API corre, la reinicia
#   probar-backend    ejecuta todas las pruebas del backend contra esa base; falla si alguna falla o se omite
#   clave             muestra la clave de los usuarios de prueba
#   estado            dice qué está en marcha
#   detener           detiene la API y el frontend iniciados por este script
#
# Variables opcionales: PGPASSWORD (clave del usuario postgres; si falta, se pide una vez y no se guarda),
# TECHASSET_PGPORT (puerto de PostgreSQL, por defecto 5432), TECHASSET_PSQL (ruta de psql.exe si no está en el PATH).
# Las claves de la aplicación se generan al azar y se guardan en %LOCALAPPDATA%\TechAsset, fuera del repositorio.
param(
    [Parameter(Position = 0)][string]$Comando = 'ayuda'
)

$ErrorActionPreference = 'Stop'
$Raiz = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$Sec = Join-Path $env:LOCALAPPDATA 'TechAsset'
$PgPuerto = if ($env:TECHASSET_PGPORT) { $env:TECHASSET_PGPORT } else { '5432' }
$ApiPuerto = 5263
$WebPuerto = 5180
$Api = Join-Path $Raiz 'backend\TechAsset.API'
$Frontend = Join-Path $Raiz 'frontend'
$BaseDatos = Join-Path $Raiz 'database'

function Fallar([string]$mensaje) {
    Write-Host "ERROR: $mensaje" -ForegroundColor Red
    exit 1
}

function Aviso([string]$mensaje) { Write-Host $mensaje -ForegroundColor Cyan }

# ---------------------------------------------------------------- requisitos

function Buscar-Psql {
    if ($env:TECHASSET_PSQL) { return $env:TECHASSET_PSQL }
    $enPath = Get-Command psql.exe -ErrorAction SilentlyContinue
    if ($enPath) { return $enPath.Source }
    $instalados = Get-ChildItem 'C:\Program Files\PostgreSQL\*\bin\psql.exe' -ErrorAction SilentlyContinue |
        Sort-Object { [int]($_.Directory.Parent.Name -replace '\D.*$', '') } -Descending
    if ($instalados) { return $instalados[0].FullName }
    Fallar 'no se encontró psql.exe. Instala PostgreSQL 16 o superior, o indica la ruta en TECHASSET_PSQL.'
}

function Comprobar-Requisitos {
    if (-not (Get-Command dotnet -ErrorAction SilentlyContinue)) {
        Fallar 'falta el SDK de .NET 8 (https://dotnet.microsoft.com/download/dotnet/8.0).'
    }
    $sdks = (& dotnet --list-sdks) -join "`n"
    if ($sdks -notmatch '(?m)^8\.') { Fallar 'falta el SDK de .NET 8 (hay otros SDK, pero el proyecto usa net8.0).' }
    if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Fallar 'falta Node.js 20 o superior (https://nodejs.org).' }
    $versionNode = [int]((& node --version) -replace '^v(\d+).*$', '$1')
    if ($versionNode -lt 20) { Fallar "Node.js $versionNode es antiguo: se necesita la versión 20 o superior." }
    $script:Psql = Buscar-Psql
}

# ---------------------------------------------------------------- claves (fuera del repositorio)

function Texto-Aleatorio([int]$largo) {
    $letras = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
    $bytes = New-Object byte[] $largo
    $generador = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $generador.GetBytes($bytes)
    -join ($bytes | ForEach-Object { $letras[$_ % $letras.Length] })
}

function Leer-Clave([string]$nombre) { (Get-Content -Raw -Path (Join-Path $Sec $nombre)).Trim() }

function Asegurar-Secretos {
    New-Item -ItemType Directory -Force -Path $Sec | Out-Null
    $archivos = @{
        'app_password.txt' = { Texto-Aleatorio 24 }
        'jwt.txt'          = { Texto-Aleatorio 64 }
        # Letras y números, como exige la regla de contraseñas de la aplicación.
        'clave_prueba.txt' = { 'Td' + (Texto-Aleatorio 12) + '9a' }
    }
    foreach ($nombre in $archivos.Keys) {
        $ruta = Join-Path $Sec $nombre
        if (-not (Test-Path $ruta) -or (Get-Item $ruta).Length -eq 0) {
            Set-Content -Path $ruta -Value (& $archivos[$nombre]) -NoNewline -Encoding ascii
        }
    }
}

# La clave de postgres solo vive en esta sesión de PowerShell: nunca se escribe en disco.
function Asegurar-ClavePostgres {
    if ($env:PGPASSWORD) { return }
    $segura = Read-Host "Clave del usuario postgres de PostgreSQL (puerto $PgPuerto)" -AsSecureString
    $puntero = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($segura)
    try { $env:PGPASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($puntero) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($puntero) }
}

# ---------------------------------------------------------------- base de datos

function Ejecutar-Psql([string]$base, [string]$script, [string[]]$variables = @(), [switch]$Silencioso) {
    $argumentos = @('-h', 'localhost', '-p', $PgPuerto, '-U', 'postgres', '-d', $base, '-v', 'ON_ERROR_STOP=1', '-X', '-q')
    foreach ($variable in $variables) { $argumentos += @('-v', $variable) }
    $argumentos += @('-f', (Join-Path $BaseDatos $script))
    $anterior = $env:PGOPTIONS
    if ($Silencioso) { $env:PGOPTIONS = '-c client_min_messages=warning' }
    $ErrorActionPreference = 'Continue'
    $salida = & $script:Psql @argumentos 2>&1
    $codigo = $LASTEXITCODE
    $ErrorActionPreference = 'Stop'
    $env:PGOPTIONS = $anterior
    $salida | ForEach-Object { "$_" } | Where-Object { $_ -match 'ERROR|FALLO|pasaron|verificados' } | ForEach-Object { Write-Host "   $_" }
    if ($codigo -ne 0) { Fallar "psql falló en $script (código $codigo)." }
}

function Probar-Conexion {
    $ErrorActionPreference = 'Continue'
    & $script:Psql -h localhost -p $PgPuerto -U postgres -d postgres -X -Atc 'SELECT 1' 2>&1 | Out-Null
    $codigo = $LASTEXITCODE
    $ErrorActionPreference = 'Stop'
    if ($codigo -ne 0) {
        Fallar "no se pudo entrar a PostgreSQL en localhost:$PgPuerto como postgres. Revisa que el servicio esté en marcha y la clave."
    }
}

function Existe-Base {
    $ErrorActionPreference = 'Continue'
    $resultado = & $script:Psql -h localhost -p $PgPuerto -U postgres -d postgres -X -Atc "SELECT 1 FROM pg_database WHERE datname = 'TechAssetDB'" 2>$null
    $ErrorActionPreference = 'Stop'
    return ("$resultado".Trim() -eq '1')
}

function Crear-Base {
    Aviso "Creando la base TechAssetDB en localhost:$PgPuerto (scripts 00 a 05)…"
    Ejecutar-Psql 'postgres' '00_eliminar_bd.sql' -Silencioso
    Ejecutar-Psql 'postgres' '01_crear_bd.sql' -Silencioso
    Ejecutar-Psql 'postgres' '02_crear_rol.sql' @("app_password=$(Leer-Clave 'app_password.txt')") -Silencioso
    Ejecutar-Psql 'TechAssetDB' '03_crear_tablas.sql' -Silencioso
    Ejecutar-Psql 'TechAssetDB' '04_permisos.sql' -Silencioso
    Ejecutar-Psql 'TechAssetDB' '05_datos_prueba.sql' @("password_prueba=$(Leer-Clave 'clave_prueba.txt')") -Silencioso
    Aviso 'Verificando (06) y probando las restricciones (07, se deshace con ROLLBACK)…'
    Ejecutar-Psql 'TechAssetDB' '06_verificacion.sql'
    Ejecutar-Psql 'TechAssetDB' '07_pruebas_restricciones.sql'
    # La base guarda la clave de prueba con la que se creó: si la clave cambia, hay que recrearla.
    Set-Content -Path (Join-Path $Sec 'base_creada.txt') -Value (Leer-Clave 'clave_prueba.txt') -NoNewline -Encoding ascii
}

function Asegurar-Base {
    $marca = Join-Path $Sec 'base_creada.txt'
    $vigente = (Test-Path $marca) -and ((Get-Content -Raw $marca).Trim() -eq (Leer-Clave 'clave_prueba.txt'))
    if ((Existe-Base) -and $vigente) { Aviso 'La base TechAssetDB ya existe.'; return }
    Crear-Base
}

# ---------------------------------------------------------------- procesos

function Responde([string]$url) {
    try { Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 3 | Out-Null; return $true }
    catch { return [bool]($_.Exception.Response -and [int]$_.Exception.Response.StatusCode -lt 500) }
}

function Esperar([string]$url, [string]$nombre, $proceso, [string]$registro) {
    for ($i = 0; $i -lt 90; $i++) {
        if (Responde $url) { return }
        if ($proceso.HasExited) { Fallar "$nombre terminó al arrancar (ver $registro)." }
        Start-Sleep -Seconds 1
    }
    Fallar "$nombre no respondió en 90 s (ver $registro)."
}

# Lanza un proceso oculto que sigue vivo al cerrar este script. Va por cmd /c con la redirección de cmd (sin heredar
# las salidas de PowerShell): así quien llame al script no queda esperando a que la API o el frontend terminen.
function Lanzar([string]$nombre, [string]$comando, [string]$carpeta) {
    $registro = Join-Path $Sec "$nombre.log"
    $proceso = Start-Process -FilePath $env:ComSpec -ArgumentList "/d /s /c `"$comando > `"$registro`" 2>&1`"" `
        -WorkingDirectory $carpeta -WindowStyle Hidden -PassThru
    Set-Content -Path (Join-Path $Sec "$nombre.pid") -Value $proceso.Id -Encoding ascii
    return $proceso
}

function Proceso-Guardado([string]$nombre) {
    $archivo = Join-Path $Sec "$nombre.pid"
    if (-not (Test-Path $archivo)) { return $null }
    Get-Process -Id ([int](Get-Content -Raw $archivo)) -ErrorAction SilentlyContinue
}

function Iniciar-Api {
    if ((Proceso-Guardado 'api') -and (Responde "http://localhost:$ApiPuerto/api/salud")) { Aviso 'La API ya está en marcha.'; return }
    if (Responde "http://localhost:$ApiPuerto/api/salud") { Fallar "el puerto $ApiPuerto ya está ocupado por otro proceso." }
    Aviso 'Compilando la API…'
    $ErrorActionPreference = 'Continue'
    & dotnet build (Join-Path $Api 'TechAsset.API.csproj') -c Debug -v q --nologo 2>&1 | Where-Object { "$_" -match ': error ' } | ForEach-Object { Write-Host "   $_" }
    $codigo = $LASTEXITCODE
    $ErrorActionPreference = 'Stop'
    if ($codigo -ne 0) { Fallar 'la API no compila.' }

    # Los secretos van a user-secrets (perfil del usuario), nunca a appsettings.json.
    $conexion = "Host=localhost;Port=$PgPuerto;Database=TechAssetDB;Username=techasset_app;Password=$(Leer-Clave 'app_password.txt')"
    & dotnet user-secrets set 'ConnectionStrings:TechAssetDB' $conexion --project (Join-Path $Api 'TechAsset.API.csproj') | Out-Null
    & dotnet user-secrets set 'Jwt:Key' (Leer-Clave 'jwt.txt') --project (Join-Path $Api 'TechAsset.API.csproj') | Out-Null

    $env:ASPNETCORE_ENVIRONMENT = 'Development'
    $env:ASPNETCORE_URLS = "http://localhost:$ApiPuerto"
    $proceso = Lanzar 'api' 'dotnet bin\Debug\net8.0\TechAsset.API.dll' $Api
    Esperar "http://localhost:$ApiPuerto/api/salud" 'La API' $proceso (Join-Path $Sec 'api.log')
    Aviso "API en marcha: http://localhost:$ApiPuerto/swagger"
}

function Iniciar-Frontend {
    if ((Proceso-Guardado 'frontend') -and (Responde "http://localhost:$WebPuerto")) { Aviso 'El frontend ya está en marcha.'; return }
    if (Responde "http://localhost:$WebPuerto") { Fallar "el puerto $WebPuerto ya está ocupado por otro proceso." }
    if (-not (Test-Path (Join-Path $Frontend 'node_modules'))) {
        Aviso 'Instalando las dependencias del frontend (npm ci)…'
        Push-Location $Frontend
        try { & npm.cmd ci; if ($LASTEXITCODE -ne 0) { Fallar 'npm ci falló.' } } finally { Pop-Location }
    }
    $proceso = Lanzar 'frontend' 'node node_modules\vite\bin\vite.js' $Frontend
    Esperar "http://localhost:$WebPuerto" 'El frontend' $proceso (Join-Path $Sec 'frontend.log')
    Aviso "Frontend en marcha: http://localhost:$WebPuerto"
}

function Detener([string[]]$nombres = @('frontend', 'api')) {
    foreach ($nombre in $nombres) {
        $proceso = Proceso-Guardado $nombre
        # /T detiene también los procesos hijos (cmd lanza dotnet o node).
        if ($proceso) { & taskkill.exe /PID $proceso.Id /T /F | Out-Null; Write-Host "Detenido: $nombre (PID $($proceso.Id))." }
        else { Write-Host "No hay $nombre iniciado por este script." }
        Remove-Item -Force -ErrorAction SilentlyContinue (Join-Path $Sec "$nombre.pid")
    }
}

# ---------------------------------------------------------------- pruebas del backend

function Probar-Backend {
    $env:TECHASSET_TEST_DB = "Host=localhost;Port=$PgPuerto;Database=TechAssetDB;Username=techasset_app;Password=$(Leer-Clave 'app_password.txt')"
    $env:TECHASSET_TEST_DB_ADMIN = "Host=localhost;Port=$PgPuerto;Database=TechAssetDB;Username=postgres;Password=$($env:PGPASSWORD)"
    $env:TECHASSET_TEST_PASSWORD = Leer-Clave 'clave_prueba.txt'
    $solucion = Join-Path $Raiz 'backend\TechAsset.sln'
    # El resumen se lee del texto de dotnet test: se fija en inglés para que no dependa del idioma de Windows.
    $env:DOTNET_CLI_UI_LANGUAGE = 'en'
    $env:VSLANG = '1033'
    Aviso 'Compilando y ejecutando las pruebas del backend…'
    $ErrorActionPreference = 'Continue'
    $salida = & dotnet test $solucion -m:1 --nologo 2>&1 | ForEach-Object { "$_" }
    $ErrorActionPreference = 'Stop'
    $resumenes = $salida | Where-Object { $_ -match '^\s*(Passed|Failed)!' }
    $salida | Where-Object { $_ -match 'error|\[FAIL\]|^\s*(Passed|Failed)!' } | ForEach-Object { Write-Host "   $_" }
    $sumar = { param($campo) ($resumenes | ForEach-Object { if ($_ -match "${campo}:\s*(\d+)") { [int]$Matches[1] } } | Measure-Object -Sum).Sum }
    $pasadas = & $sumar 'Passed'; $fallidas = & $sumar 'Failed'; $omitidas = & $sumar 'Skipped'
    Write-Host ''
    Write-Host "== Resumen: $(@($resumenes).Count) proyectos de prueba · pasaron $pasadas · fallaron $fallidas · omitidas $omitidas =="
    if (@($resumenes).Count -lt 4) { Fallar 'se esperaban 4 proyectos de prueba (¿no compiló?).' }
    if ($fallidas -gt 0) { Fallar 'hay pruebas fallidas.' }
    if ($omitidas -gt 0) { Fallar 'hay pruebas omitidas: una omitida no cuenta como éxito.' }
    Write-Host 'OK: todas las pruebas del backend pasaron, sin omitidas.' -ForegroundColor Green
}

# ---------------------------------------------------------------- comandos

function Mostrar-Usuarios {
    Write-Host ''
    Write-Host "Abre http://localhost:$WebPuerto e inicia sesión con la clave de prueba: $(Leer-Clave 'clave_prueba.txt')"
    Write-Host '  Administrador:              carla.rojas@innovatech.com.pe'
    Write-Host '  Responsable de Tecnología:  mario.huaman@innovatech.com.pe'
    Write-Host '  Colaborador:                ana.torres@innovatech.com.pe'
    Write-Host '  Deshabilitado (no entra):   miguel.soto@innovatech.com.pe'
}

switch ($Comando) {
    'iniciar' {
        Comprobar-Requisitos; Asegurar-Secretos; Asegurar-ClavePostgres; Probar-Conexion
        Asegurar-Base; Iniciar-Api; Iniciar-Frontend; Mostrar-Usuarios
    }
    'reiniciar-datos' {
        Comprobar-Requisitos; Asegurar-Secretos; Asegurar-ClavePostgres; Probar-Conexion
        # Recrear la base corta las conexiones que la API tiene abiertas: si está en marcha, se reinicia con la base nueva.
        $apiEnMarcha = [bool](Proceso-Guardado 'api')
        if ($apiEnMarcha) { Detener @('api') }
        Crear-Base
        if ($apiEnMarcha) { Iniciar-Api }
    }
    'probar-backend' {
        Comprobar-Requisitos; Asegurar-Secretos; Asegurar-ClavePostgres; Probar-Conexion; Asegurar-Base; Probar-Backend
    }
    'clave' { Asegurar-Secretos; Leer-Clave 'clave_prueba.txt' }
    'estado' {
        Write-Host "API      (http://localhost:$ApiPuerto): $(if (Responde "http://localhost:$ApiPuerto/api/salud") { 'en marcha' } else { 'detenida' })"
        Write-Host "Frontend (http://localhost:$WebPuerto): $(if (Responde "http://localhost:$WebPuerto") { 'en marcha' } else { 'detenido' })"
    }
    'detener' { Detener }
    default {
        Get-Content $PSCommandPath -Encoding UTF8 | Select-Object -Skip 1 -First 12 | ForEach-Object { $_ -replace '^# ?', '' }
    }
}
