import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useCarga } from './useCarga.js'
import { useTextoConDemora } from './useTextoConDemora.js'

const SIN_DATOS = Object.freeze({ elementos: [], total: 0, pagina: 1, tamanoPagina: 10 })

/**
 * Estado común de los listados con búsqueda, filtros, orden y paginación en el servidor. Todo vive en la URL
 * (`?texto=dell&estado=Disponible&orden=nombre&direccion=desc&pagina=2`), así que un enlace comparte la vista exacta, el
 * botón «Atrás» la recupera y recargar no la pierde.
 *  - listar(parametros, { signal }): promesa con un resultado de llamarApi.
 *  - claves: los filtros que esta pantalla admite en la URL (el resto se ignora).
 *  - filtrosBase: filtros fijos de la pantalla; filtrosIniciales: valores por defecto de algunos filtros (si la URL trae
 *    el filtro vacío, es una elección explícita de «todos» y se respeta).
 * El texto se envía tras una pausa y cualquier cambio de filtro u orden vuelve a la página 1.
 */
export function useListado({
  listar,
  claves = [],
  filtrosBase = {},
  filtrosIniciales = {},
  tamano = 10,
}) {
  const [params, setParams] = useSearchParams()
  const [iniciales] = useState(filtrosIniciales)
  const textoUrl = params.get('texto') ?? ''
  const [texto, setTexto] = useState(textoUrl)
  const textoAsentado = useTextoConDemora(texto)
  const base = JSON.stringify(filtrosBase)
  const clavesEnUso = claves.join(',')

  const filtros = useMemo(() => {
    const valores = {}
    for (const clave of clavesEnUso ? clavesEnUso.split(',') : []) {
      valores[clave] = params.has(clave) ? params.get(clave) : (iniciales[clave] ?? '')
    }
    return valores
  }, [params, clavesEnUso, iniciales])
  const pagina = Math.max(Number.parseInt(params.get('pagina') ?? '1', 10) || 1, 1)
  const orden = params.get('orden') ?? ''
  const direccion = params.get('direccion') === 'desc' ? 'desc' : 'asc'

  // Los parámetros más recientes, también entre dos cambios del mismo instante (por ejemplo el texto que llega tras su pausa
  // y un clic en un filtro): si cada cambio partiera de los parámetros del último renderizado, el segundo borraría el primero.
  const vigentes = useRef(params)
  useEffect(() => {
    vigentes.current = params
  }, [params])

  // Cambia la URL (sin apilar entradas en el historial) y, salvo que el cambio sea de página, vuelve a la primera.
  const actualizar = useCallback(
    (cambios, { conservarPagina = false } = {}) => {
      const siguiente = new URLSearchParams(vigentes.current)
      for (const [clave, valor] of Object.entries(cambios)) {
        const esInicial = clave in iniciales && valor === iniciales[clave]
        if (valor === '' || valor === null || esInicial) {
          // «Todos» explícito en un filtro con valor por defecto: se conserva el parámetro vacío.
          if (clave in iniciales && valor === '' && iniciales[clave] !== '')
            siguiente.set(clave, '')
          else siguiente.delete(clave)
        } else siguiente.set(clave, String(valor))
      }
      if (!conservarPagina) siguiente.delete('pagina')
      vigentes.current = siguiente
      setParams(siguiente, { replace: true })
    },
    [setParams, iniciales],
  )

  // El texto escrito llega a la URL tras la pausa; la URL manda si cambia desde fuera (atrás, enlace compartido). Se recuerda
  // el último texto que este mismo hook puso en la URL: cuando esa URL vuelve como «cambio», no es una orden externa, y si el
  // usuario ya escribió algo más, copiarla al campo le borraría lo escrito (se perdían letras al teclear con pausas).
  const enviado = useRef(textoUrl)
  useEffect(() => {
    const nuevoTexto = textoAsentado.trim()
    if (nuevoTexto !== textoUrl) {
      enviado.current = nuevoTexto
      actualizar({ texto: nuevoTexto })
    }
    // Solo reacciona al texto asentado: textoUrl cambia por esta misma acción.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [textoAsentado])
  useEffect(() => {
    if (textoUrl === enviado.current) return
    enviado.current = textoUrl
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (textoUrl !== texto.trim()) setTexto(textoUrl)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [textoUrl])

  const cargar = useCallback(
    () =>
      listar({
        ...JSON.parse(base),
        ...filtros,
        texto: textoUrl,
        orden,
        direccion: orden ? direccion : '',
        pagina,
        tamano,
      }),
    [listar, base, filtros, textoUrl, orden, direccion, pagina, tamano],
  )
  const { datos, cargando, error, recargar } = useCarga(cargar, SIN_DATOS)
  // Si ya llegó una respuesta, los chips y el total se quedan en pantalla mientras se vuelve a pedir la lista (no parpadean ni
  // pierden el foco del teclado en cada cambio de filtro): useCarga conserva los datos anteriores durante la recarga.
  const cargado = datos !== SIN_DATOS

  const buscar = useCallback((nuevo) => setTexto(nuevo), [])
  const filtrar = useCallback((clave, valor) => actualizar({ [clave]: valor }), [actualizar])
  const setPagina = useCallback(
    (numero) => actualizar({ pagina: numero === 1 ? '' : numero }, { conservarPagina: true }),
    [actualizar],
  )
  // Pulsar una columna: la ordena ascendente; pulsarla otra vez, descendente; una tercera, quita el orden.
  const ordenar = useCallback(
    (columna) => {
      if (orden !== columna) actualizar({ orden: columna, direccion: '' })
      else if (direccion === 'asc') actualizar({ orden: columna, direccion: 'desc' })
      else actualizar({ orden: '', direccion: '' })
    },
    [actualizar, orden, direccion],
  )
  const fijarOrden = useCallback(
    (columna, sentido) =>
      actualizar({ orden: columna, direccion: sentido === 'desc' ? 'desc' : '' }),
    [actualizar],
  )
  const limpiar = useCallback(() => {
    setTexto('')
    enviado.current = ''
    const siguiente = new URLSearchParams()
    for (const clave of ['orden', 'direccion']) {
      if (vigentes.current.has(clave)) siguiente.set(clave, vigentes.current.get(clave))
    }
    vigentes.current = siguiente
    setParams(siguiente, { replace: true })
  }, [setParams])

  const hayFiltros =
    textoUrl !== '' ||
    texto.trim() !== '' ||
    Object.entries(filtros).some(([clave, valor]) => Boolean(valor) && valor !== iniciales[clave])
  return {
    datos,
    cargando,
    cargado,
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
    orden,
    direccion,
    ordenar,
    fijarOrden,
  }
}
