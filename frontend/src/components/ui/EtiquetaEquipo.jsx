import IconoCategoria from './IconoCategoria.jsx'
import IconoEstado from './IconoEstado.jsx'
import estilos from './EtiquetaEquipo.module.css'

/**
 * La etiqueta de inventario de un equipo (motivo de identidad): código, ilustración de la categoría, nombre y estado.
 * Con `compacta` se reduce a una franja de una línea. Quien la use como adorno debe marcarla aria-hidden.
 */
export default function EtiquetaEquipo({
  codigo,
  nombre,
  categoria,
  categoriaTexto,
  rotulo,
  estado,
  estadoTexto,
  compacta = false,
  className = '',
  ...resto
}) {
  return (
    <div
      className={`${estilos.etiqueta} ${compacta ? estilos.compacta : ''} ${className}`}
      data-estado={estado}
      {...resto}
    >
      <div className={estilos.interior}>
        <span className={estilos.ojal} />
        <div className={estilos.cabeza}>
          <span className="codigo">{codigo}</span>
          {rotulo && <span className={estilos.rotulo}>{rotulo}</span>}
        </div>
        <IconoCategoria categoria={categoria} tamano={120} className={estilos.dibujo} />
        <p className={estilos.nombre}>{nombre}</p>
        <p className={estilos.categoria}>Categoría: {categoriaTexto}</p>
        <span className={estilos.estado}>
          <IconoEstado estado={estado} tamano={22} />
          {estadoTexto}
        </span>
      </div>
    </div>
  )
}
