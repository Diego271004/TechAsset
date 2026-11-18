import { useCallback, useState } from 'react'
import { RESULTADO } from '../services/llamarApi.js'
import { alertaDeResultado } from '../services/mensajesDeResultado.js'
import { useAccion } from './useAccion.js'

/**
 * Una acción que pide confirmación en un modal (deshabilitar un usuario, cambiar el estado de un equipo, aprobar o
 * rechazar un préstamo). `pedir(objetivo)` abre el modal; `confirmar` ejecuta `ejecutar(objetivo, extra)` una sola vez
 * (sin doble envío). Si la API rechaza (400 o 409), el modal sigue abierto y muestra el mensaje con qué hacer.
 */
export function useAccionConfirmada({ ejecutar, alExito }) {
  const [objetivo, setObjetivo] = useState(null)
  const { ejecutando, alerta, setAlerta, iniciar, terminar } = useAccion()

  const pedir = useCallback(
    (nuevoObjetivo) => {
      setAlerta(null)
      setObjetivo(nuevoObjetivo)
    },
    [setAlerta],
  )

  const cerrar = useCallback(() => {
    if (ejecutando) return
    setObjetivo(null)
    setAlerta(null)
  }, [ejecutando, setAlerta])

  const confirmar = useCallback(
    async (extra) => {
      if (!objetivo || !iniciar()) return
      const resultado = await ejecutar(objetivo, extra)
      if (resultado.tipo === RESULTADO.exito) {
        terminar()
        setObjetivo(null)
        alExito?.(resultado.data, objetivo)
        return
      }
      const datosInvalidos = resultado.tipo === RESULTADO.datosInvalidos
      const mensaje = datosInvalidos ? Object.values(resultado.errores)[0] : null
      terminar(mensaje ? { tipo: 'error', mensaje } : alertaDeResultado(resultado))
    },
    [alExito, ejecutar, iniciar, objetivo, terminar],
  )

  return { objetivo, pedir, cerrar, confirmar, ejecutando, alerta }
}
