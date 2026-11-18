import estilos from './EtiquetaCodigo.module.css'

/** Motivo de identidad: la etiqueta con el código patrimonial que lleva cada equipo (RN-07: el código no se repite). */
export default function EtiquetaCodigo({ codigo, className = '' }) {
  return (
    <span className={`${estilos.etiqueta} ${className}`}>
      <span className={estilos.ojal} aria-hidden="true" />
      <span className="codigo">{codigo}</span>
    </span>
  )
}
