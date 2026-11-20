// Sesión por expirar con la API y la base REALES (WCAG 2.2.1): aviso, renovación, expiración y borrador recuperado.
// Requiere la API arrancada con una expiración corta:  Jwt__MinutosExpiracion=4  (el aviso sale 120 s antes de expirar).
// Uso: node tools/demo/demo.mjs e2e sesion-real.mjs     (tarda unos 9 minutos)
// Evidencias: TechAsset_archivo/evidencias/identidad/sesion-real/
import {
  BASE,
  abrirNavegador,
  carpeta,
  crearVerificador,
  iniciarSesion,
  leerSesion,
  nuevaSesionConConsola,
  paso,
  terminar,
} from "./lib.mjs";

const CORREO = "carla.rojas@innovatech.com.pe";
const CLAVE_BORRADOR = "ContraseñaQueNoDebeGuardarse-81";
const evidencias = carpeta("../TechAsset_archivo/evidencias/identidad/sesion-real");
const navegador = await abrirNavegador();
const { verificar, fallos } = crearVerificador();
const { contexto, pagina, errores } = await nuevaSesionConConsola(navegador);

const claves = (p) => p.evaluate(() => Object.keys(sessionStorage));
const borradores = (p) =>
  p.evaluate(() =>
    Object.entries(sessionStorage)
      .filter(([clave]) => clave.startsWith("techasset.borrador"))
      .map(([clave, valor]) => ({ clave, valor })),
  );

try {
  paso("1. Inicio de sesión real y duración de la sesión emitida por la API");
  await iniciarSesion(pagina, CORREO);
  await pagina.waitForURL(/\/dashboard|\/inicio|\/equipos/, { timeout: 15000 });
  const sesion1 = JSON.parse(await leerSesion(pagina));
  const minutos = (Date.parse(sesion1.expiraEn) - Date.now()) / 60000;
  console.log(`   la sesión emitida dura ${minutos.toFixed(2)} min`);
  verificar(minutos > 3 && minutos <= 4.1, "la API emite una sesión de 4 minutos (configuración de prueba)");
  verificar((await pagina.getByRole("alertdialog").count()) === 0, "con tiempo de sobra no hay aviso");

  paso("2. Se escribe un formulario con una contraseña y se espera el aviso (120 s antes de expirar)");
  await pagina.goto(`${BASE}/usuarios/nuevo`);
  await pagina.getByLabel("Nombres", { exact: true }).fill("Estela");
  await pagina.getByLabel("Apellidos", { exact: true }).fill("Prueba de Sesión");
  await pagina.getByLabel("Área", { exact: true }).fill("Calidad");
  await pagina.locator("#contrasena").fill(CLAVE_BORRADOR);
  await pagina.waitForTimeout(1500);
  const aviso = pagina.getByRole("alertdialog");
  await aviso.waitFor({ timeout: 150_000 });
  await pagina.screenshot({ path: `${evidencias}/aviso-1280.png` });
  verificar((await aviso.getByText("Tu sesión está por terminar").count()) === 1, "aparece «Tu sesión está por terminar»");
  verificar(
    await pagina.evaluate(() => document.querySelector('[role="alertdialog"]')?.contains(document.activeElement) ?? false),
    "el foco entra en el aviso",
  );
  verificar((await pagina.getByRole("alertdialog").count()) === 1, "hay UN solo aviso (no duplicado)");
  const guardados = await borradores(pagina);
  verificar(guardados.length >= 1, `el borrador se guarda en sessionStorage (${guardados.length} clave)`);
  verificar(
    guardados.every((b) => !b.valor.includes(CLAVE_BORRADOR)) && !JSON.stringify(await claves(pagina)).includes(CLAVE_BORRADOR),
    "el borrador NO contiene la contraseña",
  );
  verificar(guardados.some((b) => b.valor.includes("Estela")), "el borrador sí contiene los campos de texto");

  paso("3. «Seguir conectado» renueva la sesión con la API real");
  const antes = Date.parse(JSON.parse(await leerSesion(pagina)).expiraEn);
  await aviso.getByRole("button", { name: "Seguir conectado" }).click();
  await aviso.waitFor({ state: "detached", timeout: 15000 });
  const despues = Date.parse(JSON.parse(await leerSesion(pagina)).expiraEn);
  verificar(despues - antes > 60_000, `la nueva expiración es ${Math.round((despues - antes) / 1000)} s posterior`);
  verificar(pagina.url().includes("/usuarios/nuevo"), "se sigue en el formulario");
  verificar((await pagina.getByLabel("Nombres", { exact: true }).inputValue()) === "Estela", "el texto escrito sigue ahí");

  paso("4. Segundo aviso: no se pulsa nada y la sesión expira");
  await aviso.waitFor({ timeout: 150_000 });
  await pagina.waitForURL(/\/login/, { timeout: 150_000 });
  await pagina.screenshot({ path: `${evidencias}/login-tras-expirar-1280.png` });
  verificar(true, "al expirar se vuelve al inicio de sesión");
  verificar((await leerSesion(pagina)) === null, "la sesión guardada se borró");
  const tras = await borradores(pagina);
  verificar(tras.length >= 1, "el borrador sobrevive a la expiración");
  verificar(tras.every((b) => !b.valor.includes(CLAVE_BORRADOR)), "y sigue sin contraseña");

  paso("5. Se vuelve a entrar y el formulario recupera lo escrito, sin la contraseña");
  await iniciarSesion(pagina, CORREO);
  await pagina.waitForURL(/\/dashboard|\/inicio|\/equipos|\/usuarios/, { timeout: 15000 });
  await pagina.goto(`${BASE}/usuarios/nuevo`);
  await pagina.getByLabel("Nombres", { exact: true }).waitFor();
  await pagina.waitForTimeout(800);
  await pagina.screenshot({ path: `${evidencias}/borrador-recuperado-1280.png` });
  verificar((await pagina.getByLabel("Nombres", { exact: true }).inputValue()) === "Estela", "Nombres recuperado");
  verificar((await pagina.getByLabel("Apellidos", { exact: true }).inputValue()) === "Prueba de Sesión", "Apellidos recuperado");
  verificar((await pagina.locator("#contrasena").inputValue()) === "", "la contraseña NO se recupera");
  verificar((await pagina.getByText("Recuperamos lo que estabas escribiendo").count()) >= 1, "se avisa «Recuperamos lo que estabas escribiendo»");
  await pagina.getByRole("button", { name: "Descartar borrador" }).click();
  verificar((await pagina.getByLabel("Nombres", { exact: true }).inputValue()) === "", "«Descartar borrador» limpia el formulario");
  verificar((await borradores(pagina)).length === 0, "y borra el borrador guardado");

  verificar(errores.length === 0, `sin errores de consola${errores.length ? `: ${errores.join(" | ")}` : ""}`);
} finally {
  await contexto.close();
  await navegador.close();
}
terminar(fallos, "Sesión real: aviso, renovación, expiración y borrador verificados.");
