// Fase 6: escenarios 5, 6 y 7 del caso por la interfaz real, con la API y la base reales (sin interceptar ninguna ruta).
//   5 consultar el inventario · 6 consultar préstamos (historial y activos, con los vencidos) · 7 dashboard, reportes y movimientos
// Cada número que muestra la pantalla se compara con lo que devuelve la API por su cuenta (no con la propia pantalla).
// Requiere: frontend en :5180, API en :5263 y la base con los datos de prueba. Uso: CLAVE_PRUEBA=<clave> node salida-datos.mjs
// Las capturas, el CSV descargado y el PDF de impresión van a TechAsset_archivo/evidencias/salida-datos.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  BASE,
  abrirNavegador,
  api,
  abrirRegistrandoConsola,
  capturarPaginaCompleta,
  verificarConsola,
  carpeta,
  crearVerificador,
  nuevaPagina,
  paso,
  sesionesPorRol,
  terminar,
} from "./lib.mjs";
import { sinPalabrasPartidas } from "./comprobaciones.mjs";

const evidencias = carpeta("../TechAsset_archivo/evidencias/salida-datos");
const navegador = await abrirNavegador();
const { verificar, fallos } = crearVerificador();
const erroresDeConsola = [];
const marca = Date.now().toString(36).toUpperCase();

const capturar = (pagina, nombre, ancho) => capturarPaginaCompleta(pagina, evidencias, nombre, ancho);
const abrir = (...argumentos) => abrirRegistrandoConsola(navegador, erroresDeConsola, ...argumentos);
const cerrar = (pagina) => pagina.context().close();

/** El total que muestra la pantalla: «31 resultados». */
async function totalEnPantalla(pagina) {
  const texto = await pagina.getByText(/^\d+ resultados?$/).first().textContent();
  return Number(texto.match(/\d+/)[0]);
}
/** Espera a que el total en pantalla sea `esperado` (la lista se recarga en el servidor tras cada cambio). */
async function esperarTotal(pagina, esperado) {
  await pagina.getByText(esperado === 1 ? "1 resultado" : `${esperado} resultados`, { exact: true }).first().waitFor({ timeout: 15000 });
}

try {
  paso("Sesiones: un inicio de sesión real por rol");
  const { sesiones, token } = await sesionesPorRol(navegador);
  const consulta = async (ruta, rol) => (await api(ruta, { token: token(rol) })).data;
  const totalApi = async (ruta, rol) => (await consulta(ruta, rol)).total;

  // ------------------------------------------------------------------------------------------ escenario 5
  paso("Escenario 5: consultar el inventario (Responsable y Colaborador)");
  const totalEquipos = await totalApi("/api/equipos?tamano=1", "responsable");
  let p = await abrir(sesiones.responsable, "/equipos");
  await p.getByRole("table").waitFor();
  await esperarTotal(p, totalEquipos);
  verificar((await totalEnPantalla(p)) === totalEquipos, `el inventario muestra el total de la API (${totalEquipos} equipos)`);
  await sinPalabrasPartidas(p, "inventario");
  await capturar(p, "5-inventario-1280", "1280");

  const filasPrimeraPagina = await p.locator("tbody tr").count();
  verificar(filasPrimeraPagina === Math.min(10, totalEquipos), `la primera página trae ${filasPrimeraPagina} filas (tamaño 10)`);

  // Orden en el servidor: pulsar «Equipo» ordena por nombre, ascendente y luego descendente.
  const encabezadoNombre = p.getByRole("columnheader", { name: /^Equipo/ });
  await encabezadoNombre.getByRole("button").click();
  await p.waitForURL(/orden=nombre/);
  const asc = await consulta("/api/equipos?orden=nombre&tamano=10", "responsable");
  await p.getByText(asc.elementos[0].codigoPatrimonial, { exact: true }).first().waitFor();
  verificar((await encabezadoNombre.getAttribute("aria-sort")) === "ascending", "aria-sort ascendente tras pulsar el encabezado");
  verificar(
    (await p.locator("tbody tr").first().innerText()).includes(asc.elementos[0].codigoPatrimonial),
    "la primera fila es la que la API da primero al ordenar por nombre",
  );
  await encabezadoNombre.getByRole("button").click();
  await p.waitForURL(/direccion=desc/);
  const desc = await consulta("/api/equipos?orden=nombre&direccion=desc&tamano=10", "responsable");
  await p.getByText(desc.elementos[0].codigoPatrimonial, { exact: true }).first().waitFor();
  verificar((await encabezadoNombre.getAttribute("aria-sort")) === "descending", "aria-sort descendente en la segunda pulsación");
  await encabezadoNombre.getByRole("button").click(); // tercera pulsación: sin orden
  await p.waitForFunction(() => !location.search.includes("orden="));

  // Filtros combinables: estado + categoría, con chips, total y URL.
  const prestados = await totalApi("/api/equipos?estado=Prestado&tamano=1", "responsable");
  await p.getByLabel("Estado", { exact: true }).selectOption("Prestado");
  await esperarTotal(p, prestados);
  verificar(p.url().includes("estado=Prestado"), "el filtro de estado queda en la URL");
  verificar(await p.getByRole("list", { name: "Filtros activos" }).getByText("Prestado").isVisible(), "el filtro activo aparece como chip");
  const laptopsPrestadas = await totalApi("/api/equipos?estado=Prestado&categoria=Laptops&tamano=1", "responsable");
  await p.getByLabel("Categoría", { exact: true }).selectOption("Laptops");
  await esperarTotal(p, laptopsPrestadas);
  verificar(true, `estado + categoría combinados: ${laptopsPrestadas} resultados, igual que la API`);
  await capturar(p, "5-inventario-filtrado-1280", "1280");

  // La URL se comparte: otra persona (otro contexto) abre el mismo enlace y ve lo mismo.
  const enlace = p.url();
  const otra = await abrir(sesiones.responsable, enlace.replace(BASE, ""));
  await esperarTotal(otra, laptopsPrestadas);
  verificar((await otra.getByLabel("Estado", { exact: true }).inputValue()) === "Prestado", "el enlace compartido reproduce el filtro de estado");
  verificar((await otra.getByLabel("Categoría", { exact: true }).inputValue()) === "Laptops", "el enlace compartido reproduce el filtro de categoría");
  await cerrar(otra);

  // Quitar un chip y limpiar todo.
  await p.getByRole("button", { name: "Quitar el filtro Categoría" }).click();
  await esperarTotal(p, prestados);
  await p.getByRole("button", { name: "Quitar todos los filtros" }).click();
  await esperarTotal(p, totalEquipos);
  verificar(!p.url().includes("estado="), "«Quitar todos los filtros» deja la URL limpia");

  // Búsqueda por texto y por marca.
  const porMarca = await totalApi("/api/equipos?marca=dell&tamano=1", "responsable");
  await p.getByLabel("Marca", { exact: true }).fill("dell");
  await esperarTotal(p, porMarca);
  verificar(true, `marca «dell»: ${porMarca} resultados, igual que la API`);
  await p.getByLabel("Marca", { exact: true }).fill("");
  const porTexto = await totalApi("/api/equipos?texto=latitude&tamano=1", "responsable");
  await p.getByLabel("Buscar equipos").fill("latitude");
  await esperarTotal(p, porTexto);
  verificar(true, `texto «latitude» (código o nombre): ${porTexto} resultados, igual que la API`);

  // Sin resultados para esos filtros: estado distinto del de «sin datos», con su salida.
  await p.getByLabel("Buscar equipos").fill("zzzzzz");
  await p.getByText("No hay equipos con esos filtros.").waitFor();
  verificar(await p.getByRole("button", { name: "Limpiar filtros" }).isVisible(), "sin resultados ofrece «Limpiar filtros»");
  await capturar(p, "5-inventario-sin-resultados-1280", "1280");
  await p.getByRole("button", { name: "Limpiar filtros" }).click();
  await esperarTotal(p, totalEquipos);

  // Paginación en el servidor.
  if (totalEquipos > 10) {
    const segunda = await consulta("/api/equipos?pagina=2&tamano=10", "responsable");
    await p.goto(`${BASE}/equipos?pagina=2`);
    await p.getByText(segunda.elementos[0].codigoPatrimonial, { exact: true }).first().waitFor();
    verificar(true, "la página 2 de la URL trae las filas de la página 2 de la API");
  }
  await cerrar(p);

  // Recorrido de teclado: búsqueda → estado → categoría → marca, encabezados que ordenan y chips que se quitan.
  paso("Teclado en listados y filtros");
  p = await abrir(sesiones.responsable, "/equipos");
  await p.getByRole("table").waitFor();
  await p.getByLabel("Buscar equipos").focus();
  await p.keyboard.type("inv");
  await p.keyboard.press("Tab");
  verificar(await p.getByLabel("Estado", { exact: true }).evaluate((e) => e === document.activeElement), "Tab desde la búsqueda llega al filtro de estado");
  await p.keyboard.press("ArrowDown"); // primera opción real: Disponible
  await p.waitForURL(/estado=Disponible/);
  verificar(true, "elegir el estado con el teclado cambia el filtro y la URL");
  await p.keyboard.press("Tab");
  verificar(await p.getByLabel("Categoría", { exact: true }).evaluate((e) => e === document.activeElement), "Tab llega al filtro de categoría");
  await p.keyboard.press("Tab");
  verificar(await p.getByLabel("Marca", { exact: true }).evaluate((e) => e === document.activeElement), "Tab llega al filtro de marca");
  await p.keyboard.press("Tab");
  const siguienteEsChip = await p.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent);
  verificar(/Quitar el filtro|Ordenar|Equipo|Código/.test(siguienteEsChip ?? ""), `el siguiente Tab llega a un chip o a un encabezado ordenable (${siguienteEsChip})`);
  await p.getByRole("columnheader", { name: /^Equipo/ }).getByRole("button").focus();
  await p.keyboard.press("Enter");
  await p.waitForURL(/orden=nombre/);
  verificar(true, "Enter en un encabezado ordena por esa columna");
  await p.getByRole("button", { name: "Quitar el filtro Estado" }).focus();
  await p.keyboard.press("Enter");
  await p.waitForFunction(() => !location.search.includes("estado="));
  verificar(true, "Enter en un chip quita el filtro");
  await cerrar(p);

  // Móvil y oscuro: sin scroll horizontal; el orden se elige en «Ordenar por».
  p = await abrir(sesiones.responsable, "/equipos", "movil");
  await p.getByRole("table").waitFor();
  verificar(await p.getByLabel("Ordenar por").isVisible(), "en 375 px el orden se elige en «Ordenar por»");
  verificar(!(await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)), "375 px sin scroll horizontal en el inventario");
  await p.getByLabel("Ordenar por").selectOption("marca:desc");
  await p.waitForURL(/orden=marca/);
  await capturar(p, "5-inventario-375", "375");
  await cerrar(p);
  p = await abrir(sesiones.responsable, "/equipos?estado=Disponible", "escritorio", "oscuro");
  await p.getByRole("table").waitFor();
  await capturar(p, "5-inventario-oscuro-1280", "1280");
  await cerrar(p);

  // El Colaborador consulta el mismo inventario, sin acciones de gestión.
  p = await abrir(sesiones.colaborador, "/equipos");
  await esperarTotal(p, totalEquipos);
  verificar((await p.getByRole("columnheader", { name: "Acciones" }).count()) === 0, "el Colaborador consulta el inventario sin columna de acciones");
  await cerrar(p);

  // ------------------------------------------------------------------------------------------ escenario 6
  paso("Escenario 6: préstamos (historial y activos con los vencidos) (Responsable y Colaborador)");
  const activos = await consulta("/api/prestamos?estado=Activo&tamano=100", "responsable");
  const vencidosApi = activos.elementos.filter((x) => x.vencido).length;
  p = await abrir(sesiones.responsable, "/prestamos?estado=Activo");
  await p.getByRole("table").waitFor();
  await esperarTotal(p, activos.total);
  verificar(true, `préstamos activos: ${activos.total}, igual que la API`);
  const vencidosEnPantalla = await p.locator("tbody").getByText("Vencido", { exact: true }).count();
  verificar(vencidosEnPantalla === Math.min(vencidosApi, 10), `los vencidos se destacan con el texto «Vencido» (${vencidosEnPantalla} en la página; la API tiene ${vencidosApi})`);
  verificar(
    (await p.locator("tbody tr").first().innerText()).includes(activos.elementos[0].codigoPatrimonial),
    "los activos salen por vencimiento: primero el que vence antes, como en la API",
  );
  await sinPalabrasPartidas(p, "prestamos-activos");
  await capturar(p, "6-prestamos-activos-1280", "1280");

  // Historial: todos los estados, texto y rango de fechas, en el servidor.
  const historial = await totalApi("/api/prestamos?tamano=1", "responsable");
  await p.getByRole("tab", { name: "Historial" }).click();
  await esperarTotal(p, historial);
  verificar(true, `historial completo: ${historial} préstamos, igual que la API`);
  const porPersona = await totalApi("/api/prestamos?texto=torres&tamano=1", "responsable");
  await p.getByLabel("Buscar préstamos").fill("torres");
  await esperarTotal(p, porPersona);
  verificar(true, `búsqueda «torres» (equipo o persona): ${porPersona} préstamos, igual que la API`);
  await p.getByLabel("Buscar préstamos").fill("");
  const anio = new Date().getFullYear();
  const enRango = await totalApi(`/api/prestamos?desde=${anio}-11-01&hasta=${anio}-11-30&tamano=1`, "responsable");
  await p.getByLabel("Prestado desde", { exact: true }).fill(`01/11/${anio}`);
  await p.getByLabel("Prestado hasta", { exact: true }).fill(`30/11/${anio}`);
  await esperarTotal(p, enRango);
  verificar(true, `rango de fechas 01/11 a 30/11: ${enRango} préstamos, igual que la API`);
  verificar(p.url().includes(`desde=${anio}-11-01`), "las fechas viajan como ISO en la URL");
  await capturar(p, "6-prestamos-historial-filtrado-1280", "1280");
  await p.getByLabel("Prestado hasta", { exact: true }).fill("31/02/2026");
  await p.getByText("Escribe la fecha como dd/mm/aaaa").waitFor();
  verificar(true, "una fecha que no existe se dice junto al campo");
  await cerrar(p);

  // El Colaborador solo ve lo suyo.
  const propios = await consulta("/api/prestamos?tamano=100", "colaborador");
  const miId = JSON.parse(sesiones.colaborador).usuarioId;
  verificar(propios.elementos.every((x) => x.usuarioId === miId), "la API solo devuelve préstamos del Colaborador");
  const ajeno = await consulta(`/api/prestamos?usuarioId=${activos.elementos.find((x) => x.usuarioId !== miId).usuarioId}&tamano=100`, "colaborador");
  verificar(ajeno.elementos.every((x) => x.usuarioId === miId), "aunque pida los de otra persona, el Colaborador solo recibe los suyos");
  p = await abrir(sesiones.colaborador, "/prestamos");
  await p.getByRole("table").waitFor();
  await esperarTotal(p, propios.total);
  verificar((await p.getByRole("columnheader", { name: /^Persona/ }).count()) === 0, "«Mis préstamos» no muestra la columna de persona");
  await capturar(p, "6-prestamos-colaborador-1280", "1280");
  await cerrar(p);
  p = await abrir(sesiones.responsable, "/prestamos?estado=Activo", "movil");
  await p.getByRole("table").waitFor();
  verificar(!(await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)), "375 px sin scroll horizontal en préstamos");
  await capturar(p, "6-prestamos-activos-375", "375");
  await cerrar(p);

  // ------------------------------------------------------------------------------------------ escenario 7
  paso("Escenario 7: dashboard, reportes con CSV e impresión, y movimientos (Administrador)");
  const tablero = await consulta("/api/reportes/dashboard", "admin");
  p = await abrir(sesiones.admin, "/dashboard");
  const indicadores = (pagina) => pagina.getByRole("region", { name: "Indicadores del inventario" });
  const grupo = indicadores(p);
  await grupo.waitFor();
  for (const [etiqueta, valor] of [
    ["Total de equipos", tablero.totalEquipos],
    ["Equipos disponibles", tablero.equiposDisponibles],
    ["Equipos prestados", tablero.equiposPrestados],
    ["Equipos en mantenimiento", tablero.equiposEnMantenimiento],
    ["Total de préstamos", tablero.totalPrestamos],
    ["Área con mayor uso", tablero.areaMayorUso ?? "Sin préstamos todavía"],
  ]) {
    const tarjeta = grupo.locator("article", { hasText: etiqueta }).first();
    verificar((await tarjeta.innerText()).includes(String(valor)), `indicador «${etiqueta}»: ${valor}, igual que la API`);
  }
  const porEstado = await consulta("/api/reportes/equipos-por-estado", "admin");
  const graficoEstado = p.getByRole("region", { name: "Equipos por estado" });
  for (const { estado, total } of porEstado) {
    verificar((await graficoEstado.locator("li", { hasText: estado }).first().innerText()).includes(String(total)), `gráfico por estado: ${estado} = ${total}`);
  }
  const areas = await consulta("/api/reportes/prestamos-por-area", "admin");
  const graficoArea = p.getByRole("region", { name: "Préstamos por área" });
  if (areas.length > 0) {
    verificar((await graficoArea.locator("li").first().innerText()).includes(String(areas[0].totalPrestamos)), `préstamos por área (S-20): ${areas[0].area} = ${areas[0].totalPrestamos}, igual que la API`);
  }
  await capturar(p, "7-dashboard-1280", "1280");
  await graficoArea.getByRole("button", { name: "Ver como tabla" }).click();
  verificar(await graficoArea.getByRole("table").isVisible(), "cada gráfico tiene su tabla alternativa");
  await capturar(p, "7-dashboard-tabla-alternativa-1280", "1280");
  await cerrar(p);
  p = await abrir(sesiones.admin, "/dashboard", "movil");
  await indicadores(p).waitFor();
  verificar(!(await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)), "375 px sin scroll horizontal en el dashboard");
  await capturar(p, "7-dashboard-375", "375");
  await cerrar(p);
  p = await abrir(sesiones.admin, "/dashboard", "escritorio", "oscuro");
  await indicadores(p).waitFor();
  await capturar(p, "7-dashboard-oscuro-1280", "1280");
  await cerrar(p);

  // Reportes: CSV con BOM y fórmulas neutralizadas, e impresión.
  const codigoFormula = `E2EF-${marca}`;
  const creado = await api("/api/equipos", {
    metodo: "POST",
    token: token("responsable"),
    cuerpo: { codigoPatrimonial: codigoFormula, nombre: "=1+1", categoria: "Laptops", marca: "Dell" },
  });
  verificar(creado.status === 201, "equipo de prueba con nombre «=1+1» creado para comprobar el escape de fórmulas");
  const disponibles = await totalApi("/api/equipos?estado=Disponible&tamano=1", "admin");
  p = await abrir(sesiones.admin, "/reportes");
  await p.getByText(`${disponibles} filas`, { exact: true }).waitFor({ timeout: 20000 });
  verificar(true, `reporte «Equipos disponibles»: ${disponibles} filas, igual que la API`);
  const [descarga] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: "Exportar CSV" }).click()]);
  const archivo = resolve(evidencias, "7-equipos-disponibles.csv");
  await descarga.saveAs(archivo);
  const bytes = readFileSync(archivo);
  verificar(bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf, "el CSV empieza con la marca BOM de UTF-8 (EF BB BF)");
  const csv = bytes.toString("utf8").replace(/^﻿/, "");
  const lineas = csv.trimEnd().split("\r\n");
  verificar(lineas[0] === "Código,Nombre,Categoría,Marca,Estado", "el CSV lleva el encabezado con acentos");
  verificar(lineas.length - 1 === disponibles, `el CSV tiene ${lineas.length - 1} filas de datos, igual que la API (${disponibles})`);
  verificar(lineas.some((l) => l.startsWith(`${codigoFormula},'=1+1,`)), "una celda que empieza con «=» se exporta como «'=1+1» (sin inyección de fórmulas)");
  verificar(!lineas.slice(1).some((l) => /^[^,]*,[=+\-@]/.test(l)), "ninguna celda del CSV empieza con = + - @");
  writeFileSync(resolve(evidencias, "7-equipos-disponibles-primeras-lineas.txt"), lineas.slice(0, 6).join("\n") + "\n");
  await p.getByRole("tab", { name: "Préstamos por área" }).click();
  await p.getByText("Ventas").first().waitFor().catch(() => {});
  await p.getByRole("tab", { name: "Movimientos históricos" }).click();
  await p.getByText(/\d+ filas?/).first().waitFor({ timeout: 20000 });
  verificar(true, "el Administrador tiene el reporte de movimientos históricos");
  await p.getByRole("tab", { name: "Equipos disponibles" }).click();
  await p.getByText(`${disponibles} filas`, { exact: true }).waitFor({ timeout: 20000 });
  await capturar(p, "7-reporte-1280", "1280");
  await p.emulateMedia({ media: "print" });
  verificar(!(await p.getByRole("navigation", { name: "Principal" }).isVisible()), "al imprimir se oculta el menú lateral");
  verificar(!(await p.getByRole("button", { name: "Exportar CSV" }).isVisible()), "al imprimir se ocultan los botones");
  verificar(await p.getByText(/Generado el \d{2}\/\d{2}\/\d{4} por /).isVisible(), "al imprimir aparece quién y cuándo generó el reporte");
  await p.pdf({ path: resolve(evidencias, "7-reporte-imprimible.pdf"), format: "A4" });
  verificar(true, "vista imprimible: PDF generado con la regla de impresión");
  await cerrar(p);

  // Movimientos (RF-17): total y filtro de entidad contra la API; el Responsable no tiene acceso.
  const movimientos = await totalApi("/api/movimientos?tamano=1", "admin");
  p = await abrir(sesiones.admin, "/movimientos");
  await p.getByRole("table").waitFor();
  await esperarTotal(p, movimientos);
  verificar(true, `movimientos: ${movimientos}, igual que la API`);
  const dePrestamos = await totalApi("/api/movimientos?entidad=Prestamo&tamano=1", "admin");
  await p.getByLabel("Entidad", { exact: true }).selectOption("Prestamo");
  await esperarTotal(p, dePrestamos);
  verificar(true, `filtro por entidad «Préstamo»: ${dePrestamos}, igual que la API`);
  await capturar(p, "7-movimientos-1280", "1280");
  await cerrar(p);
  p = await abrir(sesiones.responsable, "/movimientos");
  await p.getByText(/permiso/i).first().waitFor();
  verificar(true, "el Responsable que abre /movimientos recibe la pantalla de sin permiso");
  verificar((await p.getByRole("link", { name: "Movimientos" }).count()) === 0, "el menú del Responsable no ofrece «Movimientos»");
  await cerrar(p);

  verificarConsola(verificar, erroresDeConsola);
} finally {
  await navegador.close();
}
terminar(fallos, "Salida de datos: los escenarios 5 a 7 pasaron con la API y la base reales.");
