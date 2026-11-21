// Identidad e inclusión en el navegador REAL: favicon y manifest, botones de pausa, movimiento reducido, selector «Aa» con teclado
// (320 px y zoom del 200 %) y capturas de landing y login. Requiere el frontend en :5180 (y la API en :5263 para servir el login).
// Uso: node tools/demo/demo.mjs e2e identidad-real.mjs
// Evidencias: TechAsset_archivo/evidencias/identidad/
import {
  API,
  BASE,
  abrirNavegador,
  carpeta,
  crearVerificador,
  paso,
  terminar,
} from "./lib.mjs";

const evidencias = carpeta("../TechAsset_archivo/evidencias/identidad");
const navegador = await abrirNavegador();
const { verificar, fallos } = crearVerificador();

const contexto = (opciones = {}) =>
  navegador.newContext({ locale: "es-PE", viewport: { width: 1280, height: 720 }, ...opciones });

/** Movimiento vivo: animaciones CSS en curso y SVG con animaciones propias (SMIL) que no están en pausa. */
const movimiento = (p) =>
  p.evaluate(() => {
    const css = document.getAnimations().filter((a) => a.playState === "running").length;
    const svgs = [...document.querySelectorAll("svg")].filter((s) => s.querySelector("animate, animateTransform, animateMotion, set"));
    const smil = svgs.filter((s) => !s.animationsPaused()).length;
    return { css, smil, total: css + smil };
  });

try {
  paso("1. Favicon y manifest (archivos servidos y declarados)");
  {
    const c = await contexto();
    const p = await c.newPage();
    await p.goto(`${BASE}/`);
    const enlaces = await p.evaluate(() =>
      [...document.querySelectorAll("link[rel~='icon'], link[rel='apple-touch-icon'], link[rel='manifest']")].map((l) => ({ rel: l.rel, href: l.getAttribute("href"), type: l.type })),
    );
    console.log("   enlaces:", JSON.stringify(enlaces));
    for (const rel of ["icon", "apple-touch-icon", "manifest"]) verificar(enlaces.some((e) => e.rel.includes(rel)), `<link rel="${rel}"> declarado`);
    for (const e of enlaces) {
      const r = await p.request.get(new URL(e.href, BASE).href);
      verificar(r.status() === 200, `${e.href} responde 200 (${r.headers()["content-type"]})`);
    }
    const manifest = await (await p.request.get(`${BASE}/site.webmanifest`)).json();
    verificar(manifest.name === "TechAsset" && manifest.icons?.length >= 3, "el manifest tiene nombre e iconos (192, 512 y maskable)");
    for (const icono of manifest.icons) {
      const r = await p.request.get(new URL(icono.src, BASE).href);
      verificar(r.status() === 200 && r.headers()["content-type"].includes("image"), `icono del manifest ${icono.src} (${icono.sizes}) se sirve como imagen`);
    }
    const svg = await (await p.request.get(`${BASE}/favicon.svg`)).text();
    verificar(/prefers-color-scheme:\s*dark/.test(svg), "favicon.svg trae su variante para tema oscuro (prefers-color-scheme)");
    // El favicon se pinta como imagen en una página: se mide con el tema claro y con el oscuro del sistema.
    for (const esquema of ["light", "dark"]) {
      const cc = await contexto({ colorScheme: esquema, viewport: { width: 220, height: 220 } });
      const pp = await cc.newPage();
      await pp.setContent(`<body style="margin:0;background:${esquema === "dark" ? "#111" : "#fff"}"><img src="${BASE}/favicon.svg" width="200" height="200"></body>`);
      await pp.waitForTimeout(400);
      await pp.screenshot({ path: `${evidencias}/favicon-${esquema === "dark" ? "oscuro" : "claro"}.png` });
      const ok = await pp.evaluate(() => document.querySelector("img").complete && document.querySelector("img").naturalWidth > 0);
      verificar(ok, `favicon.svg se dibuja con el sistema en ${esquema === "dark" ? "oscuro" : "claro"} (captura favicon-${esquema === "dark" ? "oscuro" : "claro"}.png)`);
      await cc.close();
    }
    await c.close();
  }

  paso("2. Botón de pausa del login y «Pausar movimiento» de la landing");
  {
    const c = await contexto();
    const p = await c.newPage();
    await p.goto(`${BASE}/login`);
    await p.getByRole("heading", { level: 1 }).first().waitFor();
    await p.waitForTimeout(800);
    const antes = await movimiento(p);
    console.log("   login, movimiento en curso:", JSON.stringify(antes));
    const boton = p.getByRole("button", { name: /Pausar animación de la marca/ });
    verificar((await boton.count()) === 1, "el login tiene el botón «Pausar animación de la marca»");
    verificar((await boton.getAttribute("aria-pressed")) === null, "el botón no usa aria-pressed (el nombre cambia entre Pausar y Reanudar)");
    verificar(antes.total > 0, "antes de pausar hay movimiento");
    await boton.click();
    await p.waitForTimeout(500);
    const pausado = await movimiento(p);
    verificar(pausado.total === 0, `tras pausar no queda movimiento en la pantalla (${JSON.stringify(pausado)})`);
    verificar((await p.getByRole("button", { name: /Reanudar animación de la marca/ }).count()) === 1, "el botón pasa a «Reanudar animación de la marca»");
    await p.getByRole("button", { name: /Reanudar animación de la marca/ }).click();
    await p.waitForTimeout(500);
    verificar((await movimiento(p)).total > 0, "al reanudar vuelve el movimiento");
    await p.screenshot({ path: `${evidencias}/login-pausa-1280.png` });

    await p.goto(`${BASE}/`);
    await p.getByRole("heading", { level: 1 }).first().waitFor();
    await p.waitForTimeout(2500); // pasa el balanceo único del logo (1,6 s)
    const landing = await movimiento(p);
    console.log("   landing, movimiento en curso:", JSON.stringify(landing));
    const pausar = p.getByRole("button", { name: "Pausar movimiento" });
    verificar((await pausar.count()) === 1, "la landing tiene UN botón «Pausar movimiento»");
    verificar((await p.getByRole("button", { name: /Pausar animación de la marca/ }).count()) === 0, "la landing no tiene otro botón de pausa suelto");
    verificar((await pausar.getAttribute("aria-pressed")) === null, "sin aria-pressed");
    await pausar.click();
    await p.waitForTimeout(600);
    const enPausa = await movimiento(p);
    verificar(enPausa.total === 0, `con «Pausar movimiento» no queda movimiento en toda la landing (${JSON.stringify(enPausa)})`);
    verificar((await p.getByRole("button", { name: "Reanudar movimiento" }).count()) === 1, "el botón pasa a «Reanudar movimiento»");
    await c.close();
  }

  paso("3. Con «reducir movimiento» del sistema: landing y login sin movimiento");
  for (const ruta of ["/", "/login"]) {
    const c = await contexto({ reducedMotion: "reduce" });
    const p = await c.newPage();
    await p.goto(`${BASE}${ruta}`);
    await p.getByRole("heading", { level: 1 }).first().waitFor();
    await p.waitForTimeout(2500);
    const m = await movimiento(p);
    verificar(m.total === 0, `${ruta === "/" ? "landing" : "login"} con prefers-reduced-motion: sin movimiento (${JSON.stringify(m)})`);
    await c.close();
  }

  paso("4. Selector «Aa» con teclado: 1280 px, 320 px y zoom del 200 %");
  for (const [nombre, vista, zoom] of [
    ["1280 px", { width: 1280, height: 720 }, false],
    ["320 px", { width: 320, height: 700 }, false],
    ["zoom 200 % (640×360 px de CSS)", { width: 640, height: 360 }, true],
  ]) {
    const c = await contexto({ viewport: vista });
    const p = await c.newPage();
    await p.goto(`${BASE}/login`);
    await p.getByRole("heading", { level: 1 }).first().waitFor();
    const aa = p.getByRole("button", { name: /^Tamaño de letra:/ });
    await aa.focus();
    verificar(await aa.evaluate((e) => e === document.activeElement), `[${nombre}] «Aa» recibe el foco con el teclado`);
    await p.keyboard.press("Enter");
    const grupo = p.getByRole("radiogroup");
    await grupo.waitFor();
    const caja = await grupo.boundingBox();
    verificar(caja.x >= 0 && caja.x + caja.width <= vista.width + 0.5, `[${nombre}] el menú cabe en el ancho (x ${Math.round(caja.x)}–${Math.round(caja.x + caja.width)} de ${vista.width})`);
    // El menú puede quedar por debajo del borde de una ventana muy baja; lo que importa es que no se recorte: debe caber dentro del
    // documento, que se desplaza.
    const enDocumento = await p.evaluate(() => {
      const r = document.querySelector('[role="radiogroup"]').getBoundingClientRect();
      return { fondo: r.bottom + window.scrollY, alto: document.documentElement.scrollHeight };
    });
    verificar(enDocumento.fondo <= enDocumento.alto + 0.5, `[${nombre}] el menú no queda recortado (cabe en el documento: ${Math.round(enDocumento.fondo)} de ${enDocumento.alto} px)`);
    verificar((await p.getByRole("radio").count()) === 3, `[${nombre}] tres opciones: Normal, Grande y Muy grande`);
    await p.screenshot({ path: `${evidencias}/aa-menu-${vista.width}.png` });
    await p.keyboard.press("ArrowDown");
    await p.keyboard.press("ArrowDown");
    verificar(await p.getByRole("radio", { name: "Muy grande" }).evaluate((e) => e === document.activeElement), `[${nombre}] las flechas llevan el foco a «Muy grande»`);
    await p.keyboard.press("Enter");
    verificar((await p.getByRole("radiogroup").count()) === 0, `[${nombre}] Enter elige y cierra el menú`);
    verificar(await aa.evaluate((e) => e === document.activeElement), `[${nombre}] el foco vuelve a «Aa» tras elegir`);
    verificar(/Muy grande/.test(await aa.getAttribute("aria-label")), `[${nombre}] el nombre de «Aa» anuncia el valor: ${await aa.getAttribute("aria-label")}`);
    const fuente = await p.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
    verificar(fuente > 16, `[${nombre}] la letra de la página creció (${fuente}px en :root)`);
    await p.keyboard.press("Enter");
    await p.getByRole("radiogroup").waitFor();
    await p.keyboard.press("Escape");
    verificar((await p.getByRole("radiogroup").count()) === 0, `[${nombre}] Escape cierra el menú`);
    verificar(await aa.evaluate((e) => e === document.activeElement), `[${nombre}] y el foco vuelve a «Aa»`);
    const desborda = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    // Con el zoom del 200 % la guía WCAG 1.4.10 pide reflujo en 320 px de ancho; a 640 px de CSS tampoco debe haber scroll horizontal.
    verificar(!desborda, `[${nombre}] sin scroll horizontal con «Muy grande»${zoom ? " (zoom 200 %)" : ""}`);
    await c.close();
  }

  paso("5. Capturas: landing y login a 1280 y 375, claro y oscuro, Normal y Muy grande");
  for (const ruta of ["/", "/login"]) {
    for (const ancho of [1280, 375]) {
      for (const tema of ["claro", "oscuro"]) {
        for (const letra of ["normal", "muy-grande"]) {
          const c = await contexto({ viewport: { width: ancho, height: ancho === 1280 ? 800 : 812 }, reducedMotion: "reduce" });
          await c.addInitScript(([t, l]) => { localStorage.setItem("techasset.tema", t); localStorage.setItem("techasset.letra", l); }, [tema, letra]);
          const p = await c.newPage();
          await p.goto(`${BASE}${ruta}`);
          await p.getByRole("heading", { level: 1 }).first().waitFor();
          await p.waitForTimeout(700);
          const pagina = ruta === "/" ? "landing" : "login";
          await p.screenshot({ path: `${evidencias}/${pagina}-${ancho}-${tema}-${letra}.png`, fullPage: false });
          const desborda = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
          verificar(!desborda, `${pagina} ${ancho} ${tema} ${letra}: sin scroll horizontal (captura guardada)`);
          await c.close();
        }
      }
    }
  }
  verificar(API.length > 0, `API de pruebas: ${API}`);
} finally {
  await navegador.close();
}
terminar(fallos, "Identidad e inclusión verificadas en el navegador real.");
