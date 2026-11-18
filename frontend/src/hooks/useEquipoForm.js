import { useCallback } from 'react'
import { TEXTOS_EQUIPO } from '../constants/textosEntrada.js'
import { actualizarEquipo, crearEquipo, obtenerEquipo } from '../services/recursosService.js'
import { normalizarCodigo, validarEquipo, validarEquipoEdicion } from '../utils/validators.js'
import { useCargaParaEditar } from './useCargaParaEditar.js'
import { useFormularioDeRegistro } from './useFormularioDeRegistro.js'

export const RUTA_EQUIPOS = '/equipos'
const NUEVO = { codigoPatrimonial: '', nombre: '', categoria: '', marca: '' }
const EDICION = { nombre: '', categoria: '', marca: '' }
const aValores = ({ nombre, categoria, marca }) => ({ nombre, categoria, marca })

/** Registrar (sin id) o editar (con id) un equipo. El código patrimonial y el estado no se cambian aquí. */
export function useEquipoForm(id) {
  const editando = Boolean(id)

  const enviar = useCallback(
    (valores, { signal }) => {
      const datos = {
        nombre: valores.nombre.trim(),
        categoria: valores.categoria,
        marca: valores.marca.trim(),
      }
      return editando
        ? actualizarEquipo(id, datos, { signal })
        : crearEquipo(
            { ...datos, codigoPatrimonial: normalizarCodigo(valores.codigoPatrimonial) },
            { signal },
          )
    },
    [editando, id],
  )

  const formulario = useFormularioDeRegistro({
    valoresIniciales: editando ? EDICION : NUEVO,
    validar: editando ? validarEquipoEdicion : validarEquipo,
    enviar,
    rutaListado: RUTA_EQUIPOS,
    mensajeExito: editando ? TEXTOS_EQUIPO.equipoActualizado : TEXTOS_EQUIPO.equipoRegistrado,
  })

  const cargar = useCallback(() => obtenerEquipo(id), [id])
  const carga = useCargaParaEditar(editando ? cargar : null, aValores, formulario.reiniciar)

  return { ...formulario, editando, carga }
}
