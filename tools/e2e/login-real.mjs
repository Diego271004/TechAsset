// Landing y login con la API y la base REALES (sin sesión simulada ni rutas interceptadas).
// Requiere: frontend en :5180, API en :5263 y la base creada con los scripts de database/.
// Uso: CLAVE_PRUEBA=<clave de prueba> node login-real.mjs
import { API, BASE, abrirNavegador, api, capturar, carpeta, ok, paso, tokenDe } from "./lib.mjs";
import { CLAVE } from "./lib.mjs";

const CREDENCIALES_INVALIDAS =
  "El correo o la contraseña no son correctos. Revisa ambos datos e inténtalo de nuevo.";
const DEMASIADOS_INTENTOS = "Has realizado demasiados intentos. Espera 1 minuto y vuelve a intentarlo.";
const USUARIOS = [
  ["Administrador", "carla.rojas@innovatech.com.pe", "Carla Rojas Medina"],
  ["ResponsableTecnologia", "mario.huaman@innovatech.com.pe", "Mario Huamán Soto"],
  ["Colaborador", "ana.torres@innovatech.com.pe", "Ana Torres Quiroz"],
];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const evidencias = carpeta("login-real");
const navegador = await abrirNavegador();
const fallos = [];
const verificar = (condicion, texto) => {
  if (condicion) ok(texto);
  else {
    fallos.push(texto);
    console.log(`   FALLO  ${texto}`);
  }
};

async function nuevaSesion() {
  const contexto = await navegador.newContext({ locale: "es-PE", viewport: { width: 1280, height: 900 } });
  const pagina = await contexto.newPage();
  const errores = [];
  pagina.on("pageerror", (e) => errores.push(e.message));
  // Los 401 y 429 del login generan «Failed to load resource»: son la respuesta esperada, no un error de la página.
  pagina.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errores.push(m.text()));
  return { contexto, pagina, errores };
}

// La API limita el login a 5 intentos por minuto y por IP: el guion espera la ventana en vez de saltarse el límite.
const VENTANA_MS = 61_000;
const intentos = [];
async function cupo(necesarios = 1) {
  for (;;) {
    const ahora = Date.now();
    while (intentos.length && ahora - intentos[0] > VENTANA_MS) intentos.shift();
    if (intentos.length + necesarios <= 5) return;
    const espera = VENTANA_MS - (ahora - intentos[0]);
    console.log(`   (espera ${Math.ceil(espera / 1000)} s por el límite de 5 intentos por minuto)`);
    await new Promise((resolver) => setTimeout(resolver, espera));
  }
}

async function entrar(pagina, correo, clave, { forzar = false } = {}) {
  if (!forzar) await cupo();
  intentos.push(Date.now());
  await pagina.goto(`${BASE}/login`);
  await pagina.getByLabel("Correo institucional").fill(correo);
  await pagina.getByLabel("Contraseña", { exact: true }).fill(clave);
  await pagina.getByRole("button", { name: "Ingresar" }).click();
}

try {
  paso("0. La API real responde");
  const salud = await api("/api/salud");
  verificar(salud.status === 200, `GET ${API}/api/salud -> ${salud.status}`);

  paso("1. Landing: los tres accesos llevan al login");
  let { contexto, pagina, errores } = await nuevaSesion();
  for (const [indice, lugar] of [[0, "encabezado"], [1, "portada"], [2, "cierre"]]) {
    await pagina.goto(BASE);
    await pagina.getByRole("link", { name: "Iniciar sesión" }).nth(indice).click();
    await pagina.waitForURL("**/login");
    verificar(true, `«Iniciar sesión» del ${lugar} -> /login`);
  }
  await pagina.goto(BASE);
  await capturar(pagina, evidencias, "01-landing", "1280");
  verificar(errores.length === 0, `landing sin errores de consola (${errores.length})`);
  await contexto.close();

  paso("2. Credenciales incorrectas: el mismo mensaje para clave errónea, correo inexistente y usuario deshabilitado");
  const mensajes = [];
  for (const [caso, correo, clave] of [
    ["clave errónea", "ana.torres@innovatech.com.pe", "clave-erronea-1"],
    ["correo inexistente", "nadie.existe@innovatech.com.pe", CLAVE],
    ["usuario deshabilitado (clave correcta)", "miguel.soto@innovatech.com.pe", CLAVE],
  ]) {
    ({ contexto, pagina, errores } = await nuevaSesion());
    await entrar(pagina, correo, clave);
    await pagina.getByText(CREDENCIALES_INVALIDAS).waitFor();
    mensajes.push(await pagina.getByText(CREDENCIALES_INVALIDAS).first().textContent());
    verificar(new URL(pagina.url()).pathname === "/login", `${caso}: sigue en /login con el mensaje de credenciales`);
    verificar((await pagina.evaluate(() => sessionStorage.getItem("techasset.sesion"))) === null, `${caso}: no queda sesión guardada`);
    if (caso === "clave errónea") await capturar(pagina, evidencias, "02-credenciales-invalidas", "1280");
    verificar(errores.length === 0, `${caso}: sin errores de consola (${errores.length})`);
    await contexto.close();
  }
  verificar(new Set(mensajes).size === 1, "los tres casos muestran exactamente el mismo texto (no revela si el correo existe)");

  paso("3. Formulario vacío: errores junto a cada campo, sin llamar a la API");
  ({ contexto, pagina, errores } = await nuevaSesion());
  let llamadas = 0;
  pagina.on("request", (r) => r.url().includes("/api/auth/login") && (llamadas += 1));
  await pagina.goto(`${BASE}/login`);
  await pagina.getByRole("button", { name: "Ingresar" }).click();
  verificar(await pagina.getByText("Ingresa tu correo").isVisible(), "el correo vacío muestra su mensaje");
  verificar(await pagina.getByText("Ingresa tu contraseña").isVisible(), "la contraseña vacía muestra su mensaje");
  verificar(llamadas === 0, "no se envió ninguna petición de login");
  await contexto.close();

  paso("4. Login real de cada rol: sesión con Id UUID, token que la API acepta y cierre de sesión");
  for (const [rol, correo, nombre] of USUARIOS) {
    ({ contexto, pagina, errores } = await nuevaSesion());
    await entrar(pagina, correo, CLAVE);
    await pagina.waitForURL("**/dashboard");
    const sesion = JSON.parse(await pagina.evaluate(() => sessionStorage.getItem("techasset.sesion")));
    verificar(UUID.test(sesion.usuarioId), `${rol}: usuarioId es un UUID (${sesion.usuarioId.slice(0, 8)}…)`);
    verificar(sesion.rol === rol && sesion.nombreCompleto === nombre, `${rol}: rol y nombre llegan de la API (${sesion.nombreCompleto})`);
    verificar(!/\$2[aby]\$/.test(JSON.stringify(sesion)), `${rol}: la sesión no contiene ningún hash`);
    const yo = await api("/api/auth/me", { token: tokenDe(JSON.stringify(sesion)) });
    verificar(yo.status === 200 && yo.data.correo === correo && yo.data.id === sesion.usuarioId, `${rol}: GET /api/auth/me con su token -> 200 y el mismo Id`);
    await capturar(pagina, evidencias, `03-dashboard-${rol}`, "1280");
    await pagina.getByRole("button", { name: new RegExp(nombre.split(" ")[0]) }).click();
    await pagina.getByRole("button", { name: "Cerrar sesión" }).click();
    await pagina.waitForURL(`${BASE}/`);
    verificar((await pagina.evaluate(() => sessionStorage.getItem("techasset.sesion"))) === null, `${rol}: «Cerrar sesión» borra la sesión`);
    verificar(errores.length === 0, `${rol}: sin errores de consola (${errores.length}${errores.length ? ": " + errores[0] : ""})`);
    await contexto.close();
  }

  paso("5. Rutas protegidas sin sesión llevan a la landing o al login");
  ({ contexto, pagina } = await nuevaSesion());
  await pagina.goto(`${BASE}/usuarios`);
  await pagina.waitForURL((url) => ["/", "/login"].includes(url.pathname));
  verificar(true, `/usuarios sin sesión -> ${new URL(pagina.url()).pathname}`);
  await contexto.close();

  paso("6. Sexto intento en un minuto: la API responde 429 y la pantalla muestra el aviso");
  ({ contexto, pagina, errores } = await nuevaSesion());
  await cupo(5); // empieza con la ventana libre: 5 intentos permitidos y el sexto bloqueado
  for (let intento = 1; intento <= 5; intento++) {
    await entrar(pagina, "ana.torres@innovatech.com.pe", `clave-erronea-${intento}`);
    await pagina.getByText(CREDENCIALES_INVALIDAS).waitFor();
  }
  await entrar(pagina, "ana.torres@innovatech.com.pe", "clave-erronea-6", { forzar: true });
  await pagina.getByText(DEMASIADOS_INTENTOS).waitFor();
  verificar(true, "intento 6: «Has realizado demasiados intentos…» (429 real)");
  await capturar(pagina, evidencias, "04-demasiados-intentos", "1280");
  verificar(errores.length === 0, `sin errores de consola (${errores.length})`);
  await contexto.close();
} finally {
  await navegador.close();
}
if (fallos.length) {
  console.error(`\n${fallos.length} comprobación(es) fallaron`);
  process.exit(1);
}
console.log("\nLogin real: todas las comprobaciones pasaron.");
