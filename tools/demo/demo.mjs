// Arranque único de TechAsset para la sustentación: PostgreSQL + API + frontend, con los datos de prueba.
//
//   node tools/demo/demo.mjs iniciar          deja todo funcionando (crea lo que falte, sin pasos manuales)
//   node tools/demo/demo.mjs reiniciar-datos  vuelve los datos a su estado inicial (detiene y vuelve a iniciar la API)
//   node tools/demo/demo.mjs estado           dice qué está en marcha
//   node tools/demo/demo.mjs detener [todo]   detiene la API y el frontend (con «todo», también PostgreSQL)
//   node tools/demo/demo.mjs clave            imprime la clave de los usuarios de prueba
//   node tools/demo/demo.mjs e2e <guion>      corre un guion de tools/e2e (por ejemplo: escenarios.mjs) con esa clave
//
// Ruta de la demostración (ver el README, «Ejecutar»): UNA instancia de PostgreSQL 18 dentro de WSL; la API corre en WSL
// (Smart App Control de Windows bloquea los binarios .NET compilados en Windows) y el frontend corre en Windows y llega a
// la API por localhost:5263. La base de Windows (puerto 5432) NO participa: desde WSL no es alcanzable.
// Solo detiene lo que este script inició, por PID: nunca por nombre.
import { spawn, spawnSync, execFileSync } from "node:child_process";
import { existsSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const aqui = dirname(fileURLToPath(import.meta.url));
const RAIZ = resolve(aqui, "../..");
const ESTADO = resolve(aqui, ".estado");
const PUERTO_API = 5263;
const PUERTO_WEB = 5180;
const distro = process.env.TECHASSET_WSL_DISTRO ? ["-d", process.env.TECHASSET_WSL_DISTRO] : [];

const wsl = (argumentos, opciones = {}) =>
  spawnSync("wsl.exe", [...distro, ...argumentos], { encoding: "utf8", ...opciones });
const aRutaWsl = (ruta) => execFileSync("wsl.exe", [...distro, "wslpath", "-a", ruta.replaceAll("\\", "/")], { encoding: "utf8" }).trim();
const REPO_WSL = (() => {
  try {
    return aRutaWsl(RAIZ);
  } catch {
    console.error("No se pudo usar WSL (wsl.exe). Instala WSL con una distribución Ubuntu: ver el README, «Requisitos».");
    process.exit(2);
  }
})();

/** Corre un script de tools/demo/wsl mostrando su salida; si falla, termina con su código. */
function script(nombre, argumentos = []) {
  const ruta = `${REPO_WSL}/tools/demo/wsl/${nombre}`;
  const entorno = ["env", `TECHASSET_REPO=${REPO_WSL}`, ...["TECHASSET_SEC", "TECHASSET_PGDATA", "TECHASSET_PGPORT", "TECHASSET_COPIA"]
    .filter((v) => process.env[v]).map((v) => `${v}=${process.env[v]}`)];
  const resultado = spawnSync("wsl.exe", [...distro, "--", ...entorno, "bash", ruta, ...argumentos], { stdio: "inherit" });
  if (resultado.status !== 0) process.exit(resultado.status ?? 1);
}
function salida(nombre, argumentos = []) {
  const ruta = `${REPO_WSL}/tools/demo/wsl/${nombre}`;
  const entorno = ["env", `TECHASSET_REPO=${REPO_WSL}`, ...["TECHASSET_SEC", "TECHASSET_PGDATA", "TECHASSET_PGPORT", "TECHASSET_COPIA"]
    .filter((v) => process.env[v]).map((v) => `${v}=${process.env[v]}`)];
  return wsl(["--", ...entorno, "bash", ruta, ...argumentos]).stdout.trim();
}

const responde = (url) => fetch(url, { signal: AbortSignal.timeout(2500) }).then((r) => r.ok || r.status < 500, () => false);
async function esperarA(url, nombre, segundos = 60) {
  for (let i = 0; i < segundos; i++) {
    if (await responde(url)) return;
    await new Promise((r) => setTimeout(r, 1000));
  }
  console.error(`ERROR: ${nombre} no respondió en ${segundos} s (${url}).`);
  process.exit(1);
}

const archivoPid = resolve(ESTADO, "frontend.pid");
const vivo = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};
const pidFrontend = () => (existsSync(archivoPid) ? Number(readFileSync(archivoPid, "utf8")) : null);

async function iniciarFrontend() {
  const actual = pidFrontend();
  if (actual && vivo(actual) && (await responde(`http://localhost:${PUERTO_WEB}`))) {
    console.log(`El frontend ya está en marcha (PID ${actual}).`);
    return;
  }
  if (await responde(`http://localhost:${PUERTO_WEB}`)) {
    console.error(`ERROR: el puerto ${PUERTO_WEB} ya responde y no es un frontend iniciado por este script: libéralo primero.`);
    process.exit(1);
  }
  const frontend = resolve(RAIZ, "frontend");
  if (!existsSync(resolve(frontend, "node_modules"))) {
    console.log("Instalando las dependencias del frontend (npm ci)…");
    const npm = spawnSync(process.platform === "win32" ? "npm.cmd" : "npm", ["ci"], { cwd: frontend, stdio: "inherit", shell: process.platform === "win32" });
    if (npm.status !== 0) process.exit(npm.status ?? 1);
  }
  mkdirSync(ESTADO, { recursive: true });
  const registro = openSync(resolve(ESTADO, "frontend.log"), "w");
  // Se lanza el binario de vite con node (sin npm ni cmd): el PID guardado es el del propio servidor.
  const hijo = spawn(process.execPath, [resolve(frontend, "node_modules/vite/bin/vite.js")], {
    cwd: frontend,
    detached: true,
    stdio: ["ignore", registro, registro],
    windowsHide: true,
  });
  hijo.unref();
  writeFileSync(archivoPid, String(hijo.pid));
  await esperarA(`http://localhost:${PUERTO_WEB}`, "El frontend");
  console.log(`Frontend en marcha: http://localhost:${PUERTO_WEB} (PID ${hijo.pid})`);
}

function detenerFrontend() {
  const pid = pidFrontend();
  if (pid && vivo(pid)) {
    process.kill(pid);
    console.log(`Frontend detenido (PID ${pid}).`);
  } else console.log("No hay un frontend iniciado por este script.");
  rmSync(archivoPid, { force: true });
}

function resumen() {
  console.log("\n=== TechAsset está listo ===");
  console.log(`  Aplicación:  http://localhost:${PUERTO_WEB}`);
  console.log(`  API:         http://localhost:${PUERTO_API}/api/salud`);
  console.log("  Usuarios de prueba (la clave se imprime con: node tools/demo/demo.mjs clave):");
  for (const linea of salida("base.sh", ["usuarios"]).split("\n")) console.log(`    ${linea}`);
  console.log("  Datos iniciales de nuevo:  node tools/demo/demo.mjs reiniciar-datos");
  console.log("  Detener todo:              node tools/demo/demo.mjs detener");
}

const [orden, ...resto] = process.argv.slice(2);
switch (orden) {
  case "iniciar":
    script("instancia.sh");
    script("base.sh", ["asegurar", "verificar"]);
    script("api.sh");
    await iniciarFrontend();
    resumen();
    break;
  case "reiniciar-datos":
    script("detener.sh");
    script("instancia.sh");
    script("base.sh", ["recrear"]);
    script("api.sh");
    await iniciarFrontend();
    console.log("\nDatos de prueba en su estado inicial.");
    break;
  case "estado": {
    console.log(`API (${PUERTO_API}):       ${(await responde(`http://localhost:${PUERTO_API}/api/salud`)) ? "responde" : "no responde"}`);
    console.log(`Frontend (${PUERTO_WEB}): ${(await responde(`http://localhost:${PUERTO_WEB}`)) ? "responde" : "no responde"}`);
    break;
  }
  case "detener":
    detenerFrontend();
    script("detener.sh", resto.includes("todo") ? ["todo"] : []);
    break;
  case "clave":
    console.log(salida("clave.sh"));
    break;
  case "e2e": {
    const guion = resto[0];
    if (!guion) {
      console.error("Uso: node tools/demo/demo.mjs e2e <guion.mjs>");
      process.exit(2);
    }
    const clave = salida("clave.sh");
    const resultado = spawnSync(process.execPath, [resolve(RAIZ, "tools/e2e", guion), ...resto.slice(1)], {
      cwd: resolve(RAIZ, "tools/e2e"),
      stdio: "inherit",
      env: { ...process.env, CLAVE_PRUEBA: clave },
    });
    process.exit(resultado.status ?? 1);
    break;
  }
  default:
    console.error("Uso: node tools/demo/demo.mjs iniciar | reiniciar-datos | estado | detener [todo] | clave | e2e <guion>");
    process.exit(2);
}
