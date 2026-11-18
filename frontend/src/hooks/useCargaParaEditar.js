import { useEffect, useState } from 'react'
import { RESULTADO } from '../services/llamarApi.js'
import { useCarga } from './useCarga.js'

const SIN_ENTIDAD = Object.freeze({})
const SIN_CARGA = () => Promise.resolve({ tipo: RESULTADO.exito, data: SIN_ENTIDAD })

/**
 * Carga la entidad que se va a editar y, al llegar, rellena el formulario con `aValores(entidad)`.
 * `cargar` debe ser estable (useCallback por id); con `null` (modo «nuevo») no carga nada y la entidad es null.
 * `cargando` sigue en true hasta que el formulario ya tiene los valores (así no se ve un instante vacío).
 */
export function useCargaParaEditar(cargar, aValores, reiniciar) {
  const { datos, cargando, error, recargar } = useCarga(cargar ?? SIN_CARGA, SIN_ENTIDAD)
  const [aplicada, setAplicada] = useState(null)
  const entidad = datos === SIN_ENTIDAD ? null : datos

  useEffect(() => {
    if (!entidad) return
    reiniciar(aValores(entidad))
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAplicada(entidad)
    // reiniciar y aValores son estables en uso normal; solo importa cuando llega otra entidad
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entidad])

  const pendiente = Boolean(entidad) && aplicada !== entidad
  return { entidad, cargando: cargar ? cargando || pendiente : false, error, recargar }
}
