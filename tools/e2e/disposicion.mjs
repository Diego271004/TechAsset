// Disposición de la interfaz: recorre cada pantalla × los tres tamaños de letra de la aplicación × 1280, 768, 375 y 320 px × claro y
// oscuro, en un navegador real, y FALLA si encuentra:
//   (a) dos cajas de texto o de controles que se intersectan (cada línea de texto y cada control cuentan como una caja);
//   (b) texto cortado por un overflow oculto, o fuera del recuadro (borde o fondo) que lo contiene;
//   (c) scroll horizontal de la página;
//   (d) un control cuyo centro queda tapado por otro elemento (elementFromPoint);
//   (e) la etiqueta corta de un control de la cabecera, o de «Iniciar sesión», partida en varias líneas («Iniciar sesión» en dos renglones);
//   (f) un cuadro de diálogo (aviso de sesión) más alto que la ventana sin poder desplazarse;
//   (h) un control que recibe el foco con Tab pero no se ve (recortado por un ancestro): el foco desaparece (WCAG 2.4.7).
// Los tres tamaños son el ajuste de LETRA de la aplicación (data-letra en <html>: normal, grande y muy grande), que es otra cosa que
// el zoom del navegador: el zoom escala también las medidas en px, el ajuste solo el texto.
// Pantallas: landing, login, aviso de sesión por expirar y las pantallas internas principales, con la API y la base reales.
// Uso: CLAVE_PRUEBA=<clave> node disposicion.mjs [carpeta de capturas]    (frontend :5180, API :5263)
//   AUD_SOLO=landing,login      solo esas pantallas        AUD_LETRAS=muy-grande   solo ese tamaño
//   AUD_ANCHOS=1280,320         solo esos anchos           AUD_TEMAS=claro         solo ese tema
//   AUD_MOVIMIENTO=1            con animaciones (por defecto se emula «reducir movimiento» para medir siempre la misma posición)
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { BASE, abrirNavegador, sesionesPorRol } from "./lib.mjs";

const SALIDA = process.argv[2] ?? null;
if (SALIDA) mkdirSync(SALIDA, { recursive: true });

const PANTALLAS = [
  { id: "landing", ruta: "/", rol: null },
  { id: "login", ruta: "/login", rol: null },
  { id: "aviso-de-sesion", ruta: "/dashboard", rol: "admin", aviso: true },
  { id: "inicio-admin", ruta: "/dashboard", rol: "admin" },
  { id: "inicio-colaborador", ruta: "/dashboard", rol: "colaborador" },
  { id: "usuarios", ruta: "/usuarios", rol: "admin" },
  { id: "usuario-nuevo", ruta: "/usuarios/nuevo", rol: "admin" },
  { id: "equipos", ruta: "/equipos", rol: "responsable" },
  { id: "equipo-nuevo", ruta: "/equipos/nuevo", rol: "responsable" },
  { id: "prestamos", ruta: "/prestamos", rol: "responsable" },
  { id: "prestamo-nuevo", ruta: "/prestamos/nuevo", rol: "colaborador" },
  { id: "reportes", ruta: "/reportes", rol: "admin" },
  { id: "movimientos", ruta: "/movimientos", rol: "admin" },
  { id: "ayuda", ruta: "/ayuda", rol: "colaborador" },
];
const LETRAS = ["normal", "grande", "muy-grande"];
const ANCHOS = { 1280: 800, 768: 1024, 375: 812, 320: 700 };
const TEMAS = ["claro", "oscuro"];

const lista = (variable) => process.env[variable]?.split(",").map((s) => s.trim()).filter(Boolean);
const SOLO = lista("AUD_SOLO");
const LETRAS_ELEGIDAS = lista("AUD_LETRAS") ?? LETRAS;
const ANCHOS_ELEGIDOS = (lista("AUD_ANCHOS") ?? Object.keys(ANCHOS)).map(Number);
const TEMAS_ELEGIDOS = lista("AUD_TEMAS") ?? TEMAS;
const CON_MOVIMIENTO = process.env.AUD_MOVIMIENTO === "1";

/** (g) Primera pantalla de la landing: el titular y el primer «Iniciar sesión» de la portada se ven sin desplazarse. */
function primeraPantalla() {
  const hallazgos = [];
  const h1 = document.querySelector("main h1");
  const entrar = document.querySelector('main a[href="/login"]');
  if (!h1 || h1.getBoundingClientRect().bottom > innerHeight) hallazgos.push(`(g) el titular no cabe en la primera pantalla (${innerWidth}×${innerHeight})`);
  if (!entrar || entrar.getBoundingClientRect().bottom > innerHeight) hallazgos.push(`(g) «Iniciar sesión» no cabe en la primera pantalla (${innerWidth}×${innerHeight})`);
  return hallazgos;
}

/** Se ejecuta DENTRO de la página. Devuelve los hallazgos de las comprobaciones (a) a (f). */
function revisar({ dentroDe }) {
  const hallazgos = [];
  const nombre = (e) => {
    const clase = typeof e.className === "string" && e.className ? "." + e.className.split(" ")[0].replace(/^_/, "").replace(/_[a-z0-9]{5,}_\d+$/, "") : "";
    const texto = (e.textContent || "").trim().replace(/\s+/g, " ").slice(0, 26);
    return `${e.tagName.toLowerCase()}${clase} «${texto}»`;
  };
  const raiz = dentroDe ? document.querySelector(dentroDe) : document.body;
  if (!raiz) return [`no se encontró ${dentroDe}`];
  const ancho = document.documentElement.clientWidth;

  const visible = (e) => {
    for (let a = e; a && a !== document.documentElement; a = a.parentElement) {
      const estilo = getComputedStyle(a);
      if (estilo.display === "none" || estilo.visibility === "hidden" || parseFloat(estilo.opacity) === 0) return false;
      if (a.hasAttribute("inert")) return false;
    }
    return true;
  };

  // `ignorarDesplazables`: un ancestro con scroll (auto o scroll) no oculta nada de forma definitiva: el navegador lo desplaza al
  // enfocar el control. Solo recorta de verdad un ancestro con overflow hidden o clip.
  const recorte = (r, elemento, incluirPropio = false, ignorarDesplazables = false) => {
    let izq = r.left;
    let arr = r.top;
    let der = r.right;
    let aba = r.bottom;
    for (let a = incluirPropio ? elemento : elemento.parentElement; a && a !== document.documentElement; a = a.parentElement) {
      const s = getComputedStyle(a);
      if (s.overflowX === "visible" && s.overflowY === "visible") continue;
      if (ignorarDesplazables && [s.overflowX, s.overflowY].some((v) => v === "auto" || v === "scroll")) continue;
      const b = a.getBoundingClientRect();
      if (s.overflowX !== "visible") {
        izq = Math.max(izq, b.left);
        der = Math.min(der, b.right);
      }
      if (s.overflowY !== "visible") {
        arr = Math.max(arr, b.top);
        aba = Math.min(aba, b.bottom);
      }
      if (der - izq < 2 || aba - arr < 2) return null;
    }
    return { left: izq, top: arr, width: der - izq, height: aba - arr };
  };
  const nuevaCaja = (dueno, tipo, r) => {
    const v = recorte(r, dueno, tipo === "texto");
    if (!v) return;
    cajas.push({ dueno, tipo, x: v.left + scrollX, y: v.top + scrollY, w: v.width, h: v.height, ox: r.left + scrollX, oy: r.top + scrollY, ow: r.width, oh: r.height });
  };

  // ---- Las cajas: cada línea de texto y cada control
  const cajas = [];
  const EXCLUIDOS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "OPTION", "TEXTAREA"]);
  const recorrido = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  for (let nodo = recorrido.nextNode(); nodo; nodo = recorrido.nextNode()) {
    const dueno = nodo.parentElement;
    if (!dueno || EXCLUIDOS.has(dueno.tagName) || !nodo.textContent.trim() || dueno.closest("select") || !visible(dueno)) continue;
    if (dueno.closest(".saltar, [class*='saltar'], .solo-lector")) continue; // se muestran solo con el foco o solo para el lector
    const rango = document.createRange();
    rango.selectNodeContents(nodo);
    for (const r of rango.getClientRects()) {
      if (r.width < 2 || r.height < 2) continue;
      nuevaCaja(dueno, "texto", r);
    }
  }
  const CONTROLES = 'a[href], button, input:not([type="hidden"]), select, textarea, [role="button"], [role="switch"], [role="radio"], summary';
  const controles = [...raiz.querySelectorAll(CONTROLES)].filter((e) => visible(e) && !e.matches(".saltar, [class*='saltar']"));
  for (const c of controles) {
    const r = c.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    nuevaCaja(c, "control", r);
  }

  for (const img of raiz.querySelectorAll('img:not([aria-hidden="true"]), [role="img"]')) {
    if (!visible(img) || img.closest(".saltar")) continue;
    const r = img.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) continue;
    nuevaCaja(img, "imagen", r);
  }

  // ---- (a) cajas que se intersectan (salvo las anidadas: una dentro de la otra no es un choque)
  const relacionados = (a, b) => a === b || a.contains(b) || b.contains(a);
  const vistos = new Set();
  for (let i = 0; i < cajas.length; i += 1) {
    for (let j = i + 1; j < cajas.length; j += 1) {
      const a = cajas[i];
      const b = cajas[j];
      if (relacionados(a.dueno, b.dueno)) continue;
      const dx = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const dy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (dx < 3 || dy < 3) continue;
      const clave = [nombre(a.dueno), nombre(b.dueno)].sort().join(" × ");
      if (vistos.has(clave)) continue;
      vistos.add(clave);
      hallazgos.push(`(a) se solapan ${nombre(a.dueno)} y ${nombre(b.dueno)} (${Math.round(dx)}×${Math.round(dy)} px)`);
    }
  }

  const RECUADROS_GRANDES = (r) => r.width >= ancho * 0.95 || r.height < 12;
  const hayRecuadroVisible = (e) => {
    const s = getComputedStyle(e);
    const borde = ["Top", "Right", "Bottom", "Left"].every((l) => parseFloat(s[`border${l}Width`]) > 0 && s[`border${l}Style`] !== "none");
    const fondo = s.backgroundImage !== "none" || !/rgba?\(\s*\d+,\s*\d+,\s*\d+,\s*0\s*\)|transparent/.test(s.backgroundColor);
    return borde || fondo;
  };
  const recuadros = [...raiz.querySelectorAll("div, section, article, aside, li, form, header, nav, ul, dl")].filter((e) => {
    if (!visible(e) || e.matches("main, header, footer, nav") || !hayRecuadroVisible(e)) return false;
    const r = e.getBoundingClientRect();
    return !RECUADROS_GRANDES(r) && getComputedStyle(e).position !== "fixed";
  });
  for (const caja of cajas) {
    if (caja.dueno.closest("[role='alertdialog'], [role='dialog']") !== null && !dentroDe) continue;
    for (const rec of recuadros) {
      if (rec.contains(caja.dueno) || caja.dueno.contains(rec)) continue;
      const visibleRec = recorte(rec.getBoundingClientRect(), rec);
      if (!visibleRec) continue;
      const r = { left: visibleRec.left, right: visibleRec.left + visibleRec.width, top: visibleRec.top, bottom: visibleRec.top + visibleRec.height };
      const dx = Math.min(caja.x + caja.w, r.right + scrollX) - Math.max(caja.x, r.left + scrollX);
      const dy = Math.min(caja.y + caja.h, r.bottom + scrollY) - Math.max(caja.y, r.top + scrollY);
      if (dx < 3 || dy < 3) continue;
      const clave = "invade " + nombre(caja.dueno) + " → " + nombre(rec);
      if (vistos.has(clave)) continue;
      vistos.add(clave);
      hallazgos.push(`(a) ${nombre(caja.dueno)} invade el recuadro ${nombre(rec)} (${Math.round(dx)}×${Math.round(dy)} px)`);
    }
  }

  // ---- (b) texto cortado por un overflow oculto o fuera de su recuadro
  const SCROLL = new Set(["auto", "scroll"]);
  const OCULTO = new Set(["hidden", "clip"]);
  const hayRecuadro = (e) => {
    const s = getComputedStyle(e);
    const borde = ["Top", "Right", "Bottom", "Left"].some((l) => parseFloat(s[`border${l}Width`]) > 0 && s[`border${l}Style`] !== "none" && s[`border${l}Color`] !== "rgba(0, 0, 0, 0)");
    const fondo = s.backgroundImage !== "none" || !/rgba?\(\s*\d+,\s*\d+,\s*\d+,\s*0\s*\)|transparent/.test(s.backgroundColor);
    return borde || fondo;
  };
  const cortes = new Set();
  for (const caja of cajas) {
    if (caja.tipo !== "texto") continue;
    let recuadroRevisado = false;
    for (let a = caja.dueno; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
      const s = getComputedStyle(a);
      const r = a.getBoundingClientRect();
      const fuera = (cx, cy, cw, ch, tol) => cx < r.left + scrollX - tol || cx + cw > r.right + scrollX + tol || cy < r.top + scrollY - tol || cy + ch > r.bottom + scrollY + tol;
      if (SCROLL.has(s.overflowX) || SCROLL.has(s.overflowY)) break; // un contenedor con desplazamiento propio: lo que sale se desplaza
      if ((OCULTO.has(s.overflowX) || OCULTO.has(s.overflowY)) && fuera(caja.ox, caja.oy, caja.ow, caja.oh, 1)) {
        cortes.add(`(b) texto cortado por overflow en ${nombre(a)}: «${(caja.dueno.textContent || "").trim().slice(0, 30)}»`);
      }
      if (!recuadroRevisado && a.getBoundingClientRect().width > 0 && hayRecuadro(a) && a.tagName !== "MAIN" && r.width < ancho * 0.95) {
        recuadroRevisado = true;
        if (fuera(caja.ox, caja.oy, caja.ow, caja.oh, 1.5)) cortes.add(`(b) texto fuera de su recuadro ${nombre(a)}: «${(caja.dueno.textContent || "").trim().slice(0, 30)}»`);
      }
    }
  }
  for (const e of raiz.querySelectorAll("*")) {
    if (!visible(e) || !recorte(e.getBoundingClientRect(), e) || e.clientWidth <= 2) continue;
    const s = getComputedStyle(e);
    if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0 && (OCULTO.has(s.overflowX) || s.textOverflow === "ellipsis") && !e.matches(".solo-lector")) {
      cortes.add(`(b) scrollWidth ${e.scrollWidth} > clientWidth ${e.clientWidth} con texto cortado en ${nombre(e)}`);
    }
  }
  hallazgos.push(...cortes);

  // ---- (c) scroll horizontal de la página
  if (document.documentElement.scrollWidth > ancho + 1) hallazgos.push(`(c) scroll horizontal de la página: ${document.documentElement.scrollWidth} px en ${ancho}`);

  // ---- (e) la etiqueta corta de un control partida en varias líneas
  for (const c of controles) {
    const texto = (c.textContent || "").trim().replace(/\s+/g, " ");
    if (texto.length === 0 || texto.length > 24 || !texto.includes(" ") || c.matches("input, select, textarea")) continue;
    if (!c.closest("header") && !c.matches('a[href="/login"]')) continue; // los botones de contenido pueden ocupar dos líneas
    const centros = cajas.filter((x) => x.tipo === "texto" && c.contains(x.dueno)).map((x) => ({ y: x.y + x.h / 2, h: x.h })).sort((p, q) => p.y - q.y);
    let lineas = 0;
    let ultimo = null;
    for (const f of centros) {
      if (ultimo === null || f.y - ultimo.y > Math.min(f.h, ultimo.h) * 0.6) lineas += 1;
      ultimo = ultimo === null || f.y - ultimo.y > Math.min(f.h, ultimo.h) * 0.6 ? f : ultimo;
    }
    if (lineas > 1) hallazgos.push(`(e) la etiqueta de ${nombre(c)} se parte en ${lineas} líneas`);
  }

  // ---- (f) un diálogo más alto que la ventana y sin desplazamiento
  for (const d of document.querySelectorAll('[role="alertdialog"], [role="dialog"]')) {
    const r = d.getBoundingClientRect();
    const s = getComputedStyle(d);
    if (r.height > innerHeight + 1 && !SCROLL.has(s.overflowY)) hallazgos.push(`(f) el diálogo ${nombre(d)} mide ${Math.round(r.height)} px y la ventana ${innerHeight}: sus botones quedan fuera de alcance`);
  }

  // ---- (d) el centro de cada control no lo tapa otro elemento (al final: desplaza la página)
  for (const c of controles) {
    if (getComputedStyle(c).pointerEvents === "none" || !recorte(c.getBoundingClientRect(), c)) continue;
    c.scrollIntoView({ block: "center", inline: "center" });
    const r = c.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    if (cx < 0 || cy < 0 || cx > innerWidth || cy > innerHeight) continue;
    const arriba = document.elementFromPoint(cx, cy);
    if (!arriba || relacionados(c, arriba)) continue;
    if (c.labels && [...c.labels].some((l) => l.contains(arriba))) continue;
    if (arriba.closest("label") && c.closest("label") === arriba.closest("label")) continue;
    hallazgos.push(`(d) el centro de ${nombre(c)} está tapado por ${nombre(arriba)}`);
  }

  // ---- (h) un control que recibe el foco con Tab pero no se ve (recortado por un ancestro o de menos de 2 px): el foco desaparece
  // (WCAG 2.4.7). Se excluyen los enlaces para saltar y el contenido solo para el lector, que se muestran al recibir el foco.
  const TABULABLES = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex]:not([tabindex="-1"])';
  for (const c of raiz.querySelectorAll(TABULABLES)) {
    if (c.disabled || !visible(c) || c.matches(".saltar, [class*='saltar'], .solo-lector") || c.closest(".solo-lector")) continue;
    // Radios y casillas nativos ocultos con una etiqueta visible: el foco se dibuja en la etiqueta o en su tarjeta (patrón válido).
    if (c.matches('input[type="radio"], input[type="checkbox"]') && [...(c.labels ?? [])].some((l) => visible(l) && l.getBoundingClientRect().width >= 4)) continue;
    const r = c.getBoundingClientRect();
    if (r.width >= 2 && r.height >= 2 && recorte(r, c, false, true)) continue;
    hallazgos.push(`(h) ${nombre(c)} recibe el foco con Tab pero no se ve (recortado o de menos de 2 px)`);
  }
  return hallazgos;
}

const navegador = await abrirNavegador();
const { sesiones } = await sesionesPorRol(navegador);
const informe = {};
let combinaciones = 0;
let conHallazgos = 0;

async function pagina(pantalla, ancho, letra, tema) {
  const contexto = await navegador.newContext({
    locale: "es-PE",
    viewport: { width: ancho, height: ANCHOS[ancho] },
    reducedMotion: CON_MOVIMIENTO ? "no-preference" : "reduce",
    colorScheme: tema === "oscuro" ? "dark" : "light",
  });
  await contexto.addInitScript(([t, l]) => {
    localStorage.setItem("techasset.tema", t);
    if (l !== "normal") localStorage.setItem("techasset.letra", l);
  }, [tema, letra]);
  if (pantalla.rol) {
    let sesion = sesiones[pantalla.rol];
    if (pantalla.aviso) {
      // El aviso de sesión se calcula en el navegador con expiraEn: se acorta a 90 s (el token sigue siendo válido en la API).
      sesion = JSON.stringify({ ...JSON.parse(sesion), expiraEn: new Date(Date.now() + 90_000).toISOString() });
    }
    await contexto.addInitScript((s) => sessionStorage.setItem("techasset.sesion", s), sesion);
  }
  return contexto.newPage();
}

for (const pantalla of PANTALLAS) {
  if (SOLO && !SOLO.includes(pantalla.id)) continue;
  for (const letra of LETRAS_ELEGIDAS) {
    for (const ancho of ANCHOS_ELEGIDOS) {
      for (const tema of TEMAS_ELEGIDOS) {
        const clave = `${pantalla.id} · letra ${letra} · ${ancho}px · ${tema}`;
        const p = await pagina(pantalla, ancho, letra, tema);
        let hallazgos;
        try {
          await p.goto(`${BASE}${pantalla.ruta}`);
          await p.getByRole("heading", { level: 1 }).first().waitFor({ timeout: 20_000 });
          if (pantalla.aviso) await p.getByRole("alertdialog").waitFor({ timeout: 10_000 });
          await p.evaluate(() => document.fonts.ready);
          await p.waitForTimeout(700);
          hallazgos = await p.evaluate(revisar, { dentroDe: pantalla.aviso ? '[role="alertdialog"]' : null });
          if (SALIDA && (hallazgos.length > 0 || letra === "muy-grande")) {
            await p.screenshot({ path: path.join(SALIDA, `${pantalla.id}-${letra}-${ancho}-${tema}.png`), fullPage: !pantalla.aviso });
          }
        } catch (error) {
          hallazgos = [`no se pudo revisar: ${String(error.message).split("\n")[0]}`];
        }
        combinaciones += 1;
        if (hallazgos.length > 0) conHallazgos += 1;
        informe[clave] = hallazgos;
        console.log(`${hallazgos.length ? "!!" : "ok"} ${clave}${hallazgos.length ? `: ${hallazgos.length} hallazgo(s)` : ""}`);
        for (const h of hallazgos.slice(0, 8)) console.log(`     - ${h}`);
        await p.context().close();
      }
    }
  }
}
// (g) La primera pantalla de la landing, con el tamaño de letra normal.
if (!SOLO || SOLO.includes("landing")) {
  for (const [ancho, alto] of [[1280, 720], [375, 667]]) {
    for (const tema of TEMAS_ELEGIDOS) {
      const clave = `landing · primera pantalla · ${ancho}×${alto} · ${tema}`;
      const contexto = await navegador.newContext({ locale: "es-PE", viewport: { width: ancho, height: alto }, reducedMotion: CON_MOVIMIENTO ? "no-preference" : "reduce", colorScheme: tema === "oscuro" ? "dark" : "light" });
      await contexto.addInitScript((t) => localStorage.setItem("techasset.tema", t), tema);
      const p = await contexto.newPage();
      await p.goto(BASE);
      await p.getByRole("heading", { level: 1 }).first().waitFor();
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(700);
      const hallazgos = await p.evaluate(primeraPantalla);
      combinaciones += 1;
      if (hallazgos.length > 0) conHallazgos += 1;
      informe[clave] = hallazgos;
      console.log(`${hallazgos.length ? "!!" : "ok"} ${clave}${hallazgos.length ? `: ${hallazgos.length} hallazgo(s)` : ""}`);
      for (const h of hallazgos) console.log(`     - ${h}`);
      await contexto.close();
    }
  }
}
await navegador.close();
if (SALIDA) writeFileSync(path.join(SALIDA, "hallazgos.json"), JSON.stringify(informe, null, 1));
console.log(`\nDisposición: ${combinaciones - conHallazgos} de ${combinaciones} combinaciones sin hallazgos${conHallazgos ? `; ${conHallazgos} CON hallazgos` : ""}.`);
process.exit(conHallazgos > 0 ? 1 : 0);
