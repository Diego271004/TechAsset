# TechAsset — guía de uso del logo

## 1. La marca
- **Idea:** una etiqueta de inventario con una T recortada. Una esquina se deshace en píxeles que suben: lo conocido (controlar equipos), reinventado.
- **Versiones:** horizontal (con y sin lema) · vertical · solo símbolo · solo nombre · símbolo pequeño (sin píxeles) · animada.
- **El lema** «POR INNOVATECH SOLUTIONS» identifica a la empresa dueña del sistema. Es opcional y desaparece en tamaños pequeños.

## 2. Qué archivo usar
| Para… | Archivo |
|---|---|
| Barra superior, landing, login (fondo claro) | `horizontal-sin-lema.svg` (o `horizontal.svg` si hay espacio) |
| Lo mismo sobre fondo oscuro | `horizontal-sin-lema-oscuro.svg` |
| Portada, pie de informe, tarjetas | `vertical.svg` |
| Panel de marca del login y hero de la landing | `simbolo.svg` o `techasset-animado.svg` (con movimiento) |
| Dentro del sistema (barra lateral, 404, estados vacíos) | `simbolo.svg`, **estático** |
| Pestaña del navegador | `web/favicon.svg` (cambia de color según el tema) + `web/favicon.ico` |
| Icono de la app instalada | `web/icon-192.png`, `web/icon-512.png`, `web/maskable-512.png`, `web/apple-touch-icon.png` |
| Un solo color (impresión, sello, fax) | `variantes/*-black.svg`, `*-white.svg`, `*-mono-1e5446.svg` |

## 3. Espacio libre
Deja alrededor del logo un margen de **1/4 de la altura del símbolo** por todos los lados. Escala con el logo; nunca una distancia fija.

## 4. Tamaños mínimos
| Versión | Pantalla | Impresión |
|---|---|---|
| Horizontal con lema | 200 px de ancho | 45 mm |
| Horizontal sin lema | 120 px de ancho | 28 mm |
| Vertical | 120 px de ancho | 28 mm |
| Símbolo completo (con píxeles) | 40 px de alto | 10 mm |
| Símbolo pequeño (`simbolo-pequeno.svg`, favicon) | 16 px | 6 mm |

Por debajo de 40 px los píxeles ya no se distinguen: usa siempre el símbolo pequeño.

## 5. Color
| Nombre | HEX | RGB | Uso |
|---|---|---|---|
| Abeto | `#1E5446` | 30 · 84 · 70 | Etiqueta, botones principales |
| Naranja señal | `#B93C0B` | 185 · 60 · 11 | «Asset», agujero y píxeles |
| Papel | `#F4F0E6` | 244 · 240 · 230 | Fondo claro |
| Tinta | `#1B2420` | 27 · 36 · 32 | «Tech» y texto |
| Abeto claro (oscuro) | `#6FBF9F` | 111 · 191 · 159 | Etiqueta sobre fondo oscuro |
| Naranja claro (oscuro) | `#F08A55` | 240 · 138 · 85 | Señal sobre fondo oscuro |
| Fondo oscuro | `#141A17` | 20 · 26 · 23 | Modo oscuro |

CMYK y Pantone **no están definidos**: si se imprime en offset, pídele al impresor la equivalencia a partir del HEX.

**Parejas aprobadas (contraste medido):** abeto sobre papel 7,7:1 · naranja sobre papel 5,0:1 · abeto claro sobre fondo oscuro 8,1:1 · naranja claro sobre fondo oscuro 7,1:1. Todas cumplen WCAG AA.

## 6. Tipografía
- Nombre y títulos: **Barlow Semi Condensed 700** (licencia OFL). En los logos el nombre ya viene **convertido a trazos**: no lo vuelvas a escribir con la fuente.
- Texto corrido: pila del sistema (no descarga nada).

## 7. Movimiento
- La versión animada (la etiqueta se balancea desde el agujero y los píxeles suben y se disuelven) se usa **solo en la landing y en el panel de marca del login**.
- **Dentro del sistema, el logo no se mueve.** El movimiento distrae de la tarea.
- Se detiene por completo si la persona tiene activado «reducir movimiento». En la landing debe haber un botón visible para pausarlo.
- Nunca parpadea ni se mueve cerca de un campo de formulario.

## 8. Lo que no se hace
No deformar ni estirar · no cambiar los colores fuera de la paleta · no girar · no añadir sombras, contornos ni degradados · no reordenar ni reescalar las partes de un lockup · no ponerlo sobre fondos recargados sin una base lisa · no volver a escribir el nombre con una fuente · no usar la versión animada dentro del sistema.

## 9. Pendiente y límites
- No se hizo una búsqueda de marcas registradas: antes de usar el logo fuera del curso, conviene una.
- El lema y los píxeles se pierden a tamaño pequeño; está previsto con las versiones sin lema y pequeña.
- El tablero de presentación (`tablero.html`) tiene encabezados fijos en inglés: es un límite de la herramienta que lo genera.
