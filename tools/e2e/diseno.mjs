// Fase 0C: capturas del sistema visual y comprobaciones de reflujo, solapamiento, teclado y movimiento reducido.
// Uso: CLAVE_PRUEBA=x node diseno.mjs   (el frontend debe estar en :5180)
import { resolve } from "node:path";
import {
  BASE,
  CARPETA_EVIDENCIAS,
  abrirNavegador,
  capturar,
  capturasConDesbordamiento,
  esperar,
  nuevaPagina,
  ok,
  paso,
} from "./lib.mjs";
import { PANTALLAS, abrirPantalla } from "./pantallas.mjs";

const DESTINO = resolve(CARPETA_EVIDENCIAS, "diseno");
// 1280 y 768 de escritorio y tableta, 375 y 320 de móvil, 640 y 188 equivalen al zoom del 200 % sobre 1280 y 375.
const ANCHOS_REFLUJO = [1280, 768, 375, 320, 640, 188];
const fallos = [];
const fallar = (mensaje) => {
  fallos.push(mensaje);
  console.log(`   FALLO  ${mensaje}`);
};

// Devuelve los pares de textos visibles que se pisan y los títulos cuyo texto no cabe en su caja.
function medirTextos() {
  const cajas = [];
  const recorrer = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let nodo = recorrer.nextNode(); nodo; nodo = recorrer.nextNode()) {
    if (!nodo.textContent.trim()) continue;
    const elemento = nodo.parentElement;
    if (!elemento || elemento.closest('[aria-hidden="true"], [aria-relevant], script, style, .solo-lector')) continue;
    const recortado = (el) => { for (let e = el; e; e = e.parentElement) if (getComputedStyle(e).clipPath.startsWith("inset(50%")) return true; return false; };
    if (recortado(elemento)) continue; // texto solo para lector de pantalla
    const estilo = getComputedStyle(elemento);
    if (estilo.visibility === "hidden" || estilo.display === "none") continue;
    const rango = document.createRange();
    rango.selectNodeContents(nodo);
    for (const r of rango.getClientRects()) {
      if (r.width > 3 && r.height > 3) cajas.push({ elemento, r });
    }
  }
  for (const svg of document.querySelectorAll("svg")) {
    if (svg.parentElement?.closest('[aria-hidden="true"], [aria-relevant]')) continue;
    const r = svg.getBoundingClientRect();
    if (r.width > 8 && r.height > 8 && getComputedStyle(svg).display !== "none") cajas.push({ elemento: svg, r });
  }
  const pisados = [];
  for (let i = 0; i < cajas.length; i++) {
    for (let j = i + 1; j < cajas.length; j++) {
      const a = cajas[i];
      const b = cajas[j];
      if (a.elemento === b.elemento || a.elemento.contains(b.elemento) || b.elemento.contains(a.elemento))
        continue;
      const ancho = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
      const alto = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (ancho > 2 && alto > 4)
        pisados.push(`«${(a.elemento.textContent || "icono").trim().slice(0, 30)}» con «${(b.elemento.textContent || "icono").trim().slice(0, 30)}»`);
    }
  }
  const recortados = [...document.querySelectorAll("h1, h2, h3, button, a, label")]
    .filter((e) => !e.closest('[aria-hidden="true"]') && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== "visible")
    .map((e) => e.textContent.trim().slice(0, 30));
  return { pisados: pisados.slice(0, 5), recortados };
}

const navegador = await abrirNavegador();
try {
  // 1. Capturas de cada pantalla, claro y oscuro, escritorio y móvil.
  for (const pantalla of PANTALLAS) {
    for (const tema of ["claro", "oscuro"]) {
      for (const ancho of ["escritorio", "movil"]) {
        paso(`Captura ${pantalla.id} · ${tema} · ${ancho}`);
        // El menú lateral ocupa el alto de la ventana: las pantallas del sistema se capturan con una ventana alta para no depender de la captura de página completa.
        const vista = ancho === "escritorio" && pantalla.id !== "landing" ? { width: 1280, height: 1200 } : ancho;
        const pagina = await nuevaPagina(navegador, vista, pantalla.sesion ?? null, tema);
        await abrirPantalla(pagina, pantalla, BASE);
        if (pantalla.id === "landing") await pagina.evaluate(() => document.activeElement?.blur());
        await pagina.evaluate(() => window.scrollTo(0, 0));
        await capturar(pagina, DESTINO, `${pantalla.id}-${tema}`, ancho);
        await pagina.context().close();
      }
    }
  }

  // 2. Reflujo y solapamiento: ninguna palabra grande pisa ni recorta texto, y no hay scroll horizontal.
  for (const pantalla of PANTALLAS) {
    for (const ancho of ANCHOS_REFLUJO) {
      const pagina = await nuevaPagina(navegador, { width: ancho, height: 900 }, pantalla.sesion ?? null, "claro");
      await abrirPantalla(pagina, pantalla, BASE);
      await pagina.evaluate(() => window.scrollTo(0, 0));
      const desborda = await pagina.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
      const { pisados, recortados } = await pagina.evaluate(medirTextos);
      const etiqueta = `${pantalla.id} a ${ancho} px`;
      if (desborda) fallar(`${etiqueta}: scroll horizontal`);
      else if (pisados.length) fallar(`${etiqueta}: textos que se pisan: ${pisados.join(" | ")}`);
      else if (recortados.length) fallar(`${etiqueta}: texto recortado: ${recortados.join(" | ")}`);
      else ok(`${etiqueta}: sin scroll horizontal, sin textos pisados ni recortados`);
      await pagina.context().close();
    }
  }

  // 3. Landing con teclado: el foco nunca queda tapado por la etiqueta fija y se ve.
  for (const [ancho, vista] of [["escritorio", { width: 1280, height: 900 }], ["movil", { width: 375, height: 812 }]]) {
    paso(`Landing con teclado · ${ancho}`);
    const pagina = await nuevaPagina(navegador, vista, null, "claro");
    await pagina.goto(BASE);
    await pagina.getByRole("heading", { level: 1 }).waitFor();
    let recorridos = 0;
    for (let i = 0; i < 12; i++) {
      await pagina.keyboard.press("Tab");
      const estado = await pagina.evaluate(() => {
        const activo = document.activeElement;
        if (!activo || activo === document.body) return null;
        const r = activo.getBoundingClientRect();
        const encima = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        const tapado = !!encima && encima !== activo && !activo.contains(encima) && !encima.contains(activo);
        const anillo = getComputedStyle(activo).outlineStyle !== "none";
        return { nombre: (activo.textContent || activo.tagName).trim().slice(0, 30), tapado, anillo, visible: r.bottom > 0 && r.top < innerHeight };
      });
      if (!estado) break;
      recorridos++;
      if (estado.tapado) fallar(`landing ${ancho}: «${estado.nombre}» queda tapado al enfocarlo`);
      if (!estado.anillo) fallar(`landing ${ancho}: «${estado.nombre}» no muestra anillo de foco`);
      if (!estado.visible) fallar(`landing ${ancho}: «${estado.nombre}» queda fuera de la vista al enfocarlo`);
    }
    esperar(recorridos > 0, "el teclado recorre la landing");
    ok(`${recorridos} elementos enfocados con Tab, ninguno tapado, todos con anillo y a la vista`);
    // La etiqueta del recorrido sigue la etapa visible.
    await pagina.getByRole("heading", { name: "Se aprueba y sale." }).scrollIntoViewIfNeeded();
    await pagina.evaluate(() => document.querySelectorAll("li[data-etapa]")[2]?.scrollIntoView({ block: "center" }));
    await pagina.waitForTimeout(500);
    const estadoDeLaEtiqueta = await pagina.evaluate(() => document.querySelector("[data-estado]")?.getAttribute("data-estado"));
    if (estadoDeLaEtiqueta !== "prestado") fallar(`landing ${ancho}: con la etapa 3 visible la etiqueta está en «${estadoDeLaEtiqueta}»`);
    else ok("con la etapa «Se aprueba y sale» visible, la etiqueta pasa a Prestado");
    await pagina.screenshot({ path: resolve(DESTINO, `landing-etapa-prestado-${ancho}.png`) });
    await pagina.context().close();
  }

  // 4. Movimiento reducido: sin animaciones ni transiciones, y las cuatro etapas se leen completas.
  paso("Landing con prefers-reduced-motion");
  const contexto = await navegador.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce", locale: "es-PE" });
  const pagina = await contexto.newPage();
  await pagina.goto(BASE);
  await pagina.getByRole("heading", { level: 1 }).waitFor();
  const movimiento = await pagina.evaluate(() => {
    const celda = document.querySelector("[data-situacion]");
    return { animacion: getComputedStyle(celda).animationName, transicion: getComputedStyle(celda).transitionDuration, situaciones: [...document.querySelectorAll("[data-situacion]")].map((c) => c.dataset.situacion).join() };
  });
  if (movimiento.animacion !== "none") fallar(`movimiento reducido: el estante aún anima (${movimiento.animacion})`);
  else ok("movimiento reducido: sin animación en el estante");
  await pagina.waitForTimeout(4000);
  const despues = await pagina.evaluate(() => [...document.querySelectorAll("[data-situacion]")].map((c) => c.dataset.situacion).join());
  if (despues !== movimiento.situaciones) fallar("movimiento reducido: el estante cambió de situación solo");
  else ok("movimiento reducido: el estante se queda quieto (se pasan 4 s y no cambia)");
  if (!/^0s(, 0s)*$/.test(movimiento.transicion)) fallar(`movimiento reducido: transición ${movimiento.transicion}`);
  else ok("movimiento reducido: sin transiciones");
  for (const titulo of ["Se registra y queda disponible.", "Alguien lo pide.", "Se aprueba y sale.", "Vuelve, con observaciones."]) {
    if (!(await pagina.getByRole("heading", { name: titulo }).isVisible())) fallar(`movimiento reducido: no se lee «${titulo}»`);
  }
  ok("las cuatro etapas del recorrido se leen completas");
  await contexto.close();
} finally {
  await navegador.close();
}

const desbordadas = capturasConDesbordamiento();
if (desbordadas.length) fallar(`${desbordadas.length} captura(s) con scroll horizontal`);
if (fallos.length) {
  console.error(`\n${fallos.length} comprobación(es) fallida(s)`);
  process.exit(1);
}
console.log(`\nDiseño: todo en orden. Capturas en ${DESTINO}`);
