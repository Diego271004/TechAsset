import { useCallback, useEffect, useRef, useState } from 'react'
import { TEXTOS_SESION } from '../constants/messages.js'
import { useAuth } from '../context/AuthContext.jsx'
import { RESULTADO } from '../services/llamarApi.js'
import { alertaDeResultado } from '../services/mensajesDeResultado.js'
import { renovarSesion } from '../services/authService.js'

/** El aviso aparece cuando faltan estos segundos para que venza la sesión (WCAG 2.2.1: tiempo suficiente para extenderla). */
export const SEGUNDOS_DE_AVISO = 120
/** Segundo anuncio para lectores de pantalla, cuando falta tan poco. */
export const SEGUNDOS_DEL_SEGUNDO_ANUNCIO = 30

const segundosHasta = (instante) => Math.max(0, Math.ceil((instante - Date.now()) / 1000))

/**
 * Estado del aviso de sesión por expirar. Calcula con el `expiraEn` de la sesión guardada (techasset.sesion):
 *  - no hace nada hasta 120 s antes (un solo temporizador, sin repintar la pantalla cada segundo mientras se trabaja);
 *  - en la ventana de aviso cuenta cada segundo (`restante`, solo para mostrarlo) y fija DOS anuncios para lectores de pantalla
 *    (`anuncio`): uno al aparecer y otro a los 30 s, así que un lector no oye la cuenta regresiva segundo a segundo;
 *  - `renovar` pide un token nuevo; si la API responde 401 el cliente HTTP ya cierra la sesión y lleva al login;
 *  - al llegar a 0 la sesión termina sola y se lleva al login con el aviso de sesión terminada. No se intenta renovar: el token ya
 *    venció (la API no tolera desfase de reloj) y la sesión guardada deja de leerse, así que la petición saldría sin token y su 401
 *    no cerraría nada (defecto visto en el navegador real: el aviso se quedaba en 0 para siempre).
 */
export function useAvisoDeSesion() {
  const { sesion, iniciarSesion, expirarSesion } = useAuth()
  const expiraEn = sesion ? Date.parse(sesion.expiraEn) : null
  const [restante, setRestante] = useState(null) // null = fuera de la ventana de aviso
  const [renovando, setRenovando] = useState(false)
  const [error, setError] = useState(null)
  const intentoFinal = useRef(false)

  useEffect(() => {
    // Una sesión nueva (o ninguna) reinicia el aviso.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRestante(null)
    setError(null)
    intentoFinal.current = false
    if (!expiraEn) return undefined

    let cuenta = null
    const empezar = () => {
      setRestante(segundosHasta(expiraEn))
      cuenta = setInterval(() => setRestante(segundosHasta(expiraEn)), 1000)
    }
    const espera = expiraEn - SEGUNDOS_DE_AVISO * 1000 - Date.now()
    const inicio = espera <= 0 ? null : setTimeout(empezar, espera)
    if (inicio === null) empezar()

    return () => {
      clearTimeout(inicio)
      clearInterval(cuenta)
    }
  }, [expiraEn])

  const renovar = useCallback(async () => {
    setRenovando(true)
    setError(null)
    const resultado = await renovarSesion()
    setRenovando(false)
    if (resultado.tipo === RESULTADO.exito) {
      iniciarSesion(resultado.data) // sincroniza el contexto; el efecto de arriba reinicia el aviso con el nuevo expiraEn
      return true
    }
    // Un 401 ya cerró la sesión desde el cliente HTTP (esta pantalla se desmonta); cualquier otro fallo se dice aquí.
    if (resultado.tipo !== RESULTADO.noAutorizado)
      setError(alertaDeResultado(resultado)?.mensaje ?? TEXTOS_SESION.noSePudoRenovar)
    return false
  }, [iniciarSesion])

  // Al llegar a 0 la sesión terminó: se cierra y se vuelve al login (los borradores se conservan).
  useEffect(() => {
    if (restante === 0 && !intentoFinal.current) {
      intentoFinal.current = true
      expirarSesion()
    }
  }, [restante, expirarSesion])

  const visible = restante !== null
  const anuncio =
    restante === null
      ? null
      : restante <= SEGUNDOS_DEL_SEGUNDO_ANUNCIO
        ? 'treintaSegundos'
        : 'dosMinutos'

  return { visible, restante, anuncio, renovando, error, renovar }
}
