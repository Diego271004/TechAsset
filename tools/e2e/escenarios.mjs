// Los 7 escenarios del caso, en el orden del caso, en UN solo comando contra la API, la base y el navegador reales, y UN informe.
//   1 registrar usuario · 2 registrar equipo · 3 registrar préstamo · 4 registrar devolución
//   5 consultar el inventario · 6 consultar préstamos (historial y activos) · 7 dashboard, reportes y movimientos
// Los pasos son los de los guiones entrada-datos.mjs (1 a 4) y salida-datos.mjs (5 a 7), que se ejecutan uno tras otro sobre
// la misma base; este guion los une, separa lo que hizo cada escenario y escribe la tabla del informe.
// Requiere la base en su estado inicial (node tools/demo/demo.mjs reiniciar-datos) y las dos aplicaciones en marcha.
// Uso:  node tools/demo/demo.mjs e2e escenarios.mjs        (o: CLAVE_PRUEBA=<clave> node escenarios.mjs)
// Salida: TechAsset_archivo/evidencias/escenarios/informe-escenarios.md y .json
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { RAIZ } from "./lib.mjs";

const aqui = dirname(fileURLToPath(import.meta.url));
const SALIDA = process.env.ESCENARIOS_SALIDA ?? resolve(RAIZ, "../TechAsset_archivo/evidencias/escenarios");
const ESPERA_LOGIN_MS = 65_000; // el login admite 5 intentos por minuto por IP: cada guion inicia sesión tres veces

const ESCENARIOS = [
  {
    n: 1,
    nombre: "Registrar un usuario",
    esperado:
      "El Administrador registra un usuario con nombres, apellidos, correo institucional, área, rol y contraseña inicial; los campos vacíos y el correo de otro dominio se rechazan junto al campo; un correo repetido da 409 (RN-08); el usuario aparece en el listado y puede iniciar sesión.",
    pruebas:
      "FlujosDelCasoTests.Escenario1_*; UsuarioServiceTests; UsuarioFormPage.test; UsuariosPage.test",
    capturas: "evidencias/entrada-datos/1-*",
  },
  {
    n: 2,
    nombre: "Registrar un equipo",
    esperado:
      "El Responsable registra un equipo con código patrimonial, nombre, categoría y marca; queda Disponible; un código repetido da 409 (RN-07) junto al campo; el equipo aparece en el inventario.",
    pruebas: "FlujosDelCasoTests.Escenario2_*; EquipoServiceTests; EquipoFormPage.test; EquiposPage.test",
    capturas: "evidencias/entrada-datos/2-*",
  },
  {
    n: 3,
    nombre: "Registrar un préstamo",
    esperado:
      "El Colaborador solicita un equipo Disponible; el Responsable lo aprueba (queda Activo y el equipo Prestado) o lo registra directo (S-31); un equipo ya prestado, en mantenimiento o dado de baja no se puede elegir (RN-01 a RN-03) y la devolución debe ser posterior (RN-04).",
    pruebas:
      "FlujosDelCasoTests.Escenarios_3_y_4_*; PrestamoServiceTests; FlujoDePrestamoBdTests; PrestamoFormPage.test; PrestamosPage.test",
    capturas: "evidencias/entrada-datos/3-*",
  },
  {
    n: 4,
    nombre: "Registrar una devolución",
    esperado:
      "El Responsable registra la devolución de un préstamo Activo con observaciones obligatorias (RN-10); el préstamo pasa a Devuelto y el equipo vuelve a Disponible; el historial lo muestra.",
    pruebas:
      "FlujosDelCasoTests.Escenarios_3_y_4_*; PrestamoServiceTests (Devolver_*); DevolucionPage.test",
    capturas: "evidencias/entrada-datos/4-*",
  },
  {
    n: 5,
    nombre: "Consultar el inventario",
    esperado:
      "Cualquier rol consulta el inventario con búsqueda, filtros combinables (estado, categoría, marca), orden y paginación en el servidor; el total, los chips y la URL reflejan la vista; el Colaborador solo lee.",
    pruebas:
      "FlujosDelCasoTests.Escenario5_*, Escenario5b_*; ListadosOrdenadosTests; Listados.salida.test",
    capturas: "evidencias/salida-datos/5-*",
  },
  {
    n: 6,
    nombre: "Consultar préstamos (historial y activos)",
    esperado:
      "El Responsable ve los préstamos activos por vencimiento con los vencidos marcados con texto, y el historial con texto y rango de fechas; el Colaborador solo ve los suyos.",
    pruebas:
      "FlujosDelCasoTests.Escenario6_*; ListadosOrdenadosTests.Prestamos_*; PrestamosPage.test",
    capturas: "evidencias/salida-datos/6-*",
  },
  {
    n: 7,
    nombre: "Dashboard, reportes y movimientos",
    esperado:
      "El Administrador ve los seis indicadores y los gráficos (con tabla alternativa) con las cifras de la API (S-20); exporta CSV con BOM y sin inyección de fórmulas; imprime; consulta los movimientos; el Responsable no ve movimientos.",
    pruebas:
      "FlujosDelCasoTests.Escenario7_*; ConsultasDeReportesTests; DashboardYReportes.test; csv.test",
    capturas: "evidencias/salida-datos/7-*",
  },
];

/** Corre un guion y devuelve su salida. */
function correr(guion) {
  console.log(`\n>>> ${guion}`);
  const r = spawnSync(process.execPath, [resolve(aqui, guion)], { cwd: aqui, encoding: "utf8", env: process.env, maxBuffer: 64 * 1024 * 1024 });
  process.stdout.write(r.stdout ?? "");
  if (r.stderr) process.stderr.write(r.stderr.split("\n").slice(0, 12).join("\n") + "\n");
  return { salida: r.stdout ?? "", codigo: r.status ?? 1 };
}

/** Parte la salida de un guion en secciones «== título» con sus líneas OK y FALLO. */
function secciones(salida) {
  const resultado = [];
  let actual = null;
  for (const linea of salida.split(/\r?\n/)) {
    const titulo = linea.match(/^== (.*)$/);
    if (titulo) {
      actual = { titulo: titulo[1], ok: [], fallos: [] };
      resultado.push(actual);
    } else if (actual && /^ {3}OK {2}/.test(linea)) actual.ok.push(linea.replace(/^ {3}OK {2}/, ""));
    else if (actual && /^ {3}FALLO {2}/.test(linea)) actual.fallos.push(linea.replace(/^ {3}FALLO {2}/, ""));
  }
  return resultado;
}

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
if (!process.env.CLAVE_PRUEBA) {
  console.error("Falta CLAVE_PRUEBA (usa: node tools/demo/demo.mjs e2e escenarios.mjs).");
  process.exit(2);
}

const inicio = new Date();
const primero = correr("entrada-datos.mjs");
console.log(`\n(espera de ${ESPERA_LOGIN_MS / 1000} s por el límite de intentos de inicio de sesión)`);
await esperar(ESPERA_LOGIN_MS);
const segundo = correr("salida-datos.mjs");
const todas = [...secciones(primero.salida), ...secciones(segundo.salida)];
const codigos = { "entrada-datos.mjs": primero.codigo, "salida-datos.mjs": segundo.codigo };

const filas = ESCENARIOS.map((e) => {
  const propias = todas.filter((s) => s.titulo.startsWith(`Escenario ${e.n}:`) || (e.n === 5 && s.titulo.startsWith("Teclado")));
  const ok = propias.flatMap((s) => s.ok);
  const fallos = propias.flatMap((s) => s.fallos);
  const capturas = ok.filter((t) => /\.png/.test(t)).map((t) => t.match(/([\w-]+\.png)/)?.[1]).filter(Boolean);
  return { ...e, pasos: ok.length + fallos.length, ok, fallos, capturasHechas: capturas, resultado: fallos.length === 0 && ok.length > 0 ? "CUMPLE" : "NO CUMPLE" };
});
const consola = todas.filter((s) => s.titulo === "Consola").flatMap((s) => [...s.ok, ...s.fallos.map((f) => `FALLO ${f}`)]);

let md = `# Informe de los 7 escenarios del caso\n\nGenerado el ${inicio.toISOString()} por \`tools/e2e/escenarios.mjs\` (API, base y navegador reales; sin interceptar ninguna ruta).\n\n`;
md += "| # | Escenario | Pasos comprobados | Resultado esperado | Resultado obtenido | Prueba que lo cubre | Captura |\n|---|---|---:|---|---|---|---|\n";
for (const f of filas) {
  md += `| ${f.n} | ${f.nombre} | ${f.pasos} | ${f.esperado} | **${f.resultado}**: ${f.ok.length} OK, ${f.fallos.length} fallos | ${f.pruebas} | ${f.capturas} (${f.capturasHechas.length} archivos) |\n`;
}
md += `\nErrores de consola del navegador: ${consola.join(" · ") || "no se registró la comprobación"}.\n\nCódigos de salida de los guiones: ${JSON.stringify(codigos)}.\n\n## Pasos por escenario\n`;
for (const f of filas) {
  md += `\n### ${f.n}. ${f.nombre}: ${f.resultado}\n\n${f.ok.map((t) => `- OK: ${t}`).join("\n")}\n${f.fallos.map((t) => `- FALLO: ${t}`).join("\n")}\n`;
}
mkdirSync(SALIDA, { recursive: true });
writeFileSync(resolve(SALIDA, "informe-escenarios.md"), md);
writeFileSync(resolve(SALIDA, "informe-escenarios.json"), JSON.stringify({ inicio, codigos, escenarios: filas.map(({ n, nombre, pasos, ok, fallos, resultado }) => ({ n, nombre, pasos, ok, fallos, resultado })), consola }, null, 2));

console.log("\n=== Resumen de los 7 escenarios ===");
for (const f of filas) console.log(`  ${f.n}. ${f.nombre.padEnd(44)} ${f.resultado}  (${f.ok.length} OK, ${f.fallos.length} fallos)`);
console.log(`\nInforme: ${resolve(SALIDA, "informe-escenarios.md")}`);
process.exit(filas.every((f) => f.resultado === "CUMPLE") && primero.codigo === 0 && segundo.codigo === 0 ? 0 : 1);
