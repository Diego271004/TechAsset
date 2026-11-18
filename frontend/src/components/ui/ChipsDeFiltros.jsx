import { TEXTOS } from '../../constants/messages.js'
import { Icono } from './Icono.jsx'
import estilos from './ChipsDeFiltros.module.css'

/**
 * El total de resultados y los filtros activos como chips quitables (cada uno con su botón «Quitar el filtro …»), más
 * «Limpiar filtros» cuando hay alguno. `chips`: [{ clave, etiqueta, valor }]. Va justo encima de la tabla; el total es una
 * región de estado, así que el lector de pantalla oye el número nuevo cada vez que cambia un filtro.
 */
export default function ChipsDeFiltros({ total, chips, alQuitar, alLimpiar }) {
  return (
    <div className={estilos.contenedor}>
      <p role="status" className={estilos.total}>
        {TEXTOS.resultadosTotal(total)}
      </p>
      {chips.length > 0 && (
        <ul className={estilos.lista} aria-label={TEXTOS.filtrosActivos}>
          {chips.map(({ clave, etiqueta, valor }) => (
            <li key={clave} className={estilos.chip}>
              <span>
                {etiqueta}: <strong>{valor}</strong>
              </span>
              <button
                type="button"
                className={estilos.quitar}
                onClick={() => alQuitar(clave)}
                aria-label={TEXTOS.quitarFiltro(etiqueta)}
              >
                <Icono nombre="equis" tamano={14} />
              </button>
            </li>
          ))}
          <li>
            <button type="button" className={estilos.limpiar} onClick={alLimpiar}>
              {TEXTOS.quitarTodosLosFiltros}
            </button>
          </li>
        </ul>
      )}
    </div>
  )
}
