// axe-core (WCAG 2.0/2.1/2.2 A y AA) sobre las pantallas del sistema, en claro y oscuro, a 1280 y 375 px.
// Uso: CLAVE_PRUEBA=x node axe.mjs   (el frontend debe estar en :5180). Sale con código 1 si hay violaciones.
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { BASE, CARPETA_EVIDENCIAS, abrirNavegador, nuevaPagina, paso } from "./lib.mjs";
import { PANTALLAS, abrirPantalla } from "./pantallas.mjs";

const rutaAxe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const navegador = await abrirNavegador();
const informe = [];
let total = 0;

try {
  for (const pantalla of PANTALLAS) {
    for (const tema of ["claro", "oscuro"]) {
      for (const ancho of ["escritorio", "movil"]) {
        const pagina = await nuevaPagina(navegador, ancho, pantalla.sesion ?? null, tema);
        await abrirPantalla(pagina, pantalla, BASE);
        await pagina.waitForTimeout(1000); // termina la animación de entrada: axe no debe medir contraste a media opacidad
        await pagina.addScriptTag({ path: rutaAxe });
        const resultado = await pagina.evaluate(
          (etiquetas) => axe.run(document, { runOnly: { type: "tag", values: etiquetas } }),
          ETIQUETAS,
        );
        const clave = `${pantalla.id} · ${tema} · ${ancho}`;
        informe.push({
          pantalla: clave,
          violaciones: resultado.violations.map((v) => ({
            regla: v.id,
            impacto: v.impact,
            elementos: v.nodes.map((n) => n.target.join(" ")).slice(0, 5),
          })),
          reglasAprobadas: resultado.passes.length,
        });
        total += resultado.violations.length;
        paso(`${clave}: ${resultado.violations.length} violaciones (${resultado.passes.length} reglas aprobadas)`);
        for (const v of resultado.violations) console.log(`   FALLO  ${v.id} (${v.impact}): ${v.help}`);
        await pagina.context().close();
      }
    }
  }
} finally {
  await navegador.close();
}

const destino = resolve(CARPETA_EVIDENCIAS, "diseno");
mkdirSync(destino, { recursive: true });
writeFileSync(resolve(destino, "axe-informe.json"), JSON.stringify(informe, null, 2));
console.log(`\naxe: ${total} violaciones en ${informe.length} combinaciones. Informe en ${destino}`);
process.exit(total === 0 ? 0 : 1);
