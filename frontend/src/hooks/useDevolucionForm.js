import { useCallback } from 'react'
import { TEXTOS_PRESTAMO } from '../constants/textosEntrada.js'
import { devolverPrestamo, obtenerPrestamo } from '../services/recursosService.js'
import { fechaAIso, hoyEnLima, isoAFecha } from '../utils/fechas.js'
import { validarDevolucion } from '../utils/validators.js'
import { useBorrador } from './useBorrador.js'
import { useCarga } from './useCarga.js'
import { useFormularioDeRegistro } from './useFormularioDeRegistro.js'
import { RUTA_PRESTAMOS } from './usePrestamoForm.js'

const SIN_PRESTAMO = Object.freeze({})

/** Registrar la devolución de un préstamo Activo: las observaciones son obligatorias (RN-10). */
export function useDevolucionForm(id) {
  const cargar = useCallback(() => obtenerPrestamo(id), [id])
  const { datos, cargando, error, recargar } = useCarga(cargar, SIN_PRESTAMO)
  const prestamo = datos === SIN_PRESTAMO ? null : datos

  const validar = useCallback(
    (valores) =>
      validarDevolucion(valores, {
        fechaPrestamo: prestamo ? isoAFecha(prestamo.fechaPrestamo) : null,
        ahora: new Date(),
      }),
    [prestamo],
  )

  const enviar = useCallback(
    (valores, { signal }) =>
      devolverPrestamo(
        id,
        {
          fechaDevolucionReal: fechaAIso(valores.fechaDevolucionReal),
          observaciones: valores.observaciones.trim(),
        },
        { signal },
      ),
    [id],
  )

  const formulario = useFormularioDeRegistro({
    valoresIniciales: { fechaDevolucionReal: hoyEnLima(), observaciones: '' },
    validar,
    enviar,
    rutaListado: RUTA_PRESTAMOS,
    mensajeExito: TEXTOS_PRESTAMO.devolucionRegistrada,
  })

  const borrador = useBorrador({ valores: formulario.valores, aplicar: formulario.setValores })

  return { ...formulario, borrador, carga: { entidad: prestamo, cargando, error, recargar } }
}
