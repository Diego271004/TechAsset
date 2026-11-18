import { useCallback, useMemo, useState } from 'react'
import { useCarga } from './useCarga.js'
import { useTextoConDemora } from './useTextoConDemora.js'

const SIN_DATOS = Object.freeze({ elementos: [], total: 0, pagina: 1, tamanoPagina: 10 })

/**
 * Estado común de los listados con búsqueda, filtros y paginación en el servidor (usuarios, equipos, préstamos):
 * el texto se envía tras una pausa, cualquier cambio de filtro vuelve a la página 1 y la carga se repite sola.
 * `listar(parametros, { signal })` devuelve un resultado de llamarApi; `filtrosBase` son filtros fijos de la pantalla.
 */
export function useListado({ listar, filtrosBase = {}, filtrosIniciales = {}, tamano = 10 }) {
  const [texto, setTexto] = useState('')
  const [iniciales] = useState(filtrosIniciales)
  const [filtros, setFiltros] = useState(iniciales)
  const [pagina, setPagina] = useState(1)
  const textoAsentado = useTextoConDemora(texto)
  const base = JSON.stringify(filtrosBase)

  const cargar = useCallback(
    () => listar({ ...JSON.parse(base), ...filtros, texto: textoAsentado.trim(), pagina, tamano }),
    [listar, base, filtros, textoAsentado, pagina, tamano],
  )
  const { datos, cargando, error, recargar } = useCarga(cargar, SIN_DATOS)

  const buscar = useCallback((nuevo) => {
    setTexto(nuevo)
    setPagina(1)
  }, [])
  const filtrar = useCallback((clave, valor) => {
    setFiltros((previos) => ({ ...previos, [clave]: valor }))
    setPagina(1)
  }, [])
  const limpiar = useCallback(() => {
    setTexto('')
    setFiltros(iniciales)
    setPagina(1)
  }, [iniciales])

  const hayFiltros =
    texto.trim() !== '' ||
    Object.entries(filtros).some(([clave, valor]) => Boolean(valor) && valor !== iniciales[clave])
  return useMemo(
    () => ({
      datos,
      cargando,
      error,
      recargar,
      texto,
      buscar,
      filtros,
      filtrar,
      limpiar,
      hayFiltros,
      pagina,
      setPagina,
      tamano,
    }),
    [
      datos,
      cargando,
      error,
      recargar,
      texto,
      buscar,
      filtros,
      filtrar,
      limpiar,
      hayFiltros,
      pagina,
      tamano,
    ],
  )
}
