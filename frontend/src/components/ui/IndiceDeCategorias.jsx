import { CATEGORIAS } from '../../constants/categorias.js'
import IconoCategoria from './IconoCategoria.jsx'
import estilos from './IndiceDeCategorias.module.css'

/**
 * Índice de las siete categorías de equipo con su ilustración. Es una lista (no tarjetas): el contenido es una enumeración.
 * Con siete elementos en dos columnas, el último ocupa el ancho completo para no dejar una celda vacía.
 */
export default function IndiceDeCategorias({ categorias = CATEGORIAS }) {
  return (
    <ol className={estilos.lista}>
      {categorias.map(({ id, nombre, detalle }, indice) => (
        <li key={id} className={estilos.fila}>
          <span className={`codigo ${estilos.numero}`}>{String(indice + 1).padStart(2, '0')}</span>
          <IconoCategoria categoria={id} tamano={72} />
          <div className={estilos.texto}>
            <h3>{nombre}</h3>
            <p>{detalle}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}
