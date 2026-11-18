import { useCallback, useId, useState } from 'react'
import { MOTIVO_NO_PRESTABLE, TEXTOS_PRESTAMO } from '../../constants/textosEntrada.js'
import { useCarga } from '../../hooks/useCarga.js'
import { useTextoConDemora } from '../../hooks/useTextoConDemora.js'
import { listarEquipos } from '../../services/recursosService.js'
import { IconoError } from './Icono.jsx'
import EtiquetaCodigo from './EtiquetaCodigo.jsx'
import InsigniaDeEstado from './InsigniaDeEstado.jsx'
import TextInput from './TextInput.jsx'
import estilos from './SelectorDeEquipo.module.css'

const SIN_RESULTADOS = Object.freeze({ elementos: [] })

/**
 * Elige el equipo de un préstamo. Muestra los equipos que coinciden con la búsqueda: los Disponibles se pueden elegir
 * y los demás (Prestado, Mantenimiento, Baja) aparecen deshabilitados diciendo por qué no. Es un grupo de opciones
 * (radios): flechas para moverse, Espacio para elegir. Recibe las props de campo del formulario (`campoDeLista`).
 */
export default function SelectorDeEquipo({
  id,
  nombre,
  valor,
  error,
  onChange,
  onBlur,
  inputRef,
  deshabilitado,
}) {
  const [busqueda, setBusqueda] = useState('')
  const texto = useTextoConDemora(busqueda)
  const idError = useId()

  const cargar = useCallback(() => listarEquipos({ texto: texto.trim(), tamano: 50 }), [texto])
  const { datos, cargando, error: errorDeCarga } = useCarga(cargar, SIN_RESULTADOS)
  // Primero los que se pueden prestar; el resto, con su motivo.
  const equipos = [...datos.elementos].sort(
    (a, b) => Number(b.estado === 'Disponible') - Number(a.estado === 'Disponible'),
  )

  return (
    <fieldset
      className={estilos.selector}
      aria-describedby={error ? idError : undefined}
      data-con-error={error ? 'si' : undefined}
    >
      <legend className={estilos.leyenda}>{TEXTOS_PRESTAMO.etiquetaEquipo}</legend>
      <TextInput
        id={`${id}-busqueda`}
        nombre={`${nombre}Busqueda`}
        etiqueta={TEXTOS_PRESTAMO.buscarEquipo}
        ayuda={TEXTOS_PRESTAMO.ayudaBuscarEquipo}
        valor={busqueda}
        onChange={(evento) => setBusqueda(evento.target.value)}
        inputRef={inputRef}
        onKeyDown={(evento) => evento.key === 'Enter' && evento.preventDefault()}
        soloLectura={deshabilitado}
        autoComplete="off"
      />
      {errorDeCarga && <p className={estilos.estado}>{errorDeCarga}</p>}
      {!cargando && !errorDeCarga && equipos.length === 0 && (
        <p className={estilos.estado}>{TEXTOS_PRESTAMO.sinEquipos}</p>
      )}
      <ul className={estilos.lista}>
        {equipos.map((equipo) => {
          const prestable = equipo.estado === 'Disponible'
          const idOpcion = `${id}-${equipo.id}`
          const idMotivo = `${idOpcion}-motivo`
          return (
            <li key={equipo.id} className={estilos.opcion} data-prestable={prestable ? 'si' : 'no'}>
              <input
                type="radio"
                id={idOpcion}
                name={nombre}
                value={equipo.id}
                checked={valor === equipo.id}
                disabled={!prestable || deshabilitado}
                aria-describedby={prestable ? undefined : idMotivo}
                onChange={onChange}
                onBlur={onBlur}
              />
              <label htmlFor={idOpcion} className={estilos.etiqueta}>
                <EtiquetaCodigo codigo={equipo.codigoPatrimonial} />
                <span className={estilos.nombre}>
                  {equipo.nombre}
                  <span className={estilos.detalle}>
                    {equipo.categoria} · {equipo.marca}
                  </span>
                </span>
                <InsigniaDeEstado estado={equipo.estado} />
              </label>
              {!prestable && (
                <p id={idMotivo} className={estilos.motivo}>
                  {MOTIVO_NO_PRESTABLE[equipo.estado]}
                </p>
              )}
            </li>
          )
        })}
      </ul>
      {error && (
        <p id={idError} className={estilos.error}>
          <IconoError className={estilos.icono} />
          <span>{error}</span>
        </p>
      )}
    </fieldset>
  )
}
