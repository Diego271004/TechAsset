// Fase 4: escenarios 1 a 4 del caso por la interfaz real, con la API y la base reales (sin interceptar ninguna ruta).
//   1 registrar usuario · 2 registrar equipo · 3 registrar préstamo (solicitar, aprobar y registro directo) · 4 registrar devolución
// Requiere: frontend en :5180, API en :5263 y la base creada con los scripts de database/ (datos de prueba incluidos).
// Uso: CLAVE_PRUEBA=<clave de prueba> node entrada-datos.mjs
// Las capturas (1280 y 375 px, también en modo oscuro) van a TechAsset_archivo/evidencias/entrada-datos.
import {
  ANCHOS,
  BASE,
  abrirNavegador,
  api,
  capturar as capturarLib,
  carpeta,
  crearVerificador,
  sesionesPorRol,
  nuevaPagina,
  paso,
  terminar,
} from "./lib.mjs";

/** Captura la página completa: primero se agranda la ventana al alto del documento (así la barra y el menú fijos no se parten). */
async function capturar(pagina, destino, nombre, ancho) {
  const vista = pagina.viewportSize();
  const alto = await pagina.evaluate(() => document.documentElement.scrollHeight);
  await pagina.setViewportSize({ width: vista.width, height: Math.max(vista.height, alto) });
  await capturarLib(pagina, destino, nombre, ancho);
  await pagina.setViewportSize(vista);
}

const evidencias = carpeta("../TechAsset_archivo/evidencias/entrada-datos");
const navegador = await abrirNavegador();
const { verificar, fallos } = crearVerificador();
const marca = Date.now().toString(36).toUpperCase();
const CORREO_NUEVO = `e2e.${marca.toLowerCase()}@innovatech.com.pe`;
const CODIGO_NUEVO = `E2E-${marca}`;
const erroresDeConsola = [];

/** Abre una página con la sesión indicada y registra los errores de consola (los 4xx esperados no cuentan). */
async function abrir(sesion, ruta, ancho = "escritorio", tema = "claro") {
  const pagina = await nuevaPagina(navegador, ancho, sesion, tema);
  pagina.on("pageerror", (e) => erroresDeConsola.push(`${ruta}: ${e.message}`));
  pagina.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !/Failed to load resource/.test(m.text()) &&
      erroresDeConsola.push(`${ruta}: ${m.text()}`),
  );
  await pagina.goto(`${BASE}${ruta}`);
  return pagina;
}
const cerrar = (pagina) => pagina.context().close();
const textoDeError = (pagina, etiqueta) =>
  pagina.getByLabel(etiqueta, { exact: true }).evaluate((campo) => {
    const ids = (campo.getAttribute("aria-describedby") ?? "").split(" ");
    return ids.map((id) => document.getElementById(id)).find((n) => n?.id.endsWith("-error"))?.textContent ?? null;
  });
const tieneFoco = (pagina, etiqueta) =>
  pagina.getByLabel(etiqueta, { exact: true }).evaluate((campo) => campo === document.activeElement);
const hoy = () => new Date(Date.now() - 5 * 3600e3);
const dmy = (dias) => {
  const f = new Date(hoy().getTime() + dias * 86400e3);
  const dos = (n) => String(n).padStart(2, "0");
  return `${dos(f.getUTCDate())}/${dos(f.getUTCMonth() + 1)}/${f.getUTCFullYear()}`;
};

try {
  paso("Sesiones: un inicio de sesión real por rol");
  const { sesiones, token } = await sesionesPorRol(navegador);
  // ------------------------------------------------------------------------------------------ escenario 1
  paso("Escenario 1: registrar un usuario (Administrador)");
  let p = await abrir(sesiones.admin, "/usuarios/nuevo");
  await p.getByRole("heading", { name: "Registrar usuario" }).waitFor();
  await capturar(p, evidencias, "1-usuario-formulario-vacio", "1280");

  await p.getByRole("button", { name: "Registrar usuario" }).click();
  verificar((await textoDeError(p, "Nombres"))?.includes("Ingresa los nombres"), "vacío: error junto a «Nombres»");
  verificar((await textoDeError(p, "Contraseña inicial"))?.includes("Ingresa la contraseña inicial"), "vacío: error junto a la contraseña");
  verificar(await tieneFoco(p, "Nombres"), "vacío: el foco va al primer campo con error");
  await capturar(p, evidencias, "1-usuario-errores-de-validacion", "1280");

  await p.getByLabel("Nombres", { exact: true }).fill("Estela");
  await p.getByLabel("Apellidos", { exact: true }).fill("Prueba Automática");
  await p.getByLabel("Correo institucional", { exact: true }).fill("estela@gmail.com");
  await p.getByLabel("Área", { exact: true }).fill("Calidad");
  await p.getByLabel("Rol", { exact: true }).selectOption("Colaborador");
  await p.getByRole("button", { name: "Generar contraseña segura" }).click();
  await p.getByRole("button", { name: "Registrar usuario" }).click();
  verificar(
    (await textoDeError(p, "Correo institucional"))?.includes("Usa tu correo institucional"),
    "correo de otro dominio: el mismo mensaje del backend",
  );

  await p.getByLabel("Correo institucional", { exact: true }).fill(CORREO_NUEVO.toUpperCase());
  await capturar(p, evidencias, "1-usuario-formulario-lleno", "1280");
  verificar(await p.getByText("Todos los campos son obligatorios.").isVisible(), "el formulario avisa que todos los campos son obligatorios");
  await p.getByRole("button", { name: "Volver" }).click();
  await p.getByRole("dialog", { name: "¿Salir sin guardar?" }).waitFor();
  await capturar(p, evidencias, "1-usuario-salir-sin-guardar", "1280");
  await p.getByRole("button", { name: "Seguir editando" }).click();
  verificar(
    (await p.getByLabel("Nombres", { exact: true }).inputValue()) !== "" && p.url().endsWith("/usuarios/nuevo"),
    "con cambios, «Volver» pregunta y «Seguir editando» conserva lo escrito",
  );
  await p.getByRole("button", { name: "Registrar usuario" }).click();
  await p.waitForURL("**/usuarios");
  await p.getByText("Usuario registrado.").first().waitFor();
  verificar(true, "éxito: vuelve a /usuarios con el aviso «Usuario registrado.»");
  await p.getByLabel("Buscar usuarios").fill("estela");
  await p.getByText("Estela Prueba Automática").waitFor();
  await capturar(p, evidencias, "1-usuario-en-el-listado", "1280");

  const creado = await api("/api/usuarios?texto=estela", { token: token("admin") });
  const usuario = creado.data.elementos.find((u) => u.correo === CORREO_NUEVO);
  verificar(Boolean(usuario) && usuario.habilitado, `la API lo devuelve con el correo normalizado (${CORREO_NUEVO})`);
  verificar(!JSON.stringify(creado.data).includes("$2"), "la API nunca devuelve el hash de la contraseña");

  // correo repetido: 409 junto al campo
  await p.goto(`${BASE}/usuarios/nuevo`);
  await p.getByLabel("Nombres", { exact: true }).fill("Otra");
  await p.getByLabel("Apellidos", { exact: true }).fill("Persona");
  await p.getByLabel("Correo institucional", { exact: true }).fill(CORREO_NUEVO);
  await p.getByLabel("Área", { exact: true }).fill("Calidad");
  await p.getByLabel("Rol", { exact: true }).selectOption("Colaborador");
  await p.getByLabel("Contraseña inicial", { exact: true }).fill("Clave-Segura-2026");
  await p.getByRole("button", { name: "Registrar usuario" }).click();
  await p.getByText("Ese correo ya está registrado.").waitFor();
  verificar(await tieneFoco(p, "Correo institucional"), "correo repetido (409, RN-08): error junto al campo y con el foco");
  await capturar(p, evidencias, "1-usuario-correo-repetido-409", "1280");

  // deshabilitar con confirmación (RN-09)
  await p.goto(`${BASE}/usuarios`);
  await p.getByLabel("Buscar usuarios").fill("estela");
  await p.getByRole("button", { name: "Deshabilitar a Estela Prueba Automática" }).click();
  await p.getByRole("dialog").waitFor();
  await capturar(p, evidencias, "1-usuario-modal-deshabilitar", "1280");
  await p.getByRole("dialog").getByRole("button", { name: "Deshabilitar" }).click();
  await p.getByText("Usuario deshabilitado.").first().waitFor();
  const luego = await api(`/api/usuarios/${usuario.id}`, { token: token("admin") });
  verificar(luego.data.habilitado === false, "deshabilitar: la API confirma que el usuario quedó deshabilitado");
  verificar(
    (await p.getByRole("button", { name: /Deshabilitar a Carla Rojas/ }).count()) === 0,
    "el Administrador no puede deshabilitar su propia cuenta (no hay botón)",
  );
  await cerrar(p);

  // 375 px y modo oscuro
  p = await abrir(sesiones.admin, "/usuarios/nuevo", ANCHOS.movil);
  await capturar(p, evidencias, "1-usuario-formulario", "375");
  await cerrar(p);
  p = await abrir(sesiones.admin, "/usuarios/nuevo", "escritorio", "oscuro");
  await capturar(p, evidencias, "1-usuario-formulario-oscuro", "1280");
  await cerrar(p);

  // ------------------------------------------------------------------------------------------ escenario 2
  paso("Escenario 2: registrar un equipo (Responsable de Tecnología)");
  p = await abrir(sesiones.responsable, "/equipos/nuevo");
  await p.getByRole("heading", { name: "Registrar equipo" }).waitFor();
  verificar(
    (await p.getByText("Ejemplo: INV-0042", { exact: false }).count()) > 0,
    "el formato y un ejemplo del código están visibles junto al campo",
  );
  verificar((await p.getByText("etiqueta pegada al equipo").count()) > 0, "la ayuda ilustrada del código está junto al campo");
  await capturar(p, evidencias, "2-equipo-formulario-vacio", "1280");

  await p.getByRole("button", { name: "Registrar equipo" }).click();
  verificar((await textoDeError(p, "Código patrimonial"))?.includes("Ingresa el código patrimonial"), "vacío: error junto al código");
  verificar(await tieneFoco(p, "Código patrimonial"), "vacío: el foco va al código");
  await capturar(p, evidencias, "2-equipo-errores-de-validacion", "1280");

  await p.getByLabel("Código patrimonial", { exact: true }).fill("INV 0042");
  await p.getByRole("button", { name: "Registrar equipo" }).click();
  verificar((await textoDeError(p, "Código patrimonial"))?.includes("sin espacios"), "código con espacios: el mismo mensaje del backend");

  await p.getByLabel("Código patrimonial", { exact: true }).fill(CODIGO_NUEVO.toLowerCase());
  await p.getByLabel("Nombre del equipo", { exact: true }).fill("Laptop de prueba E2E");
  await p.getByLabel("Categoría", { exact: true }).selectOption("Laptops");
  await p.getByLabel("Marca", { exact: true }).fill("Dell");
  await p.getByRole("button", { name: "Registrar equipo" }).click();
  await p.waitForURL("**/equipos");
  await p.getByText("Equipo registrado.").first().waitFor();
  verificar(true, "éxito: vuelve a /equipos con el aviso «Equipo registrado.»");
  await p.getByLabel("Buscar equipos").fill(CODIGO_NUEVO);
  await p.getByText("Laptop de prueba E2E").waitFor();
  await capturar(p, evidencias, "2-equipo-en-el-inventario", "1280");

  const listaEquipos = await api(`/api/equipos?texto=${CODIGO_NUEVO}`, { token: token("responsable") });
  const equipo = listaEquipos.data.elementos[0];
  verificar(equipo?.codigoPatrimonial === CODIGO_NUEVO && equipo.estado === "Disponible", "la API lo guarda con el código en mayúsculas y estado Disponible");

  await p.goto(`${BASE}/equipos/nuevo`);
  await p.getByLabel("Código patrimonial", { exact: true }).fill(CODIGO_NUEVO);
  await p.getByLabel("Nombre del equipo", { exact: true }).fill("Duplicado");
  await p.getByLabel("Categoría", { exact: true }).selectOption("Monitores");
  await p.getByLabel("Marca", { exact: true }).fill("HP");
  await p.getByRole("button", { name: "Registrar equipo" }).click();
  await p.getByText("Ese código patrimonial ya está registrado.").waitFor();
  verificar(await tieneFoco(p, "Código patrimonial"), "código repetido (409, RN-07): error junto al campo y con el foco");
  await capturar(p, evidencias, "2-equipo-codigo-repetido-409", "1280");

  await p.goto(`${BASE}/equipos`);
  await p.getByLabel("Buscar equipos").fill("INV-0002");
  await p.getByRole("button", { name: "Cambiar estado de INV-0002" }).click();
  await p.getByRole("dialog").waitFor();
  verificar((await p.getByRole("dialog").getByText("Un equipo prestado no cambia de estado a mano").count()) > 0, "un equipo Prestado no ofrece cambios de estado y explica por qué");
  await capturar(p, evidencias, "2-equipo-modal-prestado", "1280");
  await p.keyboard.press("Escape");

  await p.getByLabel("Buscar equipos").fill(CODIGO_NUEVO);
  await p.getByRole("button", { name: `Cambiar estado de ${CODIGO_NUEVO}` }).click();
  await p.getByRole("dialog").getByLabel("Nuevo estado").selectOption("Mantenimiento");
  await capturar(p, evidencias, "2-equipo-modal-cambiar-estado", "1280");
  await p.getByRole("dialog").getByRole("button", { name: "Cambiar estado" }).click();
  await p.getByText("Estado del equipo actualizado.").first().waitFor();
  const enMantenimiento = await api(`/api/equipos/${equipo.id}`, { token: token("responsable") });
  verificar(enMantenimiento.data.estado === "Mantenimiento", "cambiar estado: la API confirma Mantenimiento");
  // y de vuelta a Disponible para poder prestarlo en el escenario 3
  await p.getByRole("button", { name: `Cambiar estado de ${CODIGO_NUEVO}` }).click();
  await p.getByRole("dialog").getByLabel("Nuevo estado").selectOption("Disponible");
  await p.getByRole("dialog").getByRole("button", { name: "Cambiar estado" }).click();
  await p.waitForFunction(() => !document.querySelector("[role=dialog]"));
  await cerrar(p);

  p = await abrir(sesiones.responsable, "/equipos/nuevo", ANCHOS.movil);
  await capturar(p, evidencias, "2-equipo-formulario", "375");
  await cerrar(p);
  p = await abrir(sesiones.responsable, "/equipos/nuevo", "escritorio", "oscuro");
  await capturar(p, evidencias, "2-equipo-formulario-oscuro", "1280");
  await cerrar(p);

  // ------------------------------------------------------------------------------------------ escenario 3
  paso("Escenario 3: registrar un préstamo (solicitud del Colaborador, aprobación y registro directo del Responsable)");
  p = await abrir(sesiones.colaborador, "/prestamos/nuevo");
  await p.getByRole("heading", { name: "Solicitar préstamo" }).waitFor();
  await p.getByRole("radio", { name: /INV-0001/ }).waitFor();
  const prestable = await p.getByRole("radio", { name: /INV-0001/ }).isEnabled();
  const noPrestables = await Promise.all(
    ["INV-0002", "INV-0005", "INV-0006"].map((c) => p.getByRole("radio", { name: new RegExp(c) }).isDisabled()),
  );
  verificar(prestable && noPrestables.every(Boolean), "el selector solo permite elegir los equipos Disponibles");
  verificar(
    (await p.getByText("Lo tiene otra persona").count()) > 0 &&
      (await p.getByText("Está en mantenimiento").count()) > 0 &&
      (await p.getByText("Está dado de baja").count()) > 0,
    "los equipos Prestado, en Mantenimiento y de Baja explican por qué no se pueden elegir",
  );
  await capturar(p, evidencias, "3-prestamo-selector-de-equipo", "1280");

  await p.getByRole("button", { name: "Enviar solicitud" }).click();
  verificar((await p.getByText("Selecciona un equipo.").count()) > 0, "vacío: pide elegir un equipo");
  verificar((await textoDeError(p, "Fecha de devolución"))?.includes("Ingresa la fecha de devolución"), "vacío: pide la fecha de devolución");

  await p.getByLabel("Buscar equipo").fill(CODIGO_NUEVO);
  await p.getByRole("radio", { name: new RegExp(CODIGO_NUEVO) }).check();
  await p.getByLabel("Fecha de devolución", { exact: true }).fill(dmy(0).replaceAll("/", ""));
  await p.getByRole("button", { name: "Enviar solicitud" }).click();
  verificar(
    (await textoDeError(p, "Fecha de devolución"))?.includes("debe ser posterior a la fecha de préstamo"),
    "RN-04: devolución el mismo día → mensaje del backend junto al campo",
  );
  await capturar(p, evidencias, "3-prestamo-rn04-en-el-cliente", "1280");

  await p.getByLabel("Fecha de devolución", { exact: true }).fill(dmy(5).replaceAll("/", ""));
  await p.getByRole("button", { name: "Enviar solicitud" }).click();
  await p.waitForURL("**/prestamos");
  await p.getByText("Solicitud enviada. Tecnología la revisará.").first().waitFor();
  verificar(true, "éxito: la solicitud queda registrada y vuelve a «Mis préstamos»");
  await p.getByText(CODIGO_NUEVO).first().waitFor();
  await capturar(p, evidencias, "3-prestamo-mis-prestamos", "1280");
  const mios = await api("/api/prestamos?tamano=50", { token: token("colaborador") });
  const solicitud = mios.data.elementos.find((x) => x.codigoPatrimonial === CODIGO_NUEVO);
  verificar(solicitud?.estado === "Pendiente", "la API la guarda Pendiente, a nombre del colaborador");
  await cerrar(p);

  p = await abrir(sesiones.responsable, "/prestamos");
  await p.getByText("Ana Torres Quiroz").first().waitFor();
  await capturar(p, evidencias, "3-prestamo-bandeja-de-pendientes", "1280");
  await p.getByRole("button", { name: new RegExp(`Aprobar ${CODIGO_NUEVO}`) }).click();
  await p.getByRole("dialog").waitFor();
  await capturar(p, evidencias, "3-prestamo-modal-aprobar", "1280");
  await p.getByRole("dialog").getByRole("button", { name: "Aprobar préstamo" }).click();
  await p.getByText("Préstamo aprobado.").first().waitFor();
  const aprobado = await api(`/api/prestamos/${solicitud.id}`, { token: token("responsable") });
  verificar(aprobado.data.estado === "Activo" && aprobado.data.aprobadoPorId, "aprobar: la API lo deja Activo con el Responsable como aprobador");
  const equipoPrestado = await api(`/api/equipos/${equipo.id}`, { token: token("responsable") });
  verificar(equipoPrestado.data.estado === "Prestado", "aprobar: el equipo queda Prestado");

  // registro directo (S-31) con otro equipo
  const otro = await api("/api/equipos?texto=INV-0017", { token: token("responsable") });
  await p.goto(`${BASE}/prestamos/nuevo`);
  await p.getByRole("heading", { name: "Registrar préstamo a nombre de un colaborador" }).waitFor();
  await p.getByLabel("Buscar colaborador").fill("torres");
  await p.getByLabel("Colaborador", { exact: true }).selectOption({ label: "Ana Torres Quiroz · Finanzas" });
  await p.getByLabel("Buscar equipo").fill("INV-0017");
  await p.getByRole("radio", { name: /INV-0017/ }).check();
  await p.getByLabel("Fecha de devolución", { exact: true }).fill(dmy(3).replaceAll("/", ""));
  await capturar(p, evidencias, "3-prestamo-registro-directo", "1280");
  await p.getByRole("button", { name: "Registrar préstamo" }).click();
  await p.waitForURL("**/prestamos");
  await p.getByText("Préstamo registrado. El equipo ya está prestado.").first().waitFor();
  const directos = await api("/api/prestamos?estado=Activo&tamano=50", { token: token("responsable") });
  const directo = directos.data.elementos.find((x) => x.codigoPatrimonial === "INV-0017");
  verificar(directo?.estado === "Activo" && directo.aprobadoPorNombre === "Mario Huamán Soto", "registro directo (S-31): queda Activo y aprobado por el propio Responsable");
  await cerrar(p);

  p = await abrir(sesiones.colaborador, "/prestamos/nuevo", ANCHOS.movil);
  await p.getByRole("radio", { name: /INV-0001/ }).waitFor();
  await capturar(p, evidencias, "3-prestamo-solicitud", "375");
  await cerrar(p);
  p = await abrir(sesiones.colaborador, "/prestamos/nuevo", "escritorio", "oscuro");
  await p.getByRole("radio", { name: /INV-0001/ }).waitFor();
  await capturar(p, evidencias, "3-prestamo-solicitud-oscuro", "1280");
  await cerrar(p);

  // ------------------------------------------------------------------------------------------ escenario 4
  paso("Escenario 4: registrar una devolución (Responsable de Tecnología)");
  p = await abrir(sesiones.responsable, "/prestamos");
  await p.getByRole("tab", { name: "Activos" }).click();
  await p.getByRole("link", { name: `Registrar devolución de ${CODIGO_NUEVO}` }).click();
  await p.waitForURL(`**/prestamos/${solicitud.id}/devolver`);
  await p.getByRole("heading", { name: "Registrar devolución" }).waitFor();
  await capturar(p, evidencias, "4-devolucion-formulario", "1280");
  await p.getByRole("button", { name: "Registrar devolución" }).click();
  verificar((await textoDeError(p, "Observaciones"))?.includes("Ingresa las observaciones de la devolución"), "RN-10: sin observaciones, error junto al campo");
  verificar(await tieneFoco(p, "Observaciones"), "RN-10: el foco va a las observaciones");
  await capturar(p, evidencias, "4-devolucion-sin-observaciones-rn10", "1280");
  const intacto = await api(`/api/prestamos/${solicitud.id}`, { token: token("responsable") });
  verificar(intacto.data.estado === "Activo", "RN-10: el préstamo sigue Activo (no se envió nada)");

  await p.getByLabel("Observaciones", { exact: true }).fill("Devuelto con cargador y funda. Sin daños.");
  await p.getByRole("button", { name: "Registrar devolución" }).click();
  await p.waitForURL("**/prestamos");
  await p.getByText("Devolución registrada. El equipo vuelve a estar Disponible.").first().waitFor();
  const devuelto = await api(`/api/prestamos/${solicitud.id}`, { token: token("responsable") });
  verificar(devuelto.data.estado === "Devuelto" && devuelto.data.observacion?.includes("Sin daños"), "la API deja el préstamo Devuelto con sus observaciones");
  const libre = await api(`/api/equipos/${equipo.id}`, { token: token("responsable") });
  verificar(libre.data.estado === "Disponible", "el equipo vuelve a estar Disponible");
  await p.getByRole("tab", { name: "Historial" }).click();
  await p.getByText("Devuelto el").first().waitFor();
  await capturar(p, evidencias, "4-devolucion-en-el-historial", "1280");

  const movimientos = await api(`/api/movimientos?tamano=100`, { token: token("admin") });
  const acciones = movimientos.data.elementos.filter((m) => m.detalle === CODIGO_NUEVO).map((m) => `${m.entidad}:${m.accion}`);
  verificar(
    ["Equipo:Registrar", "Prestamo:Solicitar", "Prestamo:Aprobar", "Equipo:Prestar", "Prestamo:Devolver", "Equipo:Liberar"].every((a) => acciones.includes(a)),
    `el historial de movimientos registró cada paso (${[...new Set(acciones)].join(", ")})`,
  );
  await cerrar(p);

  p = await abrir(sesiones.responsable, `/prestamos/${directo.id}/devolver`, ANCHOS.movil);
  await p.getByRole("heading", { name: "Registrar devolución" }).waitFor();
  await capturar(p, evidencias, "4-devolucion-formulario", "375");
  await cerrar(p);
  p = await abrir(sesiones.responsable, `/prestamos/${directo.id}/devolver`, "escritorio", "oscuro");
  await p.getByRole("heading", { name: "Registrar devolución" }).waitFor();
  await capturar(p, evidencias, "4-devolucion-formulario-oscuro", "1280");
  await cerrar(p);

  paso("Consola");
  verificar(erroresDeConsola.length === 0, `cero errores de consola en todos los recorridos (${erroresDeConsola.length}${erroresDeConsola.length ? ": " + erroresDeConsola[0] : ""})`);
} finally {
  await navegador.close();
}
terminar(fallos, "Entrada de datos: los escenarios 1 a 4 pasaron con la API y la base reales.");
