import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { registrarSesionExpirada } from '../services/apiClient.js'
import {
  borrarBorradores,
  borrarSesion,
  guardarSesion,
  leerSesion,
} from '../services/sesionStorage.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(() => leerSesion())
  const [sesionTerminada, setSesionTerminada] = useState(false)
  // Quien cierra su sesión vuelve a la landing; quien nunca entró, o cuya sesión venció, va al login.
  const [salidaVoluntaria, setSalidaVoluntaria] = useState(false)

  const iniciarSesion = useCallback((nuevaSesion) => {
    guardarSesion(nuevaSesion)
    setSesionTerminada(false)
    setSalidaVoluntaria(false)
    setSesion(nuevaSesion)
  }, [])

  const cerrarSesion = useCallback(() => {
    borrarSesion()
    borrarBorradores() // quien cierra a voluntad no deja nada escrito atrás; al expirar, en cambio, los borradores se conservan
    setSalidaVoluntaria(true)
    setSesion(null)
  }, [])

  useEffect(() => {
    registrarSesionExpirada(() => {
      borrarSesion()
      setSesionTerminada(true)
      setSesion(null)
    })
    return () => registrarSesionExpirada(null)
  }, [])

  const valor = useMemo(
    () => ({ sesion, sesionTerminada, salidaVoluntaria, iniciarSesion, cerrarSesion }),
    [sesion, sesionTerminada, salidaVoluntaria, iniciarSesion, cerrarSesion],
  )
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const contexto = useContext(AuthContext)
  if (!contexto) throw new Error('useAuth debe usarse dentro de AuthProvider.')
  return contexto
}
