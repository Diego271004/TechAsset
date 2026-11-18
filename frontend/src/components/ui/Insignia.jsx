import IconoEstado from './IconoEstado.jsx'
import estilos from './Insignia.module.css'

// Un solo estilo de insignia para todo el sistema: icono + texto + color. El color nunca va solo.
const TIPOS = {
  pendiente: { icono: 'pendiente', clase: 'aviso' },
  aprobada: { icono: 'activo', clase: 'exito' },
  rechazada: { icono: 'rechazado', clase: 'error' },
  cancelada: { icono: 'baja', clase: 'neutro' },
  activo: { icono: 'activo', clase: 'exito' },
  inactivo: { icono: 'inactivo', clase: 'neutro' },
  disponible: { icono: 'disponible', clase: 'exito' },
  prestado: { icono: 'prestado', clase: 'info' },
  mantenimiento: { icono: 'mantenimiento', clase: 'aviso' },
  baja: { icono: 'baja', clase: 'neutro' },
  devuelto: { icono: 'devuelto', clase: 'exito' },
}

export default function Insignia({ tipo, children }) {
  const { icono, clase } = TIPOS[tipo]
  return (
    <span className={`${estilos.insignia} ${estilos[clase]}`}>
      <IconoEstado estado={icono} tamano={16} className={estilos.icono} />
      {children}
    </span>
  )
}
