// axe-core (WCAG 2.0/2.1/2.2 A y AA) sobre las pantallas del sistema, en claro y oscuro, a 1280, 375 y 320 px.
// Uso: CLAVE_PRUEBA=x node axe.mjs   (el frontend debe estar en :5180). Sale con código 1 si hay violaciones.
import { BASE, abrirNavegador, cerrarInformeAxe, combinaciones, correrAxe, nuevaPagina, registrarAxe } from "./lib.mjs";
import { PANTALLAS, abrirPantalla } from "./pantallas.mjs";

const navegador = await abrirNavegador();
const informe = [];
let total = 0;

try {
  for (const pantalla of PANTALLAS) {
    for (const [tema, ancho] of combinaciones(["escritorio", "movil", { width: 320, height: 700 }])) {
      {
        const pagina = await nuevaPagina(navegador, ancho, pantalla.sesion ?? null, tema);
        await abrirPantalla(pagina, pantalla, BASE);
        const nombreAncho = typeof ancho === "object" ? `${ancho.width}px` : ancho;
        total += registrarAxe(informe, `${pantalla.id} · ${tema} · ${nombreAncho}`, await correrAxe(pagina));
        await pagina.context().close();
      }
    }
  }
} finally {
  await navegador.close();
}

cerrarInformeAxe("../TechAsset_archivo/evidencias/diseno", informe, total, "");
