// Revisión de seguridad contra la API y el navegador REALES (Fase 7). Cada comprobación imprime lo que se observó.
//   (a) matriz rol × endpoint, con los códigos HTTP reales   (b) entradas hostiles en búsqueda, orden y filtros
//   (c) mensaje genérico del login y límite de intentos       (d) cabeceras de seguridad y CORS
//   (g) los registros de la API no contienen contraseñas ni hashes   (h) el token de sessionStorage se borra al cerrar sesión
// El login admite 5 intentos por minuto por IP: el guion reparte los inicios de sesión en bloques con 65 s de espera.
// Uso: node tools/demo/demo.mjs e2e seguridad.mjs      Salida: TechAsset_archivo/seguridad/evidencia-http.md
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { API, BASE, CLAVE, RAIZ, abrirNavegador, crearVerificador, nuevaPagina, paso, terminar } from "./lib.mjs";

const { verificar, fallos } = crearVerificador();
const informe = [];
const nota = (texto) => informe.push(texto);
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const ID = "00000000-0000-0000-0000-000000000001";
const ORIGEN = BASE;
const CORREOS = {
  admin: "carla.rojas@innovatech.com.pe",
  responsable: "mario.huaman@innovatech.com.pe",
  colaborador: "ana.torres@innovatech.com.pe",
};

const llamar = async (ruta, { metodo = "GET", token, cuerpo, cabeceras = {} } = {}) => {
  const r = await fetch(`${API}${ruta}`, {
    method: metodo,
    headers: { ...(cuerpo ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...cabeceras },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  const texto = await r.text();
  let json = null;
  try {
    json = JSON.parse(texto);
  } catch {
    /* sin cuerpo JSON */
  }
  return { status: r.status, cabeceras: r.headers, texto, json };
};
const entrar = (correo, clave = CLAVE) => llamar("/api/auth/login", { metodo: "POST", cuerpo: { correo, contrasena: clave } });

// ---- (a) matriz rol × endpoint: la misma de AutorizacionTests, ahora contra la pila real
const MATRIZ = [
  ["GET", "/api/usuarios", [1, 0, 0]], ["GET", `/api/usuarios/${ID}`, [1, 0, 0]], ["POST", "/api/usuarios", [1, 0, 0]],
  ["PUT", `/api/usuarios/${ID}`, [1, 0, 0]], ["PATCH", `/api/usuarios/${ID}/estado`, [1, 0, 0]],
  ["GET", "/api/equipos", [1, 1, 1]], ["GET", `/api/equipos/${ID}`, [1, 1, 1]], ["POST", "/api/equipos", [1, 1, 0]],
  ["PUT", `/api/equipos/${ID}`, [1, 1, 0]], ["PATCH", `/api/equipos/${ID}/estado`, [1, 1, 0]],
  ["GET", "/api/prestamos", [1, 1, 1]], ["GET", "/api/prestamos/activos", [1, 1, 0]], ["GET", `/api/prestamos/${ID}`, [1, 1, 1]],
  ["POST", "/api/prestamos", [0, 0, 1]], ["POST", "/api/prestamos/directo", [0, 1, 0]], ["GET", "/api/colaboradores", [0, 1, 0]],
  ["POST", `/api/prestamos/${ID}/aprobar`, [0, 1, 0]], ["POST", `/api/prestamos/${ID}/rechazar`, [0, 1, 0]],
  ["POST", `/api/prestamos/${ID}/devolucion`, [0, 1, 0]],
  ["GET", "/api/reportes/dashboard", [1, 1, 0]], ["GET", "/api/reportes/equipos-por-estado", [1, 1, 0]],
  ["GET", "/api/reportes/equipos-mas-utilizados", [1, 1, 0]], ["GET", "/api/reportes/prestamos-por-area", [1, 1, 0]],
  ["GET", "/api/movimientos", [1, 0, 0]],
];

paso("(a) Autorización: matriz rol × endpoint contra la API real");
const tokens = {};
for (const [rol, correo] of Object.entries(CORREOS)) {
  const r = await entrar(correo);
  tokens[rol] = r.json?.token;
  verificar(Boolean(tokens[rol]), `inicio de sesión de ${rol}`);
}
nota("## (a) Matriz rol × endpoint (códigos HTTP reales)\n\n«anónimo» es sin token. 403 = el rol no puede; cualquier otro código (400/404/200) = pasó la autorización.\n\n| Método y ruta | anónimo | Administrador | Responsable | Colaborador | Esperado (A/R/C) | ¿Coincide? |\n|---|---|---|---|---|---|---|");
for (const [metodo, ruta, permitido] of MATRIZ) {
  const cuerpo = ["POST", "PUT", "PATCH"].includes(metodo) ? {} : undefined;
  const anonimo = await llamar(ruta, { metodo, cuerpo });
  const fila = [];
  let coincide = anonimo.status === 401;
  for (const [i, rol] of ["admin", "responsable", "colaborador"].entries()) {
    const r = await llamar(ruta, { metodo, token: tokens[rol], cuerpo });
    fila.push(r.status);
    coincide &&= permitido[i] ? r.status !== 403 && r.status !== 401 : r.status === 403;
  }
  verificar(coincide, `${metodo} ${ruta}: anónimo ${anonimo.status}; A/R/C ${fila.join("/")}`);
  nota(`| ${metodo} ${ruta} | ${anonimo.status} | ${fila.join(" | ")} | ${permitido.map((p) => (p ? "sí" : "no")).join("/")} | ${coincide ? "sí" : "**NO**"} |`);
}
for (const metodo of ["DELETE"]) {
  const r = await llamar(`/api/equipos/${ID}`, { metodo, token: tokens.admin });
  verificar(r.status === 405 || r.status === 404, `${metodo} /api/equipos/{id} ni siquiera existe para el Administrador (${r.status})`);
}

// Recursos ajenos por id, con datos reales de la base de prueba
paso("(a) Recursos ajenos por id");
const propios = (await llamar("/api/prestamos?tamano=100", { token: tokens.colaborador })).json;
const todos = (await llamar("/api/prestamos?tamano=100", { token: tokens.admin })).json;
const miId = JSON.parse(Buffer.from(tokens.colaborador.split(".")[1], "base64url").toString()).sub;
const ajeno = todos.elementos.find((p) => p.usuarioId !== miId);
const propio = propios.elementos[0];
const sinTraza = (t) => t.replace(/"traceId":"[^"]*"/, "");
const rAjeno = await llamar(`/api/prestamos/${ajeno.id}`, { token: tokens.colaborador });
const rInexistente = await llamar(`/api/prestamos/${crypto.randomUUID()}`, { token: tokens.colaborador });
const rPropio = propio ? await llamar(`/api/prestamos/${propio.id}`, { token: tokens.colaborador }) : { status: "sin préstamos propios" };
verificar(rAjeno.status === 404 && sinTraza(rAjeno.texto) === sinTraza(rInexistente.texto), `el préstamo de otra persona da ${rAjeno.status}, idéntico a uno inexistente (${rInexistente.status})`);
verificar(rPropio.status === 200, `el préstamo propio da ${rPropio.status}`);
const forzado = await llamar(`/api/prestamos?usuarioId=${ajeno.usuarioId}&tamano=100`, { token: tokens.colaborador });
verificar(forzado.json.elementos.every((p) => p.usuarioId === miId), "pidiendo los préstamos de otra persona por usuarioId, el Colaborador solo recibe los suyos");
for (const ruta of [`/api/usuarios/${miId}`, `/api/usuarios/${ajeno.usuarioId}`]) {
  verificar((await llamar(ruta, { token: tokens.colaborador })).status === 403, `GET ${ruta.replace(/[0-9a-f-]{36}/, "{id}")} como Colaborador: 403`);
}
nota(`\n### Recursos ajenos por id (Colaborador Ana Torres)\n\n| Petición | Resultado |\n|---|---|\n| GET préstamo de otra persona | ${rAjeno.status} (cuerpo idéntico al de un id inexistente, salvo el identificador de traza: ${sinTraza(rAjeno.texto) === sinTraza(rInexistente.texto)}) |\n| GET préstamo propio | ${rPropio.status} |\n| GET préstamos con usuarioId de otra persona | solo devuelve los propios: ${forzado.json.elementos.every((p) => p.usuarioId === miId)} |\n| GET usuario propio u otro | 403 |`);

// Un token ya emitido deja de valer en cuanto la persona se deshabilita (RN-09)
paso("(a) La sesión se corta al deshabilitar a la persona");
const correoNuevo = `seg.${Date.now().toString(36)}@innovatech.com.pe`;
const claveNueva = "Clave#1234";
const nuevo = await llamar("/api/usuarios", { metodo: "POST", token: tokens.admin, cuerpo: { nombres: "Prueba", apellidos: "Seguridad", correo: correoNuevo, area: "Calidad", rol: "Colaborador", habilitado: true, contrasena: claveNueva } });
const sesionNueva = await entrar(correoNuevo, claveNueva);
const antesDeshabilitar = await llamar("/api/equipos?tamano=1", { token: sesionNueva.json?.token });
await llamar(`/api/usuarios/${nuevo.json?.id}/estado`, { metodo: "PATCH", token: tokens.admin, cuerpo: { habilitado: false } });
const despuesDeshabilitar = await llamar("/api/equipos?tamano=1", { token: sesionNueva.json?.token });
verificar(antesDeshabilitar.status === 200 && despuesDeshabilitar.status === 401, `un token emitido antes de deshabilitar da ${antesDeshabilitar.status} y después ${despuesDeshabilitar.status} (la sesión se corta de inmediato)`);
nota(`
### La sesión se corta al deshabilitar

Token emitido con la persona habilitada: ${antesDeshabilitar.status}. Después de que el Administrador la deshabilita, el mismo token: ${despuesDeshabilitar.status}.`);

// ---- (b) entradas hostiles
paso("(b) Inyección: entradas hostiles en búsqueda, orden y filtros");
const totalEquipos = (await llamar("/api/equipos?tamano=1", { token: tokens.admin })).json.total;
const hostiles = [
  ["texto con comilla y OR 1=1", "/api/equipos?texto=" + encodeURIComponent("' OR 1=1 --")],
  ["texto con punto y coma y DROP", "/api/equipos?texto=" + encodeURIComponent("x'; DROP TABLE equipos; --")],
  ["comodín % literal", "/api/equipos?texto=%25"],
  ["marca con comilla", "/api/equipos?marca=" + encodeURIComponent("Dell' OR '1'='1")],
  ["usuarios: texto con UNION", "/api/usuarios?texto=" + encodeURIComponent("' UNION SELECT contrasena_hash FROM usuarios --")],
];
nota("\n## (b) Entradas hostiles\n\n| Entrada | Código | Resultado |\n|---|---:|---|");
for (const [nombre, ruta] of hostiles) {
  const r = await llamar(ruta, { token: tokens.admin });
  const sinFuga = !/\$2[abxy]\$/.test(r.texto) && !/contrasena/i.test(r.texto);
  verificar(r.status === 200 && sinFuga && (r.json?.total ?? 0) === 0, `${nombre}: 200, 0 resultados, sin hashes en la respuesta`);
  nota(`| ${nombre} | ${r.status} | ${r.json?.total ?? "?"} resultados, sin hashes: ${sinFuga} |`);
}
for (const orden of ["codigo; DROP TABLE equipos", "nombre desc, (select 1)", "precio", "codigo' OR '1'='1"]) {
  const r = await llamar(`/api/equipos?orden=${encodeURIComponent(orden)}`, { token: tokens.admin });
  verificar(r.status === 400 && Boolean(r.json?.errors?.orden), `orden «${orden}» se rechaza con 400 y mensaje (lista fija de columnas)`);
  nota(`| orden=${orden} | ${r.status} | ${r.json?.errors?.orden?.[0] ?? r.texto.slice(0, 60)} |`);
}
const despues = (await llamar("/api/equipos?tamano=1", { token: tokens.admin })).json.total;
verificar(despues === totalEquipos, `después de todo, la tabla de equipos sigue intacta (${despues} de ${totalEquipos})`);

// ---- (d) cabeceras y CORS
paso("(d) Cabeceras de seguridad y CORS");
nota("\n## (d) Cabeceras y CORS\n\n| Respuesta | Cabecera | Valor |\n|---|---|---|");
for (const [nombre, ruta, token] of [["200 con sesión", "/api/equipos?tamano=1", tokens.admin], ["401 sin sesión", "/api/equipos", null], ["404", "/api/no-existe", null]]) {
  const r = await llamar(ruta, { token });
  for (const cab of ["x-content-type-options", "x-frame-options", "referrer-policy", "content-security-policy", "cache-control"]) {
    const valor = r.cabeceras.get(cab);
    verificar(Boolean(valor), `${nombre}: ${cab} = ${valor ?? "(ausente)"}`);
    nota(`| ${nombre} | ${cab} | ${valor ?? "**ausente**"} |`);
  }
}
const server = (await llamar("/api/salud")).cabeceras.get("server");
nota(`\nCabecera Server: ${server ?? "(ausente)"}.`);
const preflight = async (origen, metodo) =>
  llamar("/api/equipos/" + ID + "/estado", { metodo: "OPTIONS", cabeceras: { Origin: origen, "Access-Control-Request-Method": metodo, "Access-Control-Request-Headers": "content-type,authorization" } });
const bueno = await preflight(ORIGEN, "PATCH");
const malo = await preflight("http://sitio-ajeno.example", "PATCH");
const delete_ = await preflight(ORIGEN, "DELETE");
verificar(bueno.cabeceras.get("access-control-allow-origin") === ORIGEN, `CORS: el origen del frontend (${ORIGEN}) se permite`);
verificar(!malo.cabeceras.get("access-control-allow-origin"), "CORS: un origen ajeno no recibe Access-Control-Allow-Origin");
verificar(!(delete_.cabeceras.get("access-control-allow-methods") ?? "").includes("DELETE"), "CORS: DELETE no se anuncia como permitido");
verificar(!bueno.cabeceras.get("access-control-allow-credentials"), "CORS: sin credenciales (el token viaja en la cabecera Authorization, no en cookies)");
nota(`\nCORS: origen del frontend → ${bueno.cabeceras.get("access-control-allow-origin")}; origen ajeno → ${malo.cabeceras.get("access-control-allow-origin") ?? "sin cabecera"}; métodos anunciados: ${bueno.cabeceras.get("access-control-allow-methods")}; credenciales: ${bueno.cabeceras.get("access-control-allow-credentials") ?? "no"}.`);

// ---- (c) mensaje genérico y límite de intentos (consume la ventana de 5 intentos: se espera antes)
paso("(c) Login: mensaje genérico y límite de intentos");
console.log("   (espera de 65 s para empezar una ventana nueva del límite de intentos)");
await esperar(65_000);
const CANARIO = "ClaveCanario-Zq7!";
const intentos = [
  ["clave errónea, usuario existente", CORREOS.admin, CANARIO],
  ["correo que no existe", "nadie.existe@innovatech.com.pe", CANARIO],
  ["usuario deshabilitado con su clave correcta", "miguel.soto@innovatech.com.pe", CLAVE],
  ["clave errónea, otro usuario", CORREOS.colaborador, CANARIO],
  ["clave errónea, otra vez", CORREOS.admin, CANARIO + "2"],
];
nota("\n## (c) Login\n\n| Intento | Código | Mensaje |\n|---|---:|---|");
const mensajes = [];
for (const [nombre, correo, clave] of intentos) {
  const r = await entrar(correo, clave);
  mensajes.push(`${r.status}:${r.json?.mensaje}`);
  verificar(r.status === 401, `${nombre}: ${r.status} «${r.json?.mensaje}»`);
  nota(`| ${nombre} | ${r.status} | ${r.json?.mensaje} |`);
}
verificar(new Set(mensajes).size === 1, "los cinco rechazos tienen el mismo código y el mismo mensaje: no se distingue «no existe» de «clave errónea» ni de «deshabilitado»");
const sexto = await entrar(CORREOS.admin, CLAVE);
verificar(sexto.status === 429 && sexto.cabeceras.get("retry-after") === "60", `el sexto intento seguido da ${sexto.status} con Retry-After ${sexto.cabeceras.get("retry-after")}, aunque la clave sea correcta`);
nota(`| sexto intento seguido (clave correcta) | ${sexto.status} | ${sexto.json?.mensaje} (Retry-After: ${sexto.cabeceras.get("retry-after")}) |`);

// ---- (g) registros de la API
paso("(g) Registros de la API");
const wsl = (...argumentos) => spawnSync("wsl.exe", ["--", "bash", "-c", ...argumentos], { encoding: "utf8" }).stdout?.trim();
const registro = "${TECHASSET_SEC:-$HOME/.techasset}/api.log";
const lineas = wsl(`wc -l < ${registro}`);
const conCanario = wsl(`grep -c -F '${CANARIO}' ${registro}`);
const conClave = wsl(`grep -c -F "$(cat \${TECHASSET_SEC:-$HOME/.techasset}/clave_prueba.txt)" ${registro}`);
const conHash = wsl(`grep -cE '\\$2[abxy]\\$[0-9]{2}\\$' ${registro}`);
verificar(conCanario === "0", `la clave errónea de las pruebas no aparece en el registro (${lineas} líneas revisadas): ${conCanario} coincidencias`);
verificar(conClave === "0", `la clave real de los usuarios de prueba no aparece en el registro: ${conClave} coincidencias`);
verificar(conHash === "0", `ningún hash BCrypt aparece en el registro: ${conHash} coincidencias`);
nota(`\n## (g) Registros\n\nRegistro de la API revisado tras todos los intentos anteriores (${lineas} líneas): clave errónea usada en las pruebas → ${conCanario} coincidencias; clave real de prueba → ${conClave}; hashes BCrypt → ${conHash}.`);

// ---- (h) token en el navegador
paso("(h) El token se borra al cerrar sesión");
console.log("   (espera de 65 s para el límite de intentos)");
await esperar(65_000);
const navegador = await abrirNavegador();
try {
  const pagina = await nuevaPagina(navegador, "escritorio");
  await pagina.goto(`${BASE}/login`);
  await pagina.getByLabel("Correo institucional").fill(CORREOS.colaborador);
  await pagina.getByLabel("Contraseña", { exact: true }).fill(CLAVE);
  await pagina.getByRole("button", { name: "Ingresar" }).click();
  await pagina.waitForURL("**/dashboard");
  const almacenes = () => pagina.evaluate(() => ({
    sesion: sessionStorage.getItem("techasset.sesion"),
    clavesSession: Object.keys(sessionStorage),
    clavesLocal: Object.keys(localStorage),
    localConToken: Object.values({ ...localStorage }).some((v) => /eyJ[\w-]{10,}\.[\w-]{10,}\./.test(v)),
    cookies: document.cookie,
  }));
  const dentro = await almacenes();
  verificar(Boolean(dentro.sesion) && JSON.parse(dentro.sesion).token?.split(".").length === 3, "con la sesión iniciada, el token está en sessionStorage");
  verificar(!dentro.localConToken, "ningún token en localStorage");
  verificar(dentro.cookies === "", "ninguna cookie accesible desde el script");
  await pagina.getByRole("button", { name: /Colaborador|Ana/ }).first().click().catch(() => {});
  await pagina.getByRole("button", { name: "Cerrar sesión" }).click();
  await pagina.waitForURL((url) => !url.pathname.startsWith("/dashboard"));
  const fuera = await almacenes();
  verificar(fuera.sesion === null && fuera.clavesSession.length === 0, `al cerrar sesión sessionStorage queda vacío (${fuera.clavesSession.length} claves)`);
  verificar(!fuera.localConToken, "tampoco hay token en localStorage tras cerrar sesión");
  await pagina.goto(`${BASE}/dashboard`);
  await pagina.waitForURL("**/login", { timeout: 10000 });
  verificar(true, "con la sesión cerrada, /dashboard redirige al login");
  await pagina.goBack();
  await pagina.waitForTimeout(500);
  verificar(!(await pagina.evaluate(() => sessionStorage.getItem("techasset.sesion"))), "el botón «Atrás» no devuelve la sesión");
  nota("\n## (h) Token en el navegador\n\nCon la sesión iniciada: token solo en sessionStorage (no en localStorage ni cookies). Al cerrar sesión: sessionStorage vacío; /dashboard redirige al login; «Atrás» no recupera la sesión.");
} finally {
  await navegador.close();
}

const carpeta = resolve(RAIZ, "../TechAsset_archivo/seguridad");
mkdirSync(carpeta, { recursive: true });
writeFileSync(resolve(carpeta, "evidencia-http.md"), `# Evidencia de la revisión de seguridad contra la pila real\n\nGenerada el ${new Date().toISOString()} por \`tools/e2e/seguridad.mjs\`.\n\n${informe.join("\n")}\n`);
terminar(fallos, "Seguridad: todas las comprobaciones HTTP y de navegador pasaron.");
