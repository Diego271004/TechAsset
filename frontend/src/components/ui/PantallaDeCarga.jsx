import { TEXTOS } from '../../constants/messages.js'
import Marca from './Marca.jsx'
import estilos from './PantallaDeCarga.module.css'

/** Pantalla de carga genérica con la marca de TechAsset (estática). */
export default function PantallaDeCarga({ texto = TEXTOS.cargando }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={estilos.pantalla}
      data-testid="pantalla-de-carga"
    >
      <Marca tamano={48} decorativa className={estilos.marca} />
      <p className={estilos.texto}>{texto}</p>
    </div>
  )
}
