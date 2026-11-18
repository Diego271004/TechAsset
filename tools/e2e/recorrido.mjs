// R-35: recorrido de cada control de las pantallas de la Fase 0C, uno por uno, con registro de errores de consola.
// Uso: CLAVE_PRUEBA=x node recorrido.mjs   (el frontend debe estar en :5180). Sin API: sesión simulada.
import { BASE, abrirNavegador, ok, paso } from "./lib.mjs";
import { SESION_ADMIN } from "./pantallas.mjs";

const navegador = await abrirNavegador();
const fallos = [];
const verificar = (condicion, texto) => {
  if (condicion) ok(texto);
  else {
    fallos.push(texto);
    console.log(`   FALLO  ${texto}`);
  }
};

async function nuevaSesion(sesion = null) {
  const contexto = await navegador.newContext({ locale: "es-PE", viewport: { width: 1280, height: 900 } });
  await contexto.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
  if (sesion) await contexto.addInitScript((t) => sessionStorage.setItem("techasset.sesion", t), sesion);
  const pagina = await contexto.newPage();
  const errores = [];
  pagina.on("pageerror", (e) => errores.push(e.message));
  pagina.on("console", (m) => m.type() === "error" && errores.push(m.text()));
  return { contexto, pagina, errores };
}

try {
  paso("Landing");
  let { contexto, pagina, errores } = await nuevaSesion();
  for (const [indice, lugar] of [[0, "encabezado"], [1, "portada"], [2, "cierre"]]) {
    await pagina.goto(BASE);
    await pagina.getByRole("link", { name: "Iniciar sesión" }).nth(indice).click();
    await pagina.waitForURL("**/login");
    verificar(true, `«Iniciar sesión» del ${lugar} -> /login`);
  }
  await pagina.goto(BASE);
  await pagina.keyboard.press("Tab");
  await pagina.keyboard.press("Enter");
  verificar(
    (await pagina.evaluate(() => location.hash)) === "#contenido" &&
      (await pagina.evaluate(() => document.activeElement?.id)) === "contenido",
    "«Saltar al contenido» -> #contenido y el foco pasa al contenido",
  );
  const antes = await pagina.evaluate(() => document.documentElement.dataset.tema);
  await pagina.getByRole("button", { name: /Cambiar a modo/ }).click();
  const despues = await pagina.evaluate(() => document.documentElement.dataset.tema);
  verificar(antes !== despues, `interruptor de tema: ${antes} -> ${despues}`);
  await pagina.goto(`${BASE}/no-existe`);
  await pagina.waitForURL(`${BASE}/`);
  verificar(true, "ruta desconocida sin sesión -> landing");
  verificar(errores.length === 0, `landing sin errores de consola (${errores.length})`);
  await contexto.close();

  paso("Login");
  ({ contexto, pagina, errores } = await nuevaSesion());
  await pagina.goto(`${BASE}/login`);
  const clave = pagina.getByLabel("Contraseña", { exact: true });
  await clave.fill("abc123");
  await pagina.getByRole("button", { name: "Mostrar contraseña" }).click();
  verificar((await clave.getAttribute("type")) === "text", "«Mostrar contraseña» muestra el texto");
  verificar(await clave.evaluate((e) => e === document.activeElement), "el foco vuelve al campo tras alternar con el puntero");
  await pagina.getByRole("button", { name: "Ocultar contraseña" }).click();
  verificar((await clave.getAttribute("type")) === "password", "«Ocultar contraseña» vuelve a ocultarla");
  await pagina.getByRole("button", { name: "Ingresar" }).click();
  verificar(await pagina.getByText("Ingresa tu correo").isVisible().catch(() => false), "enviar vacío muestra el error junto al campo");
  verificar(await pagina.getByText("Comunícate con Soporte TI").isVisible(), "la ayuda de recuperación está visible");
  verificar(errores.length === 0, `login sin errores de consola (${errores.length})`);
  await contexto.close();

  paso("Alta de usuario, Ayuda, vacío y errores (Administrador)");
  ({ contexto, pagina, errores } = await nuevaSesion(SESION_ADMIN));
  await pagina.route("**/api/usuarios**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  await pagina.goto(`${BASE}/usuarios`);
  await pagina.getByText("Aún no hay usuarios").waitFor();
  await pagina.getByRole("link", { name: "Nuevo usuario" }).last().click();
  await pagina.waitForURL("**/usuarios/nuevo");
  verificar(true, "estado vacío: «Nuevo usuario» -> /usuarios/nuevo");
  const campo = pagina.getByRole("textbox", { name: "Contraseña inicial" });
  await pagina.getByText("(pendiente)").first().waitFor();
  verificar((await pagina.getByText("(pendiente)").count()) === 3, "los 3 requisitos se ven antes de escribir");
  await campo.fill("abc");
  verificar((await pagina.locator("[role=status]").first().textContent()).includes("1 de 3"), "requisitos en vivo: 1 de 3 con «abc»");
  await pagina.getByRole("button", { name: "Generar contraseña segura" }).click();
  const generada = await campo.inputValue();
  verificar(generada.length === 16 && (await campo.getAttribute("type")) === "text", "«Generar contraseña segura» rellena 16 caracteres y la muestra");
  await pagina.getByRole("button", { name: "Copiar" }).click();
  verificar((await pagina.evaluate(() => navigator.clipboard.readText())) === generada, "«Copiar» deja la contraseña en el portapapeles");
  await pagina.getByRole("button", { name: /Ocultar contraseña/ }).click();
  verificar((await campo.getAttribute("type")) === "password", "«Ocultar contraseña» en el alta");
  await pagina.getByRole("button", { name: "Registrar usuario" }).click();
  verificar(await pagina.getByText(/Ingresa el nombre/).isVisible().catch(() => false), "enviar con campos vacíos muestra errores junto a los campos");
  await pagina.getByRole("button", { name: "Volver" }).click();
  await pagina.waitForURL("**/usuarios");
  verificar(true, "«Volver» -> /usuarios");
  await pagina.getByRole("link", { name: "Ayuda" }).click();
  await pagina.waitForURL("**/ayuda");
  verificar(true, "menú «Ayuda» -> /ayuda");
  await pagina.goto(`${BASE}/no-existe`);
  await pagina.getByRole("link", { name: "Volver al inicio" }).click();
  await pagina.waitForURL("**/dashboard");
  verificar(true, "404: «Volver al inicio» -> /dashboard");
  await pagina.getByRole("button", { name: /Carla Rojas/ }).click();
  await pagina.getByRole("button", { name: "Cerrar sesión" }).click();
  await pagina.waitForURL(`${BASE}/`);
  verificar(true, "«Cerrar sesión» -> landing");
  const ignorados = errores.filter((e) => !/Failed to load resource|net::ERR/.test(e));
  verificar(ignorados.length === 0, `sin errores de consola (${ignorados.length}${ignorados.length ? ": " + ignorados[0] : ""})`);
  await contexto.close();
} finally {
  await navegador.close();
}
if (fallos.length) {
  console.error(`\n${fallos.length} control(es) fallaron`);
  process.exit(1);
}
console.log("\nRecorrido: todos los controles responden como se espera.");
