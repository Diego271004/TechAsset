import { TEXTOS } from '../../constants/messages.js'
import estilos from './InterruptorActivo.module.css'

/**
 * Interruptor del estado de la cuenta: la etiqueta dice qué es y el texto de al lado dice el estado actual
 * («Activa» / «Inactiva»), sin repetir la misma palabra (el estado nunca depende solo del color). Es un checkbox con role="switch": se opera con Espacio.
 */
export default function InterruptorActivo({
  id,
  nombre,
  etiqueta,
  activo,
  onChange,
  deshabilitado = false,
  ayuda = null,
}) {
  return (
    <div className={estilos.contenedor}>
      <div className={estilos.grupo}>
        <label htmlFor={id} className={estilos.etiqueta}>
          {etiqueta}
        </label>
        <input
          id={id}
          name={nombre}
          type="checkbox"
          role="switch"
          className={estilos.interruptor}
          checked={activo}
          onChange={onChange}
          disabled={deshabilitado}
          aria-describedby={ayuda ? `${id}-ayuda` : undefined}
        />
        <span className={estilos.texto} aria-hidden="true">
          {activo ? TEXTOS.cuentaActiva : TEXTOS.cuentaInactiva}
        </span>
      </div>
      {ayuda && (
        <p id={`${id}-ayuda`} className={estilos.ayuda}>
          {ayuda}
        </p>
      )}
    </div>
  )
}
