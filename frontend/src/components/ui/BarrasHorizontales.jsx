import { useId, useState } from 'react'
import { TEXTOS_DASHBOARD } from '../../constants/textosSalida.js'
import Button from './Button.jsx'
import EstadoVacio from './EstadoVacio.jsx'
import TableList from './TableList.jsx'
import estilos from './BarrasHorizontales.module.css'

/**
 * Barras horizontales de un solo dato por fila (un gráfico solo cuando comunica mejor que una tabla: aquí comparar
 * magnitudes entre pocas categorías). Cada fila lleva su nombre y su número escritos al lado de la barra (el valor nunca
 * depende del color ni de la longitud), una sola tinta y la barra apoyada en la base. «Ver como tabla» cambia el gráfico por
 * la tabla con los mismos datos.
 *  - filas: [{ clave, etiqueta (texto o nodo), valor }]; columnas: las de la tabla alternativa (ver TableList).
 *  - filasDeTabla: lo que muestra la tabla (por defecto, `filas`).
 */
export default function BarrasHorizontales({
  titulo,
  nota = null,
  filas,
  unidad,
  columnasDeTabla,
  filasDeTabla = filas,
}) {
  const [comoTabla, setComoTabla] = useState(false)
  const idTitulo = useId()
  const maximo = Math.max(...filas.map((fila) => fila.valor), 0)

  return (
    <section className={estilos.grafico} aria-labelledby={idTitulo}>
      <div className={estilos.cabecera}>
        <h2 id={idTitulo} className={estilos.titulo}>
          {titulo}
        </h2>
        {filas.length > 0 && (
          <Button variante="secundario" onClick={() => setComoTabla((valor) => !valor)}>
            {comoTabla ? TEXTOS_DASHBOARD.verComoGrafico : TEXTOS_DASHBOARD.verComoTabla}
          </Button>
        )}
      </div>
      {nota && <p className={estilos.nota}>{nota}</p>}
      {filas.length === 0 ? (
        <EstadoVacio compacto mensaje={TEXTOS_DASHBOARD.sinDatos} />
      ) : comoTabla ? (
        <TableList
          titulo={titulo}
          columnas={columnasDeTabla}
          filas={filasDeTabla}
          claveFila="clave"
          desplazable
        />
      ) : (
        <ul className={estilos.lista}>
          {filas.map((fila) => (
            <li key={fila.clave} className={estilos.fila}>
              <span className={estilos.etiqueta}>{fila.etiqueta}</span>
              <span className={estilos.pista} aria-hidden="true">
                <span
                  className={estilos.barra}
                  style={{
                    width: `${maximo === 0 ? 0 : Math.max((fila.valor / maximo) * 100, fila.valor > 0 ? 2 : 0)}%`,
                  }}
                />
              </span>
              <span className={estilos.valor}>
                {fila.valor}
                <span className="solo-lector"> {unidad}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
