// Landing → login → dashboard, a 1280 y 375 px, en claro y oscuro, con capturas.
// Con la API y la base en marcha entra con el usuario real; sin ellas, el último paso usa una sesión simulada
// en sessionStorage (solo muestra el dashboard) y lo avisa: no prueba el login contra la API.
// Uso: CLAVE_PRUEBA="<clave de prueba>" node landing.mjs   (el frontend debe estar en :5180)
import { resolve } from "node:path";
import {
  API,
  BASE,
  CARPETA_EVIDENCIAS,
  abrirNavegador,
  capturar,
  capturasConDesbordamiento,
  esperar,
  iniciarSesion,
  nuevaPagina,
  ok,
  paso,
} from "./lib.mjs";
import { responde } from "./entorno.mjs";

const DESTINO = resolve(CARPETA_EVIDENCIAS, "landing");
const CORREO = "carla.rojas@innovatech.com.pe";
const SESION_SIMULADA = JSON.stringify({
  token: "sesion-simulada-para-captura",
  usuarioId: 1,
  nombreCompleto: "Carla Rojas",
  rol: "Administrador",
  expiraEn: new Date(Date.now() + 3600_000).toISOString(),
});

if (!(await responde(BASE))) {
  console.error(
    `El frontend no responde en ${BASE}. Inícialo con «npm run dev» en frontend/.`,
  );
  process.exit(2);
}
const hayApi = await responde(`${API}/api/salud`);
const navegador = await abrirNavegador();

try {
  for (const tema of ["claro", "oscuro"]) {
    for (const ancho of ["escritorio", "movil"]) {
      paso(`Landing, login y dashboard · tema ${tema} · ${ancho}`);
      const pagina = await nuevaPagina(navegador, ancho, null, tema);

      await pagina.goto(`${BASE}/`);
      await pagina.getByRole("heading", { level: 1 }).waitFor();
      esperar(
        (await pagina.getByRole("heading", { level: 1 }).count()) === 1,
        "la landing tiene un solo h1",
      );
      await pagina.keyboard.press("Tab");
      const enfocado = await pagina.evaluate(
        () => document.activeElement?.textContent,
      );
      esperar(
        enfocado === "Saltar al contenido",
        "el primer Tab enfoca «Saltar al contenido»",
      );
      await pagina.evaluate(() => document.activeElement?.blur());
      await capturar(pagina, DESTINO, `1-landing-${tema}`, ancho);

      await pagina
        .getByRole("link", { name: "Iniciar sesión" })
        .first()
        .click();
      await pagina.waitForURL("**/login");
      ok("«Iniciar sesión» lleva a /login");
      await capturar(pagina, DESTINO, `2-login-${tema}`, ancho);

      if (hayApi) {
        await iniciarSesion(pagina, CORREO);
        await pagina.waitForURL("**/dashboard");
        ok("login real con la API: llega al dashboard");
      } else {
        await pagina
          .context()
          .addInitScript(
            (texto) => sessionStorage.setItem("techasset.sesion", texto),
            SESION_SIMULADA,
          );
        await pagina.goto(`${BASE}/dashboard`);
        console.log(
          "   AVISO  sin API: se usa una sesión simulada; no se probó el login real",
        );
      }
      await pagina.getByRole("heading", { level: 1, name: "Inicio" }).waitFor();
      await capturar(pagina, DESTINO, `3-dashboard-${tema}`, ancho);

      await pagina.getByRole("button", { name: /Carla Rojas/ }).click();
      await pagina.getByRole("button", { name: "Cerrar sesión" }).click();
      await pagina
        .getByRole("heading", { level: 1, name: /Controla el inventario/ })
        .waitFor();
      ok("«Cerrar sesión» vuelve a la landing");
      await pagina.context().close();
    }
  }
} finally {
  await navegador.close();
}

const fallos = capturasConDesbordamiento();
if (fallos.length) {
  console.error(`\n${fallos.length} captura(s) con scroll horizontal`);
  process.exit(1);
}
console.log(`\nLanding: todo en orden. Capturas en ${DESTINO}`);
