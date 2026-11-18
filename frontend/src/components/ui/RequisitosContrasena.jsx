import { REQUISITOS_CONTRASENA } from '../../utils/contrasena.js'
import IconoEstado from './IconoEstado.jsx'
import estilos from './RequisitosContrasena.module.css'

/**
 * Checklist de requisitos: visible antes de escribir y marcada en vivo, con icono + texto (nunca solo color).
 * El anuncio al lector de pantalla lo hace CampoContrasena con un único aria-live educado.
 */
export default function RequisitosContrasena({ valor = '', id }) {
  return (
    <div className={estilos.bloque}>
      <p id={`${id}-titulo`} className={estilos.titulo}>
        La contraseña debe tener:
      </p>
      <ul className={estilos.lista} aria-labelledby={`${id}-titulo`}>
        {REQUISITOS_CONTRASENA.map((requisito) => {
          const cumple = requisito.cumple(valor)
          return (
            <li key={requisito.id} className={cumple ? estilos.cumple : estilos.pendiente}>
              <IconoEstado estado={cumple ? 'activo' : 'inactivo'} tamano={18} />
              <span>{requisito.texto}</span>
              <span className="solo-lector">{cumple ? ' (cumple)' : ' (pendiente)'}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
