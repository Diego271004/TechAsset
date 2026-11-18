import estilos from './IconoCategoria.module.css'

const enCirculo = (trazo) => (
  <>
    <circle cx="12" cy="12" r="9" />
    <path d={trazo} />
  </>
)

const TRAZOS = {
  disponible: enCirculo('m8 12.5 3 3 5-6'),
  prestado: enCirculo('M7 12h9m-3.5-3.5L16 12l-3.5 3.5'),
  mantenimiento: (
    <path d="M14.5 5a4.5 4.5 0 0 0-4 6.4L4 18l2 2 6.6-6.5A4.5 4.5 0 0 0 19 9.5l-2.5 2.5-2.5-.5-.5-2.5L16 6.5A4.5 4.5 0 0 0 14.5 5z" />
  ),
  baja: enCirculo('M6 18 18 6'),
  pendiente: enCirculo('M12 7v5l3 2'),
  devuelto: enCirculo('M17 12H8m3.5-3.5L8 12l3.5 3.5'),
  rechazado: enCirculo('m9 9 6 6m0-6-6 6'),
  inactivo: enCirculo('M8 12h8'),
}
TRAZOS.activo = TRAZOS.disponible

/** Icono de estado: siempre decorativo, porque el texto del estado va junto (el color nunca es el único canal). */
export default function IconoEstado({ estado, tamano = 18, className = '' }) {
  return (
    <svg
      className={`${estilos.icono} ${className}`}
      viewBox="0 0 24 24"
      width={tamano}
      height={tamano}
      aria-hidden="true"
      focusable="false"
    >
      {TRAZOS[estado]}
    </svg>
  )
}
