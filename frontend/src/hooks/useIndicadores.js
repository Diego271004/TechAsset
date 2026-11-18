import { useCallback } from 'react'
import { RESULTADO } from '../services/llamarApi.js'
import {
  equiposMasUtilizados,
  equiposPorEstado,
  obtenerDashboard,
  prestamosPorArea,
} from '../services/recursosService.js'
import { useCarga } from './useCarga.js'

const SIN_INDICADORES = Object.freeze({})
const MAS_UTILIZADOS = 5

/**
 * Lo que necesita el Dashboard de gestión: los seis indicadores y los datos de los tres gráficos, pedidos juntos. Si
 * una de las cuatro consultas falla, el resultado es ese fallo (el Dashboard muestra el error con «Reintentar»).
 */
export function useIndicadores() {
  const cargar = useCallback(async () => {
    const [indicadores, estados, utilizados, areas] = await Promise.all([
      obtenerDashboard(),
      equiposPorEstado(),
      equiposMasUtilizados(MAS_UTILIZADOS),
      prestamosPorArea(),
    ])
    const fallo = [indicadores, estados, utilizados, areas].find(
      (resultado) => !resultado || resultado.tipo !== RESULTADO.exito,
    )
    if (fallo !== undefined || !indicadores) return fallo ?? null
    return {
      tipo: RESULTADO.exito,
      data: {
        indicadores: indicadores.data,
        estados: estados.data,
        utilizados: utilizados.data,
        areas: areas.data,
      },
    }
  }, [])
  const { datos, cargando, error, recargar } = useCarga(cargar, SIN_INDICADORES)
  return { datos: datos === SIN_INDICADORES ? null : datos, cargando, error, recargar }
}
