import { TEXTOS } from '../../constants/messages.js'
import estilos from './TableList.module.css'

/**
 * Tabla única del sistema. `columnas`: [{ clave, titulo, render? }]; `render(fila)` permite mostrar una
 * insignia o un botón. Encabezados en negrita con mayúscula inicial. En móvil cada fila se vuelve una
 * tarjeta apilada (cada celda lleva su título en data-etiqueta), así que nunca hay desplazamiento horizontal.
 * Una columna con `ordenable` (el nombre de la columna en la API) es un botón en el encabezado que pide el orden al servidor
 * (`orden`, `direccion` y `alOrdenar(ordenable)`); el estado se anuncia con aria-sort y con una flecha.
 * Con `desplazable` el contenedor es una región enfocable con el título como nombre (para tablas dentro de tarjetas estrechas).
 * Con `alActivarFila` toda la fila responde al puntero (el botón de la fila sigue siendo el camino del teclado).
 */
export default function TableList({
  titulo,
  columnas,
  filas,
  claveFila = 'id',
  textoVacio = TEXTOS.noHayDatos,
  alActivarFila = null,
  orden = '',
  direccion = 'asc',
  alOrdenar = null,
  desplazable = false,
}) {
  // Una tabla que cabe en una tarjeta estrecha puede desplazarse a los lados: su contenedor debe poder recibir el foco para que el
  // teclado la desplace (WCAG 2.1.1, regla axe scrollable-region-focusable) y tener nombre para el lector de pantalla.
  const regionDesplazable = desplazable
    ? { role: 'region', 'aria-label': titulo, tabIndex: 0 }
    : undefined
  return (
    <div className={estilos.contenedor} {...regionDesplazable}>
      <table className={estilos.tabla}>
        <caption className={estilos.titulo}>{titulo}</caption>
        <thead>
          <tr>
            {columnas.map((columna) => (
              <th
                key={columna.clave}
                scope="col"
                data-alineacion={columna.alineacion}
                aria-sort={
                  columna.ordenable && alOrdenar
                    ? orden === columna.ordenable
                      ? direccion === 'desc'
                        ? 'descending'
                        : 'ascending'
                      : 'none'
                    : undefined
                }
              >
                {columna.ordenable && alOrdenar ? (
                  <button
                    type="button"
                    className={estilos.ordenar}
                    onClick={() => alOrdenar(columna.ordenable)}
                  >
                    {columna.titulo}
                    <span aria-hidden="true" className={estilos.flecha}>
                      {orden === columna.ordenable ? (direccion === 'desc' ? '▼' : '▲') : '↕'}
                    </span>
                  </button>
                ) : (
                  columna.titulo
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.length === 0 ? (
            <tr>
              <td colSpan={columnas.length} className={estilos.vacio}>
                {textoVacio}
              </td>
            </tr>
          ) : (
            filas.map((fila) => (
              <tr
                key={fila[claveFila]}
                className={alActivarFila ? estilos.activable : undefined}
                onClick={
                  alActivarFila
                    ? (evento) => {
                        if (!evento.target.closest('button, a, input, select')) alActivarFila(fila)
                      }
                    : undefined
                }
              >
                {columnas.map((columna) => (
                  <td
                    key={columna.clave}
                    data-etiqueta={columna.titulo}
                    data-alineacion={columna.alineacion}
                  >
                    {columna.render ? columna.render(fila) : fila[columna.clave]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
