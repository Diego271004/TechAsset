import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { RUTA_INICIAL_POR_ROL } from '../constants/navegacion.js'
import { MENSAJES } from '../constants/messages.js'
import { useAuth } from '../context/AuthContext.jsx'
import { login } from '../services/authService.js'
import { normalizarCorreo, validarLogin } from '../utils/validators.js'
import { useFormulario } from './useFormulario.js'

const VALORES_INICIALES = { correo: '', contrasena: '' }

export function useLoginForm({ alEntrar } = {}) {
  const navigate = useNavigate()
  const { iniciarSesion } = useAuth()
  const [mostrarContrasena, setMostrarContrasena] = useState(false)

  const enviar = useCallback(
    (valores, { signal }) =>
      login(normalizarCorreo(valores.correo), valores.contrasena, { signal }),
    [],
  )

  const alExito = useCallback(
    async (sesion) => {
      if (alEntrar) {
        await alEntrar(sesion)
      }
      iniciarSesion(sesion)
      navigate(RUTA_INICIAL_POR_ROL[sesion.rol] ?? '/', { replace: true })
    },
    [alEntrar, iniciarSesion, navigate],
  )

  const manejarResultado = useCallback(
    (resultado, { terminar, setAlerta, setValores, enfocar }) => {
      if (resultado.tipo !== 'credencialesInvalidas') return false
      terminar()
      setAlerta({ tipo: 'error', mensaje: MENSAJES.credencialesInvalidas })
      setValores((previos) => ({ ...previos, contrasena: '' }))
      enfocar('contrasena')
      return true
    },
    [],
  )

  const formulario = useFormulario({
    valoresIniciales: VALORES_INICIALES,
    validar: validarLogin,
    enviar,
    alExito,
    manejarResultado,
  })

  return {
    ...formulario,
    mostrarContrasena,
    alternarMostrarContrasena: () => setMostrarContrasena((visible) => !visible),
  }
}
