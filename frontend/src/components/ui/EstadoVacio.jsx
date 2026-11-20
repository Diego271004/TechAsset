import Ilustracion from './Ilustracion.jsx'
import Marca from './Marca.jsx'
import estilos from './EstadoVacio.module.css'

/**
 * Estado vacío: ilustración propia, mensaje que dice qué pasa y, como hijo, la siguiente acción
 * («Aún no hay equipos. Registra el primero»). La ilustración es decorativa (aria-hidden).
 */
export default function EstadoVacio({
  mensaje = null,
  children = null,
  compacto = false,
  ilustracion = 'sinResultados',
}) {
  return (
    <div
      className={`${estilos.vacio} ${compacto ? estilos.compacto : ''}`}
      data-testid="estado-vacio"
    >
      <Ilustracion nombre={ilustracion} ancho={compacto ? 96 : 160} />
      {mensaje && <p className={estilos.mensaje}>{mensaje}</p>}
      {children}
      <span className={estilos.marcaAgua} aria-hidden="true">
        <Marca tamano={compacto ? 18 : 24} decorativa />
      </span>
    </div>
  )
}
