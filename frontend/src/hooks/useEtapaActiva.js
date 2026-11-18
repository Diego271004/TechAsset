import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Qué etapa del recorrido está en el centro de la pantalla. Sin IntersectionObserver `observable` es false y la
 * página no muestra la tarjeta que cambia: el texto de las cuatro etapas se lee completo igual.
 */
export function useEtapaActiva(total) {
  const [activa, setActiva] = useState(0)
  const nodos = useRef([])
  const observable = typeof IntersectionObserver !== 'undefined'

  const registrar = useCallback(
    (indice) => (nodo) => {
      nodos.current[indice] = nodo
    },
    [],
  )

  useEffect(() => {
    if (!observable) return undefined
    const observador = new IntersectionObserver(
      (entradas) => {
        for (const entrada of entradas) {
          if (entrada.isIntersecting) setActiva(Number(entrada.target.dataset.etapa))
        }
      },
      { rootMargin: '-45% 0px -45% 0px' },
    )
    nodos.current.slice(0, total).forEach((nodo) => nodo && observador.observe(nodo))
    return () => observador.disconnect()
  }, [observable, total])

  return { activa, registrar, observable }
}
