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

const respuestaVacia = (pagina) =>
  pagina.route("**/api/usuarios**", (ruta) =>
    ruta.fulfill({ status: 200, contentType: "application/json", body: "[]" }),
  );

export const PANTALLAS = [
  { id: "landing", ruta: "/", esperar: { nivel: 1, nombre: /Cada equipo/ } },
  { id: "login", ruta: "/login", esperar: { nivel: 1, nombre: "Iniciar sesión" } },
  {
    id: "inicio",
    ruta: "/dashboard",
    sesion: SESION_ADMIN,
    esperar: { nivel: 1, nombre: "Inicio" },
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
