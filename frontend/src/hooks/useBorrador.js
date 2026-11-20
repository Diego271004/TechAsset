import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import {
  borrarBorrador,
  guardarBorrador,
  leerBorrador,
  sinCamposSensibles,
} from '../services/sesionStorage.js'

/**
 * Guarda en sessionStorage lo que se va escribiendo en un formulario (clave «techasset.borrador.<ruta>») y lo restaura al volver a
 * abrirlo, por ejemplo después de que la sesión expiró y la persona volvió a entrar.
 *  - NUNCA guarda contraseñas ni campos con nombre de secreto (clave, password, token…): se filtran por nombre al guardar y al leer.
 *  - El borrador es de quien lo escribió: otra persona que abra el mismo formulario no lo recupera.
 *  - Un formulario sin cambios no deja borrador. Se borra al enviar con éxito (`borrarBorrador`) y al cerrar sesión a voluntad.
 *  - `listo` espera a que el formulario tenga sus valores de base (al editar, cuando ya llegó lo que se edita).
 * Devuelve `restaurado` (hay un borrador recuperado a la vista) y `descartar` (vuelve a los valores de base y lo borra).
 */
export function useBorrador({ valores, aplicar, listo = true }) {
  const { pathname } = useLocation()
  const { sesion } = useAuth()
  const usuarioId = sesion?.usuarioId
  const [restaurado, setRestaurado] = useState(false)
  const base = useRef(null) // los valores de base (sin campos sensibles), tomados cuando el formulario está listo

  // 1) Una sola vez, al estar listo: tomar la base y restaurar el borrador si lo hay.
  useEffect(() => {
    if (!listo || base.current !== null) return
    base.current = sinCamposSensibles(valores)
    const guardado = leerBorrador(pathname, usuarioId)
    if (!guardado) return
    const conocidos = Object.fromEntries(
      Object.entries(guardado).filter(([campo]) => campo in base.current),
    )
    if (JSON.stringify(conocidos) === JSON.stringify(base.current)) return
    aplicar((previos) => ({ ...previos, ...conocidos }))
    setRestaurado(true)
    // Solo importa el momento en que el formulario queda listo; valores y aplicar cambian en cada pulsación.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listo])

  // 2) Cada cambio: guardar si hay algo distinto de la base, o borrar si volvió a ser igual.
  useEffect(() => {
    if (!listo || base.current === null || !usuarioId) return
    const actuales = sinCamposSensibles(valores)
    if (JSON.stringify(actuales) === JSON.stringify(base.current)) borrarBorrador(pathname)
    else guardarBorrador(pathname, usuarioId, valores)
  }, [valores, listo, pathname, usuarioId])

  const descartar = useCallback(() => {
    borrarBorrador(pathname)
    aplicar((previos) => ({ ...previos, ...base.current }))
    setRestaurado(false)
  }, [aplicar, pathname])

  return { restaurado, descartar }
}
