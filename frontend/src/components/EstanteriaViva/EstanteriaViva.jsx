import Button from '../ui/Button.jsx'
import MarcaAnimada from '../ui/MarcaAnimada.jsx'
import IconoCategoria from '../ui/IconoCategoria.jsx'
import IconoEstado from '../ui/IconoEstado.jsx'
import {
  ICONO_DE_SITUACION,
  MOVIMIENTOS_DEL_ESTANTE,
  TEXTO_DE_SITUACION,
  estanteEnElPaso,
} from '../../constants/estanteria.js'
import { LANDING } from '../../constants/landing.js'
import estilos from './EstanteriaViva.module.css'

/**
 * Un estante con doce equipos reales del inventario de prueba. Las celdas cambian de situación en bucle (se presta, se
 * devuelve, sale de mantenimiento) para mostrar de un vistazo lo que el sistema responde: qué hay, quién lo tiene y qué venció.
 * Es una ilustración: el estante entero es una imagen con su descripción y nada dentro recibe el foco. El único control es el
 * botón de pausa, que está fuera de la imagen y que detiene TODO el movimiento de la landing: las celdas y la etiqueta animada que
 * cuelga del borde superior del panel (sus píxeles suben desde su esquina).
 */
export default function EstanteriaViva({ paso, pausado, alternarPausa }) {
  const celdas = estanteEnElPaso(paso)
  const movimiento = paso > 0 ? MOVIMIENTOS_DEL_ESTANTE[paso - 1] : null

  return (
    <div className={estilos.contenedor}>
      <div className={estilos.armario} role="img" aria-label={LANDING.estante.descripcion}>
        <MarcaAnimada
          tamano={96}
          fondo="auto"
          decorativa
          mostrarBotonPausa={false}
          pausadaExterna={pausado}
          className={estilos.etiquetaColgante}
        />
        <ul className={estilos.rejilla}>
          {celdas.map((celda, indice) => (
            <li
              key={celda.codigo}
              className={estilos.celda}
              data-situacion={celda.situacion}
              data-cambio={movimiento?.indice === indice ? 'si' : undefined}
            >
              <span className={estilos.codigo}>{celda.codigo}</span>
              <IconoCategoria categoria={celda.categoria} tamano={38} className={estilos.dibujo} />
              <span className={estilos.situacion}>
                <IconoEstado estado={ICONO_DE_SITUACION[celda.situacion]} tamano={14} />
                {TEXTO_DE_SITUACION[celda.situacion]}
              </span>
              <span className={estilos.detalle}>
                <b>{celda.nombre}</b>
                {celda.persona ? ` · lo tiene ${celda.persona}` : ''}
              </span>
            </li>
          ))}
        </ul>
        <p className={estilos.ultimo}>{movimiento ? movimiento.frase : LANDING.estante.reposo}</p>
      </div>
      {/* Sin aria-pressed: el nombre ya cambia entre «Pausar» y «Reanudar»; con las dos cosas el lector lo diría dos veces. */}
      <Button variante="secundario" onClick={alternarPausa}>
        {pausado ? LANDING.estante.reanudar : LANDING.estante.pausar}
      </Button>
    </div>
  )
}
