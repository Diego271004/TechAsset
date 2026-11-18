import { useCallback } from 'react'
import { RESULTADO } from '../services/llamarApi.js'
import { useCarga } from './useCarga.js'

const SIN_REPORTE = Object.freeze({ filas: [], truncado: false })
const TAMANO_DE_PAGINA = 100

/**
 * Trae TODAS las filas de un listado paginado en el servidor (de a 100, el tope de la API) hasta `limite`. Devuelve el
 * resultado en el formato de llamarApi con `{ filas, truncado }`; si una página falla, devuelve ese fallo.
 */
export async function traerTodasLasFilas(listar, filtros, limite) {
  const filas = []
  for (let pagina = 1; ; pagina += 1) {
    const resultado = await listar({ ...filtros, pagina, tamano: TAMANO_DE_PAGINA })
    if (!resultado || resultado.tipo !== RESULTADO.exito) return resultado
    filas.push(...resultado.data.elementos)
    if (filas.length >= resultado.data.total)
      return { tipo: RESULTADO.exito, data: { filas, truncado: false } }
    if (filas.length >= limite) {
      return { tipo: RESULTADO.exito, data: { filas: filas.slice(0, limite), truncado: true } }
    }
  }
}

/** Carga un reporte: `obtener()` devuelve un resultado con `{ filas, truncado }` (ver traerTodasLasFilas). */
export function useReporte(obtener) {
  const cargar = useCallback(() => obtener(), [obtener])
  const { datos, cargando, error, recargar } = useCarga(cargar, SIN_REPORTE)
  return { filas: datos.filas, truncado: datos.truncado, cargando, error, recargar }
}
