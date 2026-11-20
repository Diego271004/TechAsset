import { useId } from 'react'
import { TEXTOS } from '../../constants/messages.js'
import { TAMANOS_DE_LETRA, useTamanoLetra } from '../../hooks/useTamanoLetra.js'
import estilos from './TamanoDeLetra.module.css'

const OPCIONES = [
  { valor: TAMANOS_DE_LETRA.normal, texto: TEXTOS.letraNormal, clase: estilos.normal },
  { valor: TAMANOS_DE_LETRA.grande, texto: TEXTOS.letraGrande, clase: estilos.grande },
  { valor: TAMANOS_DE_LETRA.muyGrande, texto: TEXTOS.letraMuyGrande, clase: estilos.muyGrande },
]

/**
 * Elige el tamaño de letra de toda la aplicación. Tres botones en un grupo con nombre; el elegido se marca con aria-pressed y con
 * un borde grueso (no solo con el color). Cada botón mide al menos 44 px y escribe su nombre completo.
 */
export default function TamanoDeLetra({ horizontal = false, className = '' }) {
  const [tamano, elegir] = useTamanoLetra()
  const idTitulo = useId()

  return (
    <div className={`${estilos.bloque} ${horizontal ? estilos.horizontal : ''} ${className}`}>
      <p id={idTitulo} className={estilos.titulo}>
        {TEXTOS.tamanoDeLetra}
      </p>
      <div role="group" aria-labelledby={idTitulo} className={estilos.opciones}>
        {OPCIONES.map((opcion) => (
          <button
            key={opcion.valor}
            type="button"
            className={`${estilos.opcion} ${opcion.clase}`}
            aria-pressed={tamano === opcion.valor}
            onClick={() => elegir(opcion.valor)}
          >
            <span className={estilos.muestra} aria-hidden="true">
              A
            </span>
            {opcion.texto}
          </button>
        ))}
      </div>
    </div>
  )
}
