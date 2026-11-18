import { useEffect, useState } from 'react'

/** true mientras se cumple una media query (por ejemplo '(max-width: 860px)'). Sin matchMedia (pruebas) es false. */
export function useConsulta(consulta) {
  const [cumple, setCumple] = useState(() => window.matchMedia?.(consulta).matches ?? false)

  useEffect(() => {
    const lista = window.matchMedia?.(consulta)
    if (!lista) return undefined
    const alCambiar = (evento) => setCumple(evento.matches)
    lista.addEventListener('change', alCambiar)
    return () => lista.removeEventListener('change', alCambiar)
  }, [consulta])

  return cumple
}
