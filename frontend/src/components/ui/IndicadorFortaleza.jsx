import { evaluarContrasena } from '../../utils/contrasena.js'
import estilos from './IndicadorFortaleza.module.css'

/** Barra de tres tramos con el nivel escrito (Débil, Aceptable, Fuerte) y un consejo concreto: no depende del color. */
export default function IndicadorFortaleza({ valor = '' }) {
  const { fortaleza } = evaluarContrasena(valor)
  return (
    <div className={estilos.bloque} data-nivel={fortaleza.nivel}>
      <div className={estilos.barra} aria-hidden="true">
        {[1, 2, 3].map((tramo) => (
          <span key={tramo} className={tramo <= fortaleza.nivel ? estilos.lleno : estilos.vacio} />
        ))}
      </div>
      <p className={estilos.texto}>
        Fortaleza: <strong>{fortaleza.texto}</strong>
      </p>
      <p className={estilos.consejo}>{fortaleza.consejo}</p>
    </div>
  )
}
