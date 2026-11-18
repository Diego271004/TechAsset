import { useEffect, useState } from 'react'

/** El texto que se escribe, pero ya «asentado» tras una pausa: evita consultar la API en cada tecla. */
export function useTextoConDemora(texto, milisegundos = 300) {
  const [asentado, setAsentado] = useState(texto)
  useEffect(() => {
    const temporizador = setTimeout(() => setAsentado(texto), milisegundos)
    return () => clearTimeout(temporizador)
  }, [texto, milisegundos])
  return asentado
}
