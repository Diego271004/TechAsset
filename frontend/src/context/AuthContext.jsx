import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { MENSAJES_DE_SESION } from '../constants/messages.js'
import { registrarSesionExpirada } from '../services/apiClient.js'
import {
  borrarBorradores,
  borrarSesion,
  guardarSesion,
  leerSesion,
} from '../services/sesionStorage.js'

const AuthContext = createContext(null)

// Mensajes que la API puede dar al terminar la sesión y que el login muestra en lugar del genérico. Solo los de la fuente única
// de mensajes: cualquier otro texto del servidor se ignora y se usa «Tu sesión terminó».
const MENSAJES_QUE_SE_MUESTRAN = new Set(Object.values(MENSAJES_DE_SESION))

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(() => leerSesion())
  const [sesionTerminada, setSesionTerminada] = useState(false)
  const [mensajeDeSesion, setMensajeDeSesion] = useState(null) // por qué terminó, si la API lo dijo (p. ej. duración máxima)
  // Quien cierra su sesión vuelve a la landing; quien nunca entró, o cuya sesión venció, va al login.
  const [salidaVoluntaria, setSalidaVoluntaria] = useState(false)

  const iniciarSesion = useCallback((nuevaSesion) => {
    guardarSesion(nuevaSesion)
    setSesionTerminada(false)
    setMensajeDeSesion(null)
    setSalidaVoluntaria(false)
    setSesion(nuevaSesion)
  }, [])

  const cerrarSesion = useCallback(() => {
    borrarSesion()
    borrarBorradores() // quien cierra a voluntad no deja nada escrito atrás; al expirar, en cambio, los borradores se conservan
    setSalidaVoluntaria(true)
    setSesion(null)
  }, [])

  // La sesión terminó sin que la persona lo pidiera (la API respondió 401 o llegó la hora de vencimiento): se borra, se conservan los
  // borradores y el login explica por qué.
  const expirarSesion = useCallback((mensaje) => {
    borrarSesion()
    setMensajeDeSesion(MENSAJES_QUE_SE_MUESTRAN.has(mensaje) ? mensaje : null)
    setSesionTerminada(true)
    setSesion(null)
  }, [])

  useEffect(() => {
    registrarSesionExpirada(expirarSesion)
    return () => registrarSesionExpirada(null)
  }, [expirarSesion])

  const valor = useMemo(
    () => ({
      sesion,
      sesionTerminada,
      mensajeDeSesion,
      salidaVoluntaria,
      iniciarSesion,
      cerrarSesion,
      expirarSesion,
    }),
    [
      sesion,
      sesionTerminada,
      mensajeDeSesion,
      salidaVoluntaria,
      iniciarSesion,
      cerrarSesion,
      expirarSesion,
    ],
  )
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const contexto = useContext(AuthContext)
  if (!contexto) throw new Error('useAuth debe usarse dentro de AuthProvider.')
  return contexto
}
