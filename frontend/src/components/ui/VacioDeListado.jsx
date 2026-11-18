import { TEXTOS } from '../../constants/messages.js'
import Button from './Button.jsx'
import EstadoVacio from './EstadoVacio.jsx'

/**
 * El estado vacío de un listado: con filtros activos dice que no hay resultados y ofrece limpiarlos; sin filtros invita
 * a registrar el primero (`accion`, por ejemplo el botón «Nuevo equipo»).
 */
export default function VacioDeListado({
  listado,
  mensajeSinFiltros,
  mensajeConFiltros,
  accion = null,
}) {
  return listado.hayFiltros ? (
    <EstadoVacio mensaje={mensajeConFiltros}>
      <Button variante="secundario" onClick={listado.limpiar}>
        {TEXTOS.limpiarFiltros}
      </Button>
    </EstadoVacio>
  ) : (
    <EstadoVacio mensaje={mensajeSinFiltros} ilustracion="sinResultados">
      {accion}
    </EstadoVacio>
  )
}
