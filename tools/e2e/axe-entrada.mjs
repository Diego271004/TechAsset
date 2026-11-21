// axe-core (WCAG 2.0/2.1/2.2 A y AA) sobre las pantallas de entrada de datos de la Fase 4, con la API y la base REALES:
// listados, formularios (vacíos y con errores) y los modales de confirmación, en claro y oscuro, a 1280, 375 y 320 px;
// además comprueba que no haya scroll horizontal.
// Requiere: frontend en :5180, API en :5263 y la base con los datos de prueba. Sale con código 1 si hay violaciones.
// Uso: CLAVE_PRUEBA=<clave de prueba> node axe-entrada.mjs
//   AUD_LETRA=normal|grande|muy-grande   tamaño de letra de la aplicación (por defecto normal)
//   AUD_SALIDA=<carpeta>                 dónde dejar el informe (por defecto evidencias/entrada-datos)
// Incluye el aviso de sesión por expirar (se acorta expiraEn a 90 s en el navegador; el token sigue siendo válido en la API).
import {
  BASE,
  abrirNavegador,
  api,
  cerrarInformeAxe,
  correrAxe,
  combinaciones,
  sesionesPorRol,
  nuevaPagina,
  registrarAxe,
} from "./lib.mjs";

const LETRA = process.env.AUD_LETRA ?? "normal";
const acortarSesion = (texto, segundos) => JSON.stringify({ ...JSON.parse(texto), expiraEn: new Date(Date.now() + segundos * 1000).toISOString() });

const navegador = await abrirNavegador();
const informe = [];
let total = 0;

const { sesiones, token } = await sesionesPorRol(navegador);
const primero = async (ruta, rol) => (await api(ruta, { token: token(rol) })).data.elementos[0];
const usuarioId = (await primero("/api/usuarios?texto=torres", "admin")).id;
const equipoId = (await primero("/api/equipos?texto=INV-0001", "responsable")).id;
const activoId = (await primero("/api/prestamos?estado=Activo", "responsable")).id;

const titulo = (nombre) => async (p) => p.getByRole("heading", { level: 1, name: nombre }).first().waitFor();
const enviarVacio = (texto) => async (p) => p.getByRole("button", { name: texto }).click();

// { id, rol, ruta, esperar(p), preparar?(p) }
const PANTALLAS = [
  { id: "usuarios", rol: "admin", ruta: "/usuarios", esperar: async (p) => p.getByRole("table").waitFor() },
  {
    id: "usuarios-modal-deshabilitar",
    rol: "admin",
    ruta: "/usuarios",
    esperar: async (p) => p.getByRole("table").waitFor(),
    preparar: async (p) => {
      await p.getByLabel("Buscar usuarios").fill("torres");
      await p.getByRole("button", { name: "Deshabilitar a Ana Torres Quiroz" }).click();
      await p.getByRole("dialog").waitFor();
    },
  },
  { id: "usuario-nuevo", rol: "admin", ruta: "/usuarios/nuevo", esperar: titulo("Registrar usuario") },
  {
    id: "usuario-nuevo-con-errores",
    rol: "admin",
    ruta: "/usuarios/nuevo",
    esperar: titulo("Registrar usuario"),
    preparar: enviarVacio("Registrar usuario"),
  },
  // ---- Fase 6: salida de datos
  { id: "dashboard-gestion", rol: "admin", ruta: "/dashboard", esperar: async (p) => p.getByRole("region", { name: "Equipos por estado" }).waitFor() },
  {
    id: "dashboard-tabla-alternativa",
    rol: "admin",
    ruta: "/dashboard",
    esperar: async (p) => p.getByRole("region", { name: "Préstamos por área" }).waitFor(),
    preparar: async (p) => {
      while ((await p.getByRole("button", { name: "Ver como tabla" }).count()) > 0) await p.getByRole("button", { name: "Ver como tabla" }).first().click();
    },
  },
  { id: "dashboard-colaborador", rol: "colaborador", ruta: "/dashboard", esperar: async (p) => p.locator('a[href="/prestamos?estado=Activo"]').waitFor() },
  { id: "equipos-filtrados", rol: "responsable", ruta: "/equipos?estado=Prestado&categoria=Laptops&orden=nombre", esperar: async (p) => p.getByRole("list", { name: "Filtros activos" }).waitFor() },
  { id: "equipos-sin-resultados", rol: "responsable", ruta: "/equipos?texto=zzzzzz", esperar: async (p) => p.getByText("No hay equipos con esos filtros.").waitFor() },
  { id: "prestamos-activos", rol: "responsable", ruta: "/prestamos?estado=Activo", esperar: async (p) => p.getByRole("table").waitFor() },
  { id: "prestamos-historial-filtrado", rol: "responsable", ruta: "/prestamos?estado=&texto=torres&desde=2026-01-01", esperar: async (p) => p.getByRole("list", { name: "Filtros activos" }).waitFor() },
  { id: "reportes", rol: "admin", ruta: "/reportes", esperar: async (p) => p.getByText(/\d+ filas?/).first().waitFor() },
  { id: "movimientos", rol: "admin", ruta: "/movimientos", esperar: async (p) => p.getByRole("table").waitFor() },
  { id: "movimientos-sin-resultados", rol: "admin", ruta: "/movimientos?texto=zzzzzz", esperar: async (p) => p.getByText("No hay resultados con esos filtros.").waitFor() },
  {
    id: "usuario-modal-salir-sin-guardar",
    rol: "admin",
    ruta: "/usuarios/nuevo",
    esperar: titulo("Registrar usuario"),
    preparar: async (p) => {
      await p.getByLabel("Nombres", { exact: true }).fill("Rosa");
      await p.getByRole("button", { name: "Volver" }).click();
      await p.getByRole("dialog", { name: "¿Salir sin guardar?" }).waitFor();
    },
  },
  { id: "usuario-editar", rol: "admin", ruta: `/usuarios/${usuarioId}/editar`, esperar: async (p) => p.getByLabel("Nombres", { exact: true }).waitFor() },
  { id: "equipos", rol: "responsable", ruta: "/equipos", esperar: async (p) => p.getByText("Laptop Latitude 5440").waitFor() },
  { id: "equipos-colaborador", rol: "colaborador", ruta: "/equipos", esperar: async (p) => p.getByText("Laptop Latitude 5440").waitFor() },
  {
    id: "equipos-modal-estado",
    rol: "responsable",
    ruta: "/equipos",
    esperar: async (p) => p.getByText("Laptop Latitude 5440").waitFor(),
    preparar: async (p) => {
      await p.getByLabel("Buscar equipos").fill("INV-0001");
      await p.getByRole("button", { name: "Cambiar estado de INV-0001" }).click();
      await p.getByRole("dialog").getByLabel("Nuevo estado").selectOption("Baja");
    },
  },
  { id: "equipo-nuevo", rol: "responsable", ruta: "/equipos/nuevo", esperar: titulo("Registrar equipo") },
  {
    id: "equipo-nuevo-con-errores",
    rol: "responsable",
    ruta: "/equipos/nuevo",
    esperar: titulo("Registrar equipo"),
    preparar: enviarVacio("Registrar equipo"),
  },
  { id: "equipo-editar", rol: "responsable", ruta: `/equipos/${equipoId}/editar`, esperar: async (p) => p.getByLabel("Nombre del equipo").waitFor() },
  { id: "prestamos-pendientes", rol: "responsable", ruta: "/prestamos", esperar: async (p) => p.getByRole("button", { name: /Aprobar/ }).first().waitFor() },
  {
    id: "prestamos-modal-rechazar",
    rol: "responsable",
    ruta: "/prestamos",
    esperar: async (p) => p.getByRole("button", { name: /Rechazar/ }).first().waitFor(),
    preparar: async (p) => {
      await p.getByRole("button", { name: /Rechazar/ }).first().click();
      await p.getByRole("dialog").waitFor();
    },
  },
  { id: "prestamos-colaborador", rol: "colaborador", ruta: "/prestamos", esperar: titulo("Mis préstamos") },
  { id: "prestamo-solicitar", rol: "colaborador", ruta: "/prestamos/nuevo", esperar: async (p) => p.getByRole("radio", { name: /INV-0001/ }).waitFor() },
  {
    id: "prestamo-solicitar-con-errores",
    rol: "colaborador",
    ruta: "/prestamos/nuevo",
    esperar: async (p) => p.getByRole("radio", { name: /INV-0001/ }).waitFor(),
    preparar: enviarVacio("Enviar solicitud"),
  },
  { id: "prestamo-registrar-directo", rol: "responsable", ruta: "/prestamos/nuevo", esperar: async (p) => p.getByRole("radio", { name: /INV-0001/ }).waitFor() },
  { id: "devolucion", rol: "responsable", ruta: `/prestamos/${activoId}/devolver`, esperar: async (p) => p.getByLabel("Observaciones").waitFor() },
  {
    id: "devolucion-con-errores",
    rol: "responsable",
    ruta: `/prestamos/${activoId}/devolver`,
    esperar: async (p) => p.getByLabel("Observaciones").waitFor(),
    preparar: enviarVacio("Registrar devolución"),
  },
];
PANTALLAS.push({ id: "aviso-de-sesion", rol: "admin", ruta: "/dashboard", acortar: 90, esperar: async (p) => p.getByRole("alertdialog").waitFor() });

try {
  for (const pantalla of PANTALLAS) {
    for (const [tema, ancho] of combinaciones(["escritorio", "movil", { width: 320, height: 700 }])) {
      {
        const sesion = pantalla.acortar ? acortarSesion(sesiones[pantalla.rol], pantalla.acortar) : sesiones[pantalla.rol];
        const pagina = await nuevaPagina(navegador, ancho, sesion, tema);
        if (LETRA !== "normal") await pagina.context().addInitScript((l) => localStorage.setItem("techasset.letra", l), LETRA);
        await pagina.goto(`${BASE}${pantalla.ruta}`);
        await pantalla.esperar(pagina);
        await pantalla.preparar?.(pagina);
        await pagina.evaluate(() => document.fonts.ready);
        const nombreAncho = typeof ancho === "object" ? `${ancho.width}px` : ancho;
        const desborda = await pagina.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
        if (desborda) console.log(`   FALLO  scroll horizontal en ${pantalla.id} · ${tema} · ${nombreAncho}`);
        total +=
          registrarAxe(informe, `${pantalla.id} · ${tema} · ${nombreAncho} · letra ${LETRA}`, await correrAxe(pagina), {
            desbordaHorizontalmente: desborda,
          }) + (desborda ? 1 : 0);
        await pagina.context().close();
      }
    }
  }
} finally {
  await navegador.close();
}

cerrarInformeAxe(process.env.AUD_SALIDA ?? "../TechAsset_archivo/evidencias/entrada-datos", informe, total, ` (${PANTALLAS.length} pantallas × claro/oscuro × 1280, 375 y 320 px, letra ${LETRA})`);
