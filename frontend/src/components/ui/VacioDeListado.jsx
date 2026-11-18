import { TEXTOS } from '../../constants/messages.js'
import Button from './Button.jsx'
import EstadoVacio from './EstadoVacio.jsx'

/**
 * El estado vacío de un listado: con filtros activos dice que no hay resultados y ofrece limpiarlos; sin filtros invita
 * a registrar el primero (`accion`, por ejemplo el botón «Nuevo equipo»). Cada uno tiene su ilustración: `ilustracion` es la
 * de «sin datos» (equipos, préstamos, usuarios, movimientos) y «sin resultados» usa siempre la lupa.
 */
export default function VacioDeListado({
  listado,
  mensajeSinFiltros,
  mensajeConFiltros,
  accion = null,
  ilustracion = 'sinResultados',
}) {
  return listado.hayFiltros ? (
    <EstadoVacio mensaje={mensajeConFiltros} ilustracion="sinResultados">
      <Button variante="secundario" onClick={listado.limpiar}>
        {TEXTOS.limpiarFiltros}
      </Button>
    </EstadoVacio>
  ) : (
    <EstadoVacio mensaje={mensajeSinFiltros} ilustracion={ilustracion}>
      {accion}
    </EstadoVacio>
  )
}
