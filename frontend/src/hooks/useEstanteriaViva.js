import { useCallback, useEffect, useState } from 'react'
import { MOVIMIENTOS_DEL_ESTANTE } from '../constants/estanteria.js'
import { useConsulta } from './useConsulta.js'

const MILISEGUNDOS_POR_PASO = 3200

/**
 * El paso en el que va la animación del estante. Avanza solo mientras no se haya pausado y la persona no haya pedido menos
 * movimiento (prefers-reduced-motion): en ese caso se queda en el estado de partida y todo el contenido sigue completo.
 * Al llegar al último movimiento vuelve al principio, así que el estante cuenta siempre la misma historia en bucle.
 */
export function useEstanteriaViva() {
  const [paso, setPaso] = useState(0)
  const [pausado, setPausado] = useState(false)
  const reducido = useConsulta('(prefers-reduced-motion: reduce)')

  useEffect(() => {
    if (pausado || reducido) return undefined
    const temporizador = setInterval(
      () => setPaso((actual) => (actual + 1) % (MOVIMIENTOS_DEL_ESTANTE.length + 1)),
      MILISEGUNDOS_POR_PASO,
    )
    return () => clearInterval(temporizador)
  }, [pausado, reducido])

  const alternarPausa = useCallback(() => setPausado((valor) => !valor), [])
  return { paso, pausado, alternarPausa, animado: !reducido }
}
