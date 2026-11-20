import InsigniaDeEstado from '../ui/InsigniaDeEstado.jsx'
import { MOVIMIENTOS_DEL_ESTANTE } from '../../constants/estanteria.js'
import { LANDING } from '../../constants/landing.js'
import estilos from './PorDentro.module.css'

const { dentro } = LANDING

/**
 * Cuatro fragmentos de la interfaz real con los datos del inventario de prueba: el inventario con sus estados, las reglas que
 * responden con su mensaje, el historial de movimientos y el resumen por estado. Son los mismos componentes y textos del
 * sistema, no capturas. `paso` es el de la animación del estante: la fila del historial resaltada es la del último cambio.
 */
export default function PorDentro({ paso }) {
  const maximo = Math.max(...dentro.estados.filas.map(([, valor]) => valor))

  return (
    <div className={estilos.grilla}>
      <article className={`${estilos.ficha} ${estilos.inventario}`}>
        <h3>{dentro.inventario.titulo}</h3>
        <ul className={estilos.filas}>
          {dentro.inventario.filas.map(([codigo, nombre, estado]) => (
            <li key={codigo}>
              <span className="codigo">{codigo}</span>
              <span className={estilos.nombre}>{nombre}</span>
              <InsigniaDeEstado estado={estado} />
            </li>
          ))}
        </ul>
      </article>

      <article className={`${estilos.ficha} ${estilos.estados}`}>
        <h3>{dentro.estados.titulo}</h3>
        <ul className={estilos.barras}>
          {dentro.estados.filas.map(([estado, valor]) => (
            <li key={estado}>
              <span>{estado}</span>
              <span className={estilos.pista} aria-hidden="true">
                <span className={estilos.barra} style={{ width: `${(valor / maximo) * 100}%` }} />
              </span>
              <b>{valor}</b>
            </li>
          ))}
        </ul>
        <p className={estilos.nota}>{dentro.estados.nota}</p>
      </article>

      <article className={`${estilos.ficha} ${estilos.reglas}`}>
        <h3>{dentro.reglas.titulo}</h3>
        <ul className={estilos.respuestas}>
          {dentro.reglas.ejemplos.map(([codigo, mensaje]) => (
            <li key={codigo}>
              <span className="codigo">{codigo}</span>
              <span>{mensaje}</span>
            </li>
          ))}
        </ul>
      </article>

      <article className={`${estilos.ficha} ${estilos.historial}`}>
        <h3>{dentro.movimientos.titulo}</h3>
        <ol className={estilos.movimientos}>
          {MOVIMIENTOS_DEL_ESTANTE.map((movimiento, indice) => (
            <li key={movimiento.frase} data-ultimo={paso === indice + 1 ? 'si' : undefined}>
              {movimiento.frase}
            </li>
          ))}
        </ol>
      </article>
    </div>
  )
}
