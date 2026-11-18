// R-35: recorrido de cada control de las pantallas de la Fase 0C, uno por uno, con registro de errores de consola.
// Uso: CLAVE_PRUEBA=x node recorrido.mjs   (el frontend debe estar en :5180). Sin API: sesión simulada.
import { BASE, abrirNavegador, comprobarAccesosDeLaLanding, crearVerificador, nuevaSesionConConsola, paso, terminar } from "./lib.mjs";
import { SESION_ADMIN } from "./pantallas.mjs";

const navegador = await abrirNavegador();
const { verificar, fallos } = crearVerificador();
// Aquí se registran todos los errores de consola: más abajo se descartan solo los de red esperados.
const nuevaSesion = (sesion = null) =>
  nuevaSesionConConsola(navegador, { sesion, permisos: ["clipboard-read", "clipboard-write"], ignorar: /(?!)/ });

try {
  paso("Landing");
  let { contexto, pagina, errores } = await nuevaSesion();
  await comprobarAccesosDeLaLanding(pagina, verificar);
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
  // El Inicio ahora pide indicadores a la API: aquí se simulan (este recorrido es de controles, sin servidor).
  await pagina.route("**/api/reportes/dashboard", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ totalEquipos: 0, equiposDisponibles: 0, equiposPrestados: 0, equiposEnMantenimiento: 0, totalPrestamos: 0, areaMayorUso: null, prestamosAreaMayorUso: 0 }) }));
  await pagina.route("**/api/reportes/equipos-por-estado", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  await pagina.route("**/api/reportes/equipos-mas-utilizados**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  await pagina.route("**/api/reportes/prestamos-por-area", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  await pagina.route("**/api/usuarios**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ elementos: [], total: 0, pagina: 1, tamano: 10, totalPaginas: 0 }) }));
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
  verificar(await pagina.getByText("Ingresa los nombres.").isVisible().catch(() => false), "enviar con campos vacíos muestra errores junto a los campos");
  await pagina.getByRole("button", { name: "Volver" }).click(); // hay una contraseña escrita: pregunta antes de salir
  await pagina.getByRole("button", { name: "Salir sin guardar" }).click();
  await pagina.waitForURL("**/usuarios");
  verificar(true, "«Volver» con datos escritos pregunta y «Salir sin guardar» -> /usuarios");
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
terminar(fallos, "Recorrido: todos los controles responden como se espera.");
