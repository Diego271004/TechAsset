import { useCallback } from 'react'
import { TEXTOS_PRESTAMO } from '../constants/textosEntrada.js'
import { registrarPrestamoDirecto, solicitarPrestamo } from '../services/recursosService.js'
import { fechaAIso, hoyEnLima } from '../utils/fechas.js'
import { validarPrestamo, validarPrestamoDirecto } from '../utils/validators.js'
import { useBorrador } from './useBorrador.js'
import { useFormularioDeRegistro } from './useFormularioDeRegistro.js'

export const RUTA_PRESTAMOS = '/prestamos'

const validarSolicitud = (valores) => validarPrestamo(valores)
const validarDirecto = (valores) => validarPrestamoDirecto(valores)

/**
 * Pedir un préstamo (Colaborador: queda Pendiente) o registrarlo a nombre de un colaborador (Responsable, S-31: queda
 * Activo). Las fechas se escriben dd/mm/aaaa y viajan como aaaa-mm-dd; RN-04 se valida aquí con el mensaje del backend.
 */
export function usePrestamoForm({ directo = false } = {}) {
  const enviar = useCallback(
    (valores, { signal }) => {
      const datos = {
        equipoId: valores.equipoId,
        fechaPrestamo: fechaAIso(valores.fechaPrestamo),
        fechaDevolucion: fechaAIso(valores.fechaDevolucion),
      }
      return directo
        ? registrarPrestamoDirecto({ usuarioId: valores.usuarioId, ...datos }, { signal })
        : solicitarPrestamo(datos, { signal })
    },
    [directo],
  )

  const valoresIniciales = {
    ...(directo ? { usuarioId: '' } : {}),
    equipoId: '',
    fechaPrestamo: hoyEnLima(),
    fechaDevolucion: '',
  }

  const formulario = useFormularioDeRegistro({
    valoresIniciales,
    validar: directo ? validarDirecto : validarSolicitud,
    enviar,
    rutaListado: RUTA_PRESTAMOS,
    mensajeExito: directo ? TEXTOS_PRESTAMO.prestamoRegistrado : TEXTOS_PRESTAMO.solicitudEnviada,
  })
  const borrador = useBorrador({ valores: formulario.valores, aplicar: formulario.setValores })

  return { ...formulario, borrador }
}
