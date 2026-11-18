// Repite N veces (por defecto 3), cada una desde los datos iniciales, el guion de los 7 escenarios y comprueba que el
// resultado es el mismo: mismos pasos, mismos resultados. Lo que cambia entre corridas por diseño (marcas de tiempo, el
// código y el correo que genera cada corrida, ids) se normaliza antes de comparar.
// Uso: node tools/e2e/repetir-escenarios.mjs [veces]      (deja las aplicaciones en marcha con la última corrida)
// Salida: TechAsset_archivo/evidencias/escenarios/corrida-N/ y comparacion-corridas.md
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const aqui = dirname(fileURLToPath(import.meta.url));
const RAIZ = resolve(aqui, "../..");
const SALIDA = resolve(RAIZ, "../TechAsset_archivo/evidencias/escenarios");
const veces = Number(process.argv[2] ?? 3);
const demo = (...argumentos) => spawnSync(process.execPath, [resolve(RAIZ, "tools/demo/demo.mjs"), ...argumentos], { stdio: "inherit", cwd: RAIZ });

const normalizar = (texto) =>
  texto
    .replace(/\b[0-9A-Z]{6,}\b(?=[^a-z]*$)/g, "<marca>")
    .replace(/e2e\.[a-z0-9]+@/g, "e2e.<marca>@")
    .replace(/E2E[A-Z]?-[0-9A-Z]+/g, "E2E-<marca>")
    .replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, "<id>")
    .replace(/\d{2}\/\d{2}\/\d{4}/g, "<fecha>")
    .replace(/\d{4}-\d{2}-\d{2}/g, "<fecha>");

const corridas = [];
for (let i = 1; i <= veces; i++) {
  console.log(`\n################ Corrida ${i} de ${veces}: datos iniciales y los 7 escenarios ################`);
  if (demo("reiniciar-datos").status !== 0) process.exit(1);
  const carpeta = resolve(SALIDA, `corrida-${i}`);
  mkdirSync(carpeta, { recursive: true });
  const r = spawnSync(process.execPath, [resolve(RAIZ, "tools/demo/demo.mjs"), "e2e", "escenarios.mjs"], {
    stdio: "inherit",
    cwd: RAIZ,
    env: { ...process.env, ESCENARIOS_SALIDA: carpeta },
  });
  const informe = JSON.parse(readFileSync(resolve(carpeta, "informe-escenarios.json"), "utf8"));
  corridas.push({ i, codigo: r.status, informe });
  if (i < veces) await new Promise((res) => setTimeout(res, 65_000)); // límite de intentos de inicio de sesión
}

const huella = ({ informe }) =>
  JSON.stringify(informe.escenarios.map((e) => ({ n: e.n, resultado: e.resultado, pasos: e.pasos, ok: e.ok.map(normalizar), fallos: e.fallos.map(normalizar) })));
const base = huella(corridas[0]);
const iguales = corridas.map((c) => huella(c) === base);

let md = `# Repetición de los 7 escenarios (${veces} corridas desde datos iniciales)\n\n| Corrida | Código de salida | Escenarios que cumplen | Pasos OK | Fallos | Igual a la corrida 1 |\n|---|---:|---:|---:|---:|---|\n`;
for (const c of corridas) {
  const e = c.informe.escenarios;
  md += `| ${c.i} | ${c.codigo} | ${e.filter((x) => x.resultado === "CUMPLE").length} de ${e.length} | ${e.reduce((a, x) => a + x.ok.length, 0)} | ${e.reduce((a, x) => a + x.fallos.length, 0)} | ${iguales[c.i - 1] ? "sí" : "NO"} |\n`;
}
md += `\nComparación: los pasos y resultados de cada corrida se comparan tras normalizar lo que cambia por diseño (marcas, ids, fechas).\n`;
if (!iguales.every(Boolean)) {
  const a = JSON.parse(base);
  corridas.forEach((c, k) => {
    if (iguales[k]) return;
    const b = JSON.parse(huella(c));
    for (const [j, esc] of b.entries()) {
      const diff = esc.ok.filter((t) => !a[j].ok.includes(t));
      if (diff.length) md += `\nCorrida ${c.i}, escenario ${esc.n}: pasos distintos de la corrida 1:\n${diff.map((t) => `- ${t}`).join("\n")}\n`;
    }
  });
}
writeFileSync(resolve(SALIDA, "comparacion-corridas.md"), md);
console.log("\n" + md);
process.exit(iguales.every(Boolean) && corridas.every((c) => c.codigo === 0) ? 0 : 1);
