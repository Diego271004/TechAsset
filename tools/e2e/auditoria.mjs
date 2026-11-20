// Auditoría visual: entra con cada rol, recorre las pantallas a 1280 y a 375 px, saca captura de página completa y detecta lo que
// se ve mal sin mirar: scroll horizontal, elementos que se salen del borde, textos cortados por overflow y celdas con el texto
// partido en muchas líneas. Uso: node auditoria.mjs <carpeta de salida> [claro|oscuro]
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { BASE, abrirNavegador, nuevaPagina, sesionesPorRol } from "./lib.mjs";

const salida = process.argv[2];
const tema = process.argv[3] ?? "claro";
mkdirSync(salida, { recursive: true });

const ANCHOS = { escritorio: { width: 1280, height: 800 }, movil: { width: 375, height: 812 } };
const PANTALLAS = [
  ["login", null, "/login"],
  ["inicio-admin", "admin", "/dashboard"],
  ["inicio-responsable", "responsable", "/dashboard"],
  ["inicio-colaborador", "colaborador", "/dashboard"],
  ["usuarios", "admin", "/usuarios"],
  ["usuario-nuevo", "admin", "/usuarios/nuevo"],
  ["equipos-responsable", "responsable", "/equipos"],
  ["equipos-colaborador", "colaborador", "/equipos"],
  ["equipo-nuevo", "responsable", "/equipos/nuevo"],
  ["prestamos-responsable", "responsable", "/prestamos"],
  ["prestamos-activos", "responsable", "/prestamos?estado=Activo"],
  ["prestamos-colaborador", "colaborador", "/prestamos"],
  ["prestamo-nuevo-colaborador", "colaborador", "/prestamos/nuevo"],
  ["prestamo-nuevo-responsable", "responsable", "/prestamos/nuevo"],
  ["reportes", "admin", "/reportes"],
  ["movimientos", "admin", "/movimientos"],
  ["ayuda", "colaborador", "/ayuda"],
];

/** Lo que se ve mal, calculado en el navegador. */
function revisar() {
  const hallazgos = [];
  const ancho = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > ancho + 1) hallazgos.push(`scroll horizontal de página: ${document.documentElement.scrollWidth} px en ${ancho}`);
  const nombre = (e) => `${e.tagName.toLowerCase()}${e.className && typeof e.className === "string" ? "." + e.className.split(" ")[0] : ""} «${(e.textContent || "").trim().slice(0, 28)}»`;
  const vistos = new Set();
  for (const e of document.querySelectorAll("main *")) {
    const r = e.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    // El texto solo para lectores de pantalla (clase solo-lector) y los títulos de tabla (caption) se recortan a propósito.
    if (e.classList.contains("solo-lector") || e.tagName === "CAPTION") continue;
    const estilo = getComputedStyle(e);
    if (estilo.visibility === "hidden" || estilo.display === "none") continue;
    // Se sale del borde derecho de la ventana (salvo lo que tiene su propio scroll horizontal).
    if (r.right > ancho + 1 && !e.closest("[data-scroll-propio], .envoltura")) {
      const clave = nombre(e);
      if (!vistos.has(clave)) { vistos.add(clave); hallazgos.push(`se sale por la derecha (${Math.round(r.right)} > ${ancho}): ${clave}`); }
    }
    // Texto cortado por overflow (puntos suspensivos o recorte).
    if (e.children.length === 0 && e.scrollWidth > e.clientWidth + 2 && ["hidden", "clip"].includes(estilo.overflowX) && estilo.textOverflow !== "ellipsis") {
      hallazgos.push(`texto recortado: ${nombre(e)}`);
    }
    if (e.scrollWidth > e.clientWidth + 2 && estilo.textOverflow === "ellipsis") hallazgos.push(`texto con puntos suspensivos: ${nombre(e)}`);
    // Celdas de tabla con el texto partido en 3 o más líneas.
    if (e.tagName === "TD" || e.tagName === "TH") {
      const linea = parseFloat(estilo.lineHeight) || parseFloat(estilo.fontSize) * 1.3;
      const texto = e.firstElementChild ?? e;
      const alto = texto.getBoundingClientRect().height;
      if (e.children.length <= 2 && alto / linea >= 3.2 && (e.textContent || "").trim().length > 0 && !e.querySelector("button, a")) hallazgos.push(`celda con el texto en ${Math.round(alto / linea)} líneas: ${nombre(e)}`);
    }
  }
  return [...new Set(hallazgos)].slice(0, 14);
}

const SOLO = process.env.AUD_SOLO?.split(",");
const nav = await abrirNavegador();
const { sesiones } = SOLO?.every((id) => id === "login") ? { sesiones: {} } : await sesionesPorRol(nav);
const informe = {};
for (const [id, rol, ruta] of PANTALLAS) {
  if (SOLO && !SOLO.includes(id)) continue;
  for (const [tamano, vista] of Object.entries(ANCHOS)) {
    const p = await nuevaPagina(nav, vista, rol ? sesiones[rol] : null, tema);
    await p.goto(`${BASE}${ruta}`);
    await p.getByRole("heading", { level: 1 }).first().waitFor();
    await p.waitForTimeout(900);
    const hallazgos = await p.evaluate(revisar);
    await p.screenshot({ path: path.join(salida, `${id}-${tamano}.png`), fullPage: true });
    informe[`${id}-${tamano}`] = hallazgos;
    console.log(`${hallazgos.length ? "!!" : "ok"} ${id} ${tamano}${hallazgos.length ? `: ${hallazgos.length} hallazgo(s)` : ""}`);
    for (const h of hallazgos) console.log(`     - ${h}`);
    await p.context().close();
  }
}
writeFileSync(path.join(salida, "hallazgos.json"), JSON.stringify(informe, null, 1));
await nav.close();
