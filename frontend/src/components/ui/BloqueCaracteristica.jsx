import { Icono } from './Icono.jsx'
import estilos from './BloqueCaracteristica.module.css'

/** Un bloque de característica: icono decorativo, título (h3) y una descripción breve. */
export default function BloqueCaracteristica({ icono, titulo, children }) {
  return (
    <article className={estilos.bloque}>
      <span className={estilos.icono} aria-hidden="true">
        <Icono nombre={icono} tamano={24} />
      </span>
      <h3 className={estilos.titulo}>{titulo}</h3>
      <p className={estilos.texto}>{children}</p>
    </article>
  )
}
