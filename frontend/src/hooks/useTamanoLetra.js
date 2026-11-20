import { useCallback, useState } from 'react'

export const CLAVE_LETRA = 'techasset.letra'
export const TAMANOS_DE_LETRA = Object.freeze({
  normal: 'normal',
  grande: 'grande',
  muyGrande: 'muy-grande',
})

const VALIDOS = Object.values(TAMANOS_DE_LETRA)

const tamanoActual = () => {
  const puesto = document.documentElement.dataset.letra
  return VALIDOS.includes(puesto) ? puesto : TAMANOS_DE_LETRA.normal
}

const guardar = (tamano) => {
  try {
    localStorage.setItem(CLAVE_LETRA, tamano)
  } catch {
    // Sin almacenamiento local la preferencia simplemente no se recuerda
  }
}

/**
 * Tamaño de letra de toda la aplicación (normal, grande o muy grande). Se aplica como data-letra en <html>: como todo el texto
 * está en rem, un solo cambio en la raíz agranda cada pantalla. index.html lo aplica antes de pintar, y aquí se cambia y recuerda.
 */
export function useTamanoLetra() {
  const [tamano, setTamano] = useState(tamanoActual)

  const elegir = useCallback((nuevo) => {
    if (!VALIDOS.includes(nuevo)) return
    if (nuevo === TAMANOS_DE_LETRA.normal) delete document.documentElement.dataset.letra
    else document.documentElement.dataset.letra = nuevo
    guardar(nuevo)
    setTamano(nuevo)
  }, [])

  return [tamano, elegir]
}
