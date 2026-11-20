import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { borrarBorrador } from '../services/sesionStorage.js'
import { useFormulario } from './useFormulario.js'

export function useFormularioDeRegistro({
  valoresIniciales,
  validar,
  enviar,
  rutaListado,
  mensajeExito,
}) {
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const alExito = useCallback(() => {
    borrarBorrador(pathname) // enviado con éxito: ya no hay nada que recuperar
    navigate(rutaListado, { state: { exito: mensajeExito } })
  }, [navigate, pathname, rutaListado, mensajeExito])

  const formulario = useFormulario({ valoresIniciales, validar, enviar, alExito })

  return { ...formulario, cancelar: () => navigate(rutaListado) }
}
