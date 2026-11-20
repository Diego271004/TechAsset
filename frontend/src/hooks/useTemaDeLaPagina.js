import { useSyncExternalStore } from 'react'

const leerTema = () =>
  typeof document !== 'undefined' && document.documentElement.dataset.tema === 'oscuro'
    ? 'oscuro'
    : 'claro'

const suscribirTema = (callback) => {
  if (typeof MutationObserver === 'undefined') return () => {}
  const observador = new MutationObserver(callback)
  observador.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-tema'],
  })
  return () => observador.disconnect()
}

/**
 * El tema que tiene la página ahora mismo («claro» u «oscuro»), leído de data-tema en <html>. Se actualiza solo cuando cualquier
 * botón lo cambia o cuando el sistema operativo lo cambia (useTema), porque observa el atributo en lugar de guardar su propia copia.
 */
export function useTemaDeLaPagina() {
  return useSyncExternalStore(suscribirTema, leerTema, () => 'claro')
}

const leerMovimiento = () =>
  typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false

const suscribirMovimiento = (callback) => {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {}
  const media = window.matchMedia('(prefers-reduced-motion: reduce)')
  if (media.addEventListener) {
    media.addEventListener('change', callback)
    return () => media.removeEventListener('change', callback)
  }
  media.addListener?.(callback)
  return () => media.removeListener?.(callback)
}

/** Detecta la preferencia prefers-reduced-motion del sistema operativo. */
export function useMovimientoReducido() {
  return useSyncExternalStore(suscribirMovimiento, leerMovimiento, () => false)
}
