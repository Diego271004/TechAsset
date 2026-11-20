// Presupuesto de peso y estabilidad de la landing, medidos sobre el build de producción (vite build + vite preview).
// Uso: CLAVE_PRUEBA=x E2E_BASE_URL=http://localhost:5181 node peso.mjs
// JS y CSS se miden comprimidos con gzip (como los sirve un servidor real); fuentes e imágenes, tal cual.
import { gzipSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { BASE, CARPETA_EVIDENCIAS, abrirNavegador, nuevaPagina } from "./lib.mjs";

// JS: 125 KB desde la landing con estante vivo (eran 120): el estante y la sección «por dentro» suman unos 3 KB y el bundle es único.
// El total sigue en 260 KB.
// Fase 9: las imágenes pasan de 5 a 12 KB porque la landing lleva el logo horizontal aprobado del kit de marca (11,3 KB: el
// nombre va convertido a trazos y no se vuelve a escribir con la fuente). El código protegido (menú, pantallas, aviso de sesión y
// borrador) se carga de forma diferida, así que el JS de la landing bajó de 127 a 111 KB y el total, de 226 a 205 KB.
const PRESUPUESTO_KB = { js: 125, css: 20, fuentes: 120, imagenes: 12, total: 260 };
const CLS_MAXIMO = 0.1;
const kb = (bytes) => Math.round((bytes / 1024) * 10) / 10;

const navegador = await abrirNavegador();
const pagina = await nuevaPagina(navegador, "escritorio", null, "claro");
const recursos = [];
pagina.on("response", async (respuesta) => {
  const url = new URL(respuesta.url());
  if (url.origin !== new URL(BASE).origin) {
    recursos.push({ url: respuesta.url(), tipo: "externo", bytes: 0 });
    return;
  }
  const cuerpo = await respuesta.body().catch(() => Buffer.alloc(0));
  const tipo = /\.js$/.test(url.pathname) ? "js" : /\.css$/.test(url.pathname) ? "css" : /\.woff2?$/.test(url.pathname) ? "fuentes" : /\.(png|jpe?g|webp|avif|gif|svg)$/.test(url.pathname) ? "imagenes" : "html";
  const bytes = tipo === "js" || tipo === "css" || tipo === "html" ? gzipSync(cuerpo).length : cuerpo.length;
  recursos.push({ url: url.pathname, tipo, bytes });
});

await pagina.addInitScript(() => {
  window.__cls = 0;
  new PerformanceObserver((lista) => {
    for (const e of lista.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
  }).observe({ type: "layout-shift", buffered: true });
});
await pagina.goto(BASE, { waitUntil: "networkidle" });
await pagina.getByRole("heading", { level: 1 }).waitFor();
await pagina.evaluate(() => document.fonts.ready);
await pagina.waitForTimeout(1500);
const cls = await pagina.evaluate(() => window.__cls);
await navegador.close();

const suma = (tipo) => recursos.filter((r) => r.tipo === tipo).reduce((a, r) => a + r.bytes, 0);
const medidas = { js: suma("js"), css: suma("css"), fuentes: suma("fuentes"), imagenes: suma("imagenes"), html: suma("html") };
const total = Object.values(medidas).reduce((a, b) => a + b, 0);
const externos = recursos.filter((r) => r.tipo === "externo");

const filas = [
  ["JS (gzip)", kb(medidas.js), PRESUPUESTO_KB.js],
  ["CSS (gzip)", kb(medidas.css), PRESUPUESTO_KB.css],
  ["Fuentes (woff2)", kb(medidas.fuentes), PRESUPUESTO_KB.fuentes],
  ["Imágenes (SVG propio)", kb(medidas.imagenes), PRESUPUESTO_KB.imagenes],
  ["Total transferido", kb(total), PRESUPUESTO_KB.total],
];
let falla = false;
console.log("Recurso              Medido (KB)  Presupuesto (KB)");
for (const [nombre, medido, limite] of filas) {
  const cumple = medido <= limite;
  if (!cumple) falla = true;
  console.log(`${nombre.padEnd(20)} ${String(medido).padStart(11)}  ${String(limite).padStart(16)}  ${cumple ? "OK" : "FALLO"}`);
}
console.log(`CLS (desplazamiento de diseño): ${cls.toFixed(4)} (máximo ${CLS_MAXIMO})  ${cls <= CLS_MAXIMO ? "OK" : "FALLO"}`);
console.log(`Peticiones a otros orígenes: ${externos.length}  ${externos.length === 0 ? "OK" : "FALLO"}`);
console.log("Fuentes cargadas:", recursos.filter((r) => r.tipo === "fuentes").map((r) => `${r.url.split("/").pop()} (${kb(r.bytes)} KB)`).join(", "));
if (cls > CLS_MAXIMO || externos.length || falla) falla = true;

const destino = resolve(CARPETA_EVIDENCIAS, "diseno");
mkdirSync(destino, { recursive: true });
writeFileSync(resolve(destino, "peso-landing.json"), JSON.stringify({ presupuestoKB: PRESUPUESTO_KB, medidoKB: Object.fromEntries(Object.entries(medidas).map(([k, v]) => [k, kb(v)])), totalKB: kb(total), cls, recursos }, null, 2));
process.exit(falla ? 1 : 0);
