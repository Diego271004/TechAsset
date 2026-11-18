import { useEffect, useState } from 'react'
import { TEXTOS } from '../../constants/messages.js'
import { aplicarMascaraFecha, fechaAIso, isoAFecha } from '../../utils/fechas.js'
import DateInput from './DateInput.jsx'
import SelectInput from './SelectInput.jsx'
import TextInput from './TextInput.jsx'
import estilos from './BarraDeBusqueda.module.css'

/** Una fecha de filtro: se escribe como dd/mm/aaaa y solo llega a la URL cuando es una fecha real (o cuando se borra). */
function FiltroDeFecha({ id, nombre, etiqueta, valorIso, alCambiar }) {
  const [texto, setTexto] = useState(isoAFecha(valorIso))
  const [error, setError] = useState(null)

  useEffect(() => {
    // La URL manda: «Limpiar filtros» o el botón Atrás cambian el valor desde fuera.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTexto(isoAFecha(valorIso))
    setError(null)
  }, [valorIso])

  const alEscribir = (evento) => {
    const escrito = aplicarMascaraFecha(evento.target.value)
    setTexto(escrito)
    if (escrito === '') {
      setError(null)
      alCambiar('')
    } else if (escrito.length === 10) {
      const iso = fechaAIso(escrito)
      setError(iso ? null : TEXTOS.fechaFormatoInvalido)
      if (iso) alCambiar(iso)
    } else setError(null)
  }

  return (
    <DateInput
      id={id}
      nombre={nombre}
      etiqueta={etiqueta}
      valor={texto}
      error={error}
      onChange={alEscribir}
      ayuda="dd/mm/aaaa"
    />
  )
}

/**
 * La barra de búsqueda y filtros de los listados, conectada a `listado` (lo que devuelve useListado). `filtros`:
 * [{ clave, etiqueta, tipo?, opciones?, textoVacio? }] con `tipo` «lista» (por defecto), «texto» o «fecha» (ISO en la URL).
 * `ordenes` ([{ valor, etiqueta }]) agrega «Ordenar por», pensado para el móvil, donde los encabezados de la tabla no se ven.
 */
export default function BarraDeBusqueda({
  id,
  etiqueta,
  ayuda,
  listado,
  filtros = [],
  ordenes = null,
}) {
  return (
    <div className={estilos.barra}>
      <div className={estilos.busqueda}>
        <TextInput
          id={`buscar-${id}`}
          nombre={`buscar-${id}`}
          etiqueta={etiqueta}
          valor={listado.texto}
          onChange={(evento) => listado.buscar(evento.target.value)}
          ayuda={ayuda}
          autoComplete="off"
        />
      </div>
      {filtros.map(({ clave, etiqueta: etiquetaFiltro, tipo = 'lista', opciones, textoVacio }) => {
        const campo = { id: `filtro-${id}-${clave}`, nombre: clave, etiqueta: etiquetaFiltro }
        const valor = listado.filtros[clave] ?? ''
        const alCambiar = (nuevo) => listado.filtrar(clave, nuevo)
        return (
          <div key={clave} className={estilos.filtro}>
            {tipo === 'fecha' ? (
              <FiltroDeFecha {...campo} valorIso={valor} alCambiar={alCambiar} />
            ) : tipo === 'texto' ? (
              <TextInput
                {...campo}
                valor={valor}
                onChange={(evento) => alCambiar(evento.target.value)}
                autoComplete="off"
              />
            ) : (
              <SelectInput
                {...campo}
                valor={valor}
                opciones={opciones}
                textoVacio={textoVacio}
                onChange={(evento) => alCambiar(evento.target.value)}
              />
            )}
          </div>
        )
      })}
      {ordenes && (
        <div className={`${estilos.filtro} ${estilos.soloMovil}`}>
          <SelectInput
            id={`orden-${id}`}
            nombre="orden"
            etiqueta={TEXTOS.ordenarPor}
            valor={listado.orden ? `${listado.orden}:${listado.direccion}` : ''}
            opciones={ordenes}
            textoVacio={TEXTOS.ordenPorDefecto}
            onChange={(evento) => {
              const [columna = '', direccion = ''] = evento.target.value.split(':')
              listado.fijarOrden(columna, direccion)
            }}
          />
        </div>
      )}
    </div>
  )
}
