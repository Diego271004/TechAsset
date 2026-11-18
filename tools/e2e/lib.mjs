// Utilidades comunes de las pruebas de extremo a extremo. Las claves llegan por variables de entorno.
import { createRequire } from "node:module";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const aqui = dirname(fileURLToPath(import.meta.url));
export const RAIZ = resolve(aqui, "../..");
export const BASE = process.env.E2E_BASE_URL ?? "http://localhost:5180";
export const API = process.env.E2E_API_URL ?? "http://localhost:5263";
export const CLAVE = process.env.CLAVE_PRUEBA;
export const CLAVE_ADMIN = process.env.CLAVE_ADMIN ?? CLAVE;
export const ANCHOS = {
  escritorio: { width: 1280, height: 900 },
  movil: { width: 375, height: 812 },
};

if (!CLAVE) {
  console.error(
    "Falta la variable de entorno CLAVE_PRUEBA (la contraseña de los usuarios de prueba).",
  );
  process.exit(2);
}

const NAVEGADORES = [
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
];

export const paso = (texto) => console.log(`\n== ${texto}`);
export const ok = (texto) => console.log(`   OK  ${texto}`);

// Las evidencias (capturas) van fuera del repositorio.
export const CARPETA_EVIDENCIAS = resolve(
  RAIZ,
  process.env.E2E_EVIDENCIAS ?? "../TechAsset_archivo/evidencias",
);

export function destinoSeguro(partes) {
  const solicitada = resolve(
    RAIZ,
    ...(Array.isArray(partes) ? partes : [partes]),
  );
  const permitida = resolve(CARPETA_EVIDENCIAS);
  if (solicitada === permitida || solicitada.startsWith(`${permitida}${sep}`))
    return solicitada;
  return permitida;
}

export function carpeta(...partes) {
  const ruta = destinoSeguro(partes);
  mkdirSync(ruta, { recursive: true });
  return ruta;
}

export async function abrirNavegador() {
  const ejecutable =
    process.env.E2E_NAVEGADOR ?? NAVEGADORES.find((ruta) => existsSync(ruta));
  if (!ejecutable) {
    throw new Error(
      "No se encontró Edge ni Chrome. Indica la ruta con la variable E2E_NAVEGADOR.",
    );
  }
  return chromium.launch({ executablePath: ejecutable, headless: true });
}

export async function nuevaPagina(
  navegador,
  ancho = "escritorio",
  sesion = null,
  tema = "claro",
) {
  const contexto = await navegador.newContext({
    locale: "es-PE",
    viewport: typeof ancho === "object" ? ancho : ANCHOS[ancho],
  });
  if (tema === "oscuro") {
    await contexto.addInitScript(() =>
      localStorage.setItem("techasset.tema", "oscuro"),
    );
  }
  if (sesion) {
    await contexto.addInitScript(
      (texto) => sessionStorage.setItem("techasset.sesion", texto),
      sesion,
    );
  }
  return contexto.newPage();
}

export async function iniciarSesion(pagina, correo, clave = CLAVE) {
  await pagina.goto(`${BASE}/login`);
  await pagina.getByLabel("Correo institucional").fill(correo);
  await pagina.getByLabel("Contraseña", { exact: true }).fill(clave);
  await pagina.getByRole("button", { name: "Ingresar" }).click();
}

export async function cerrarSesionPorMenu(pagina) {
  await pagina
    .getByRole("button", {
      name: /, (Administrador|Solicitante|Responsable de ambiente)$/,
    })
    .click();
  await pagina.getByRole("button", { name: "Cerrar sesión" }).click();
}

export const leerSesion = (pagina) =>
  pagina.evaluate(() => sessionStorage.getItem("techasset.sesion"));

export async function medirDesbordamiento(pagina) {
  return pagina.evaluate(() => ({
    ancho: document.documentElement.scrollWidth,
    visible: document.documentElement.clientWidth,
  }));
}

const resultados = [];
export const capturasConDesbordamiento = () =>
  resultados.filter((r) => r.desborda);

export async function capturar(pagina, destino, nombre, ancho) {
  await pagina.waitForTimeout(150); // deja terminar transiciones
  const medida = await medirDesbordamiento(pagina);
  const desborda = medida.ancho > medida.visible;
  const destinoPermitido = destinoSeguro(destino);
  // Los guiones ya pueden traer el ancho en el nombre («5-inventario-1280»): no se repite en el archivo.
  const base = nombre.endsWith(`-${ancho}`) ? nombre : `${nombre}-${ancho}`;
  mkdirSync(destinoPermitido, { recursive: true });
  await pagina.screenshot({
    path: resolve(destinoPermitido, `${base}.png`),
    fullPage: true,
  });
  resultados.push({ nombre: base, desborda });
  const detalle = `${medida.ancho}px de contenido en ${medida.visible}px visibles`;
  if (desborda)
    console.log(`   FALLO  ${base}: scroll horizontal (${detalle})`);
  else ok(`${base}.png sin scroll horizontal (${detalle})`);
}

export const registrarResultado = (nombre, desborda) =>
  resultados.push({ nombre, desborda });

export async function api(ruta, { metodo = "GET", token, cuerpo } = {}) {
  const respuesta = await fetch(`${API}${ruta}`, {
    method: metodo,
    headers: {
      Accept: "application/json",
      ...(cuerpo === undefined ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
  const texto = await respuesta.text();
  let data = null;
  try {
    data = texto ? JSON.parse(texto) : null;
  } catch {
    data = texto;
  }
  return { status: respuesta.status, data };
}

export const tokenDe = (sesionTexto) => JSON.parse(sesionTexto).token;

const dos = (n) => String(n).padStart(2, "0");

/** La fecha de hoy + `dias` (hora local): `texto` dd/mm/aaaa (lo que se escribe en el campo), `iso` aaaa-mm-dd (lo que usa la API). */
export function fechaRelativa(dias = 0) {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + dias);
  const [d, m, a] = [
    dos(fecha.getDate()),
    dos(fecha.getMonth() + 1),
    fecha.getFullYear(),
  ];
  return {
    texto: `${d}/${m}/${a}`,
    digitos: `${d}${m}${a}`,
    iso: `${a}-${m}-${d}`,
  };
}

export const esperar = (condicion, mensaje) => {
  if (!condicion) throw new Error(`No se cumplió: ${mensaje}`);
  ok(mensaje);
};

/** Las sesiones reales de los tres roles (claves admin, responsable y colaborador) y una función que da el token de cada una. */
export async function sesionesPorRol(navegador) {
  const { administrador, responsable, colaborador } = await iniciarSesionDeLosRoles(navegador);
  const sesiones = { admin: administrador, responsable, colaborador };
  return { sesiones, token: (rol) => tokenDe(sesiones[rol]) };
}

/** Todas las combinaciones tema × ancho que se miden, en el orden en que se recorren. */
export function* combinaciones(anchos) {
  for (const tema of ["claro", "oscuro"]) for (const ancho of anchos) yield [tema, ancho];
}

/** Los tres accesos «Iniciar sesión» de la landing (encabezado, portada y cierre) llevan al login. */
export async function comprobarAccesosDeLaLanding(pagina, verificar) {
  for (const [indice, lugar] of [[0, "encabezado"], [1, "portada"], [2, "cierre"]]) {
    await pagina.goto(BASE);
    await pagina.getByRole("link", { name: "Iniciar sesión" }).nth(indice).click();
    await pagina.waitForURL("**/login");
    verificar(true, `«Iniciar sesión» del ${lugar} -> /login`);
  }
}

export async function iniciarSesionDeLosRoles(navegador) {
  const sesiones = {};
  for (const [rol, correo] of [
    ["colaborador", "ana.torres@innovatech.com.pe"],
    ["administrador", "carla.rojas@innovatech.com.pe"],
    ["responsable", "mario.huaman@innovatech.com.pe"],
  ]) {
    const pagina = await nuevaPagina(navegador, "escritorio");
    await iniciarSesion(pagina, correo);
    await pagina.waitForURL("**/dashboard");
    sesiones[rol] = await leerSesion(pagina);
    await pagina.context().close();
  }
  return sesiones;
}

// ---------------------------------------------------------------------------------------------------------------------
// Utilidades compartidas por los guiones de comprobación (recorrido, login-real, entrada-datos, axe y axe-entrada).

/** Un verificador: `verificar(condición, texto)` imprime OK o FALLO y acumula los fallos. */
export function crearVerificador() {
  const fallos = [];
  const verificar = (condicion, texto) => {
    if (condicion) ok(texto);
    else {
      fallos.push(texto);
      console.log(`   FALLO  ${texto}`);
    }
  };
  return { verificar, fallos };
}

/** Termina el proceso con el resultado de las comprobaciones. */
export function terminar(fallos, mensajeExito) {
  if (fallos.length) {
    console.error(`\n${fallos.length} comprobación(es) fallaron`);
    process.exit(1);
  }
  console.log(`\n${mensajeExito}`);
}

/**
 * Un contexto nuevo con una página que registra los errores de consola y de la página en `errores`.
 * Los 4xx esperados de la API («Failed to load resource») no cuentan salvo que se pida lo contrario.
 */
export async function nuevaSesionConConsola(navegador, { sesion = null, permisos = [], ignorar = /Failed to load resource/ } = {}) {
  const contexto = await navegador.newContext({ locale: "es-PE", viewport: ANCHOS.escritorio });
  if (permisos.length) await contexto.grantPermissions(permisos, { origin: BASE });
  if (sesion) await contexto.addInitScript((t) => sessionStorage.setItem("techasset.sesion", t), sesion);
  const pagina = await contexto.newPage();
  const errores = [];
  pagina.on("pageerror", (e) => errores.push(e.message));
  pagina.on("console", (m) => m.type() === "error" && !ignorar.test(m.text()) && errores.push(m.text()));
  return { contexto, pagina, errores };
}

const rutaAxe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const ETIQUETAS_AXE = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** axe-core (WCAG 2.0, 2.1 y 2.2, A y AA) sobre la página; espera a que termine la animación de entrada (no mide contraste a media opacidad). */
export async function correrAxe(pagina) {
  await pagina.waitForTimeout(1000);
  await pagina.addScriptTag({ path: rutaAxe });
  return pagina.evaluate((etiquetas) => axe.run(document, { runOnly: { type: "tag", values: etiquetas } }), ETIQUETAS_AXE);
}

/** Registra el resultado de axe de una combinación en el informe, lo imprime y devuelve cuántas violaciones hubo. */
export function registrarAxe(informe, clave, resultado, extra = {}) {
  informe.push({
    pantalla: clave,
    violaciones: resultado.violations.map((v) => ({
      regla: v.id,
      impacto: v.impact,
      elementos: v.nodes.map((n) => n.target.join(" ")).slice(0, 5),
    })),
    ...extra,
    reglasAprobadas: resultado.passes.length,
  });
  paso(`${clave}: ${resultado.violations.length} violaciones (${resultado.passes.length} reglas aprobadas)`);
  for (const v of resultado.violations) {
    console.log(`   FALLO  ${v.id} (${v.impact}): ${v.help}`);
    for (const n of v.nodes.slice(0, 3)) console.log(`          ${n.target.join(" ")}`);
  }
  return resultado.violations.length;
}

/** Guarda el informe de axe en las evidencias y termina con código 1 si hubo violaciones. */
export function cerrarInformeAxe(carpetaDestino, informe, total, detalle) {
  const destino = destinoSeguro(carpetaDestino);
  mkdirSync(destino, { recursive: true });
  writeFileSync(resolve(destino, "axe-informe.json"), JSON.stringify(informe, null, 2));
  console.log(`\naxe: ${total} violaciones en ${informe.length} combinaciones${detalle}. Informe en ${destino}`);
  process.exit(total === 0 ? 0 : 1);
}

/** Captura la página completa: primero se agranda la ventana al alto del documento (así la barra y el menú fijos no se parten). */
export async function capturarPaginaCompleta(pagina, destino, nombre, ancho) {
  const vista = pagina.viewportSize();
  const alto = await pagina.evaluate(() => document.documentElement.scrollHeight);
  await pagina.setViewportSize({ width: vista.width, height: Math.max(vista.height, alto) });
  await capturar(pagina, destino, nombre, ancho);
  await pagina.setViewportSize(vista);
}

/** Abre una página con la sesión indicada y apunta en `errores` los errores de consola (los 4xx esperados no cuentan). */
export async function abrirRegistrandoConsola(navegador, errores, sesion, ruta, ancho = "escritorio", tema = "claro") {
  const pagina = await nuevaPagina(navegador, ancho, sesion, tema);
  pagina.on("pageerror", (e) => errores.push(`${ruta}: ${e.message}`));
  pagina.on(
    "console",
    (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errores.push(`${ruta}: ${m.text()}`),
  );
  await pagina.goto(`${BASE}${ruta}`);
  return pagina;
}

/** La comprobación final de todo guion: cero errores de consola en todos los recorridos. */
export function verificarConsola(verificar, errores) {
  paso("Consola");
  verificar(errores.length === 0, `cero errores de consola en todos los recorridos (${errores.length}${errores.length ? ": " + errores[0] : ""})`);
}
