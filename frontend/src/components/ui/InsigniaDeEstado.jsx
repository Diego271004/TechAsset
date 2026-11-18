import Insignia from './Insignia.jsx'

// El estado como llega de la API → el tipo de insignia (icono + texto + color) que lo dibuja.
const TIPO_POR_ESTADO = Object.freeze({
  Disponible: 'disponible',
  Prestado: 'prestado',
  Mantenimiento: 'mantenimiento',
  Baja: 'baja',
  Pendiente: 'pendiente',
  Activo: 'activo',
  Devuelto: 'devuelto',
  Rechazado: 'rechazada',
})

/** La insignia de un estado de equipo o de préstamo, a partir del texto que devuelve la API. */
export default function InsigniaDeEstado({ estado, children }) {
  return <Insignia tipo={TIPO_POR_ESTADO[estado] ?? 'inactivo'}>{children ?? estado}</Insignia>
}
