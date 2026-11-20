import { useCallback, useEffect, useState } from 'react'

export const CLAVE_TEMA = 'techasset.tema'
export const TEMAS = Object.freeze({ claro: 'claro', oscuro: 'oscuro' })
const CONSULTA_OSCURO = '(prefers-color-scheme: dark)'

const temaActual = () =>
  document.documentElement.dataset.tema === TEMAS.oscuro ? TEMAS.oscuro : TEMAS.claro

const leerGuardado = () => {
  try {
    return localStorage.getItem(CLAVE_TEMA)
  } catch {
    return null
  }
}

const guardar = (tema) => {
  try {
    localStorage.setItem(CLAVE_TEMA, tema)
  } catch {
    // Sin almacenamiento local la preferencia simplemente no se recuerda
  }
}

/**
 * Tema claro u oscuro. Mientras la persona no haya elegido uno con el botón, se sigue el del sistema operativo
 * (prefers-color-scheme), también si cambia con la página abierta; en cuanto elige, su elección manda y se recuerda.
 */
export function useTema() {
  const [tema, setTema] = useState(temaActual)

  const alternar = useCallback(() => {
    const nuevo = temaActual() === TEMAS.oscuro ? TEMAS.claro : TEMAS.oscuro
    document.documentElement.dataset.tema = nuevo
    guardar(nuevo)
    setTema(nuevo)
  }, [])

  useEffect(() => {
    const consulta = window.matchMedia?.(CONSULTA_OSCURO)
    if (!consulta?.addEventListener) return undefined
    const alCambiarElSistema = (evento) => {
      if (leerGuardado()) return
      const delSistema = evento.matches ? TEMAS.oscuro : TEMAS.claro
      document.documentElement.dataset.tema = delSistema
      setTema(delSistema)
    }
    consulta.addEventListener('change', alCambiarElSistema)
    return () => consulta.removeEventListener('change', alCambiarElSistema)
  }, [])

  return [tema, alternar]
}
