// Pantallas del sistema que revisan diseno.mjs (capturas, reflujo, teclado) y axe.mjs (accesibilidad).
// Sin API ni base de datos: la sesión es simulada en sessionStorage y la lista de usuarios se responde vacía.
// Es una comprobación visual y de accesibilidad de la interfaz; no prueba el login contra la API.
export const SESION_ADMIN = JSON.stringify({
  token: "sesion-simulada-para-captura",
  usuarioId: "11111111-1111-4111-8111-111111111111",
  nombreCompleto: "Carla Rojas",
  rol: "Administrador",
  expiraEn: new Date(Date.now() + 3600_000).toISOString(),
});

export const SESION_COLABORADOR = JSON.stringify({
  token: "sesion-simulada-para-captura",
  usuarioId: "44444444-4444-4444-8444-444444444444",
  nombreCompleto: "Luis Quispe",
  rol: "Colaborador",
  expiraEn: new Date(Date.now() + 3600_000).toISOString(),
});

const json = (cuerpo) => ({ status: 200, contentType: "application/json", body: JSON.stringify(cuerpo) });
const PAGINA_VACIA = { elementos: [], total: 0, pagina: 1, tamanoPagina: 10, totalPaginas: 0 };
const INDICADORES_EN_CERO = {
  totalEquipos: 0, equiposDisponibles: 0, equiposPrestados: 0, equiposEnMantenimiento: 0, totalPrestamos: 0, areaMayorUso: null, prestamosAreaMayorUso: 0,
};

// Estas pantallas se capturan sin servidor: las consultas de la API se simulan vacías con el contrato actual (listados
// paginados e indicadores del Inicio).
const respuestaVacia = async (pagina) => {
  await pagina.route("**/api/usuarios**", (ruta) => ruta.fulfill(json(PAGINA_VACIA)));
  await pagina.route("**/api/reportes/dashboard", (ruta) => ruta.fulfill(json(INDICADORES_EN_CERO)));
  await pagina.route("**/api/reportes/equipos-por-estado", (ruta) => ruta.fulfill(json([])));
  await pagina.route("**/api/reportes/equipos-mas-utilizados**", (ruta) => ruta.fulfill(json([])));
  await pagina.route("**/api/reportes/prestamos-por-area", (ruta) => ruta.fulfill(json([])));
};

export const PANTALLAS = [
  { id: "landing", ruta: "/", esperar: { nivel: 1, nombre: /Cada equipo/ } },
  { id: "login", ruta: "/login", esperar: { nivel: 1, nombre: "Iniciar sesión" } },
  {
    id: "inicio",
    ruta: "/dashboard",
    sesion: SESION_ADMIN,
    esperar: { nivel: 1, nombre: "Inicio" },
    antes: respuestaVacia,
  },
  {
    id: "alta-usuario",
    ruta: "/usuarios/nuevo",
    sesion: SESION_ADMIN,
    esperar: { nivel: 1, nombre: "Registrar usuario" },
  },
  {
    id: "alta-usuario-generada",
    ruta: "/usuarios/nuevo",
    sesion: SESION_ADMIN,
    esperar: { nivel: 1, nombre: "Registrar usuario" },
    preparar: async (pagina) => {
      await pagina.getByRole("button", { name: "Generar contraseña segura" }).click();
      await pagina.locator("[aria-relevant] button").first().click(); // cierra el aviso para que no tape la lista en la captura
      await pagina.waitForTimeout(300);
    },
  },
  {
    id: "estado-vacio",
    ruta: "/usuarios",
    sesion: SESION_ADMIN,
    esperar: { nivel: 1, nombre: "Usuarios" },
    antes: respuestaVacia,
    preparar: async (pagina) => {
      await pagina.getByText("Aún no hay usuarios").waitFor();
    },
  },
  { id: "ayuda", ruta: "/ayuda", sesion: SESION_ADMIN, esperar: { nivel: 1, nombre: "Ayuda" } },
  {
    id: "sin-permiso",
    ruta: "/usuarios",
    sesion: SESION_COLABORADOR,
    esperar: { nivel: 1, nombre: /permiso/i },
  },
];

export async function abrirPantalla(pagina, pantalla, base) {
  await pantalla.antes?.(pagina);
  await pagina.goto(`${base}${pantalla.ruta}`);
  await pagina
    .getByRole("heading", { level: pantalla.esperar.nivel, name: pantalla.esperar.nombre })
    .first()
    .waitFor();
  await pantalla.preparar?.(pagina);
  await pagina.evaluate(() => document.fonts.ready);
}
