import EtiquetaCodigo from '../ui/EtiquetaCodigo.jsx'
import IconoCategoria from '../ui/IconoCategoria.jsx'
import Insignia from '../ui/Insignia.jsx'
import { ESTADOS_EQUIPO, ESTADOS_PRESTAMO } from '../../constants/estados.js'
import estilos from './Ayudas.module.css'

/** Dónde está el código patrimonial y cómo se escribe (ayuda junto al campo «Código patrimonial»). */
export function AyudaCodigoPatrimonial() {
  return (
    <div className={estilos.codigo}>
      <div className={estilos.equipo} aria-hidden="true">
        <IconoCategoria categoria="laptop" tamano={96} />
        <EtiquetaCodigo codigo="INV-0042" className={estilos.pegada} />
      </div>
      <div>
        <p>
          El código patrimonial está en la etiqueta pegada al equipo, junto al orificio de colgar.
        </p>
        <p>
          Cópialo tal como está escrito. Ejemplo de formato:{' '}
          <span className="codigo">INV-0042</span>. Hasta 50 caracteres, sin espacios, y no puede
          repetirse en otro equipo.
        </p>
      </div>
    </div>
  )
}

/** Qué significa cada estado del equipo: icono + texto + color, y qué permite. */
export function LeyendaDeEstados() {
  return (
    <dl className={estilos.leyenda}>
      {ESTADOS_EQUIPO.map(({ id, texto, detalle }) => (
        <div key={id} className={estilos.filaLeyenda}>
          <dt>
            <Insignia tipo={id}>{texto}</Insignia>
          </dt>
          <dd>{detalle}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Recorrido del préstamo: Pendiente, Activo y Devuelto, más la rama de rechazo. */
export function RecorridoPrestamo() {
  return (
    <div>
      <ol className={estilos.recorrido}>
        {ESTADOS_PRESTAMO.map(({ id, texto, detalle }) => (
          <li key={id}>
            <Insignia tipo={id}>{texto}</Insignia>
            <p>{detalle}</p>
          </li>
        ))}
      </ol>
      <p className={estilos.nota}>
        Si Tecnología rechaza la solicitud, el préstamo queda{' '}
        <Insignia tipo="rechazada">Rechazado</Insignia> y el equipo sigue Disponible.
      </p>
    </div>
  )
}
