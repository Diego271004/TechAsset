import { useCallback } from 'react'
import { TEXTOS_EQUIPO } from '../constants/textosEntrada.js'
import { actualizarEquipo, crearEquipo, obtenerEquipo } from '../services/recursosService.js'
import { normalizarCodigo, validarEquipo, validarEquipoEdicion } from '../utils/validators.js'
import { useBorrador } from './useBorrador.js'
import { useCargaParaEditar } from './useCargaParaEditar.js'
import { useFormularioDeRegistro } from './useFormularioDeRegistro.js'

export const RUTA_EQUIPOS = '/equipos'

const datosEditables = (valores) => ({
  nombre: valores.nombre.trim(),
  categoria: valores.categoria,
  marca: valores.marca.trim(),
})

const NUEVO = {
  valores: { codigoPatrimonial: '', nombre: '', categoria: '', marca: '' },
  validar: validarEquipo,
  enviar: (valores, opciones) =>
    crearEquipo(
      {
        ...datosEditables(valores),
        codigoPatrimonial: normalizarCodigo(valores.codigoPatrimonial),
      },
      opciones,
    ),
}

// El código patrimonial y el estado no se cambian aquí.
const EDICION = {
  valores: { nombre: '', categoria: '', marca: '' },
  validar: validarEquipoEdicion,
  enviar: (id, valores, opciones) => actualizarEquipo(id, datosEditables(valores), opciones),
}

const aValores = ({ nombre, categoria, marca }) => ({ nombre, categoria, marca })
const MENSAJES_EQUIPO = {
  registrado: TEXTOS_EQUIPO.equipoRegistrado,
  actualizado: TEXTOS_EQUIPO.equipoActualizado,
}

/** Registrar (sin id) o editar (con id) un equipo. */
export function useEquipoForm(id) {
  const editando = Boolean(id)

  const enviar = useCallback(
    (valores, opciones) =>
      editando ? EDICION.enviar(id, valores, opciones) : NUEVO.enviar(valores, opciones),
    [editando, id],
  )

  const formulario = useFormularioDeRegistro({
    valoresIniciales: editando ? EDICION.valores : NUEVO.valores,
    validar: editando ? EDICION.validar : NUEVO.validar,
    enviar,
    rutaListado: RUTA_EQUIPOS,
    mensajeExito: editando ? MENSAJES_EQUIPO.actualizado : MENSAJES_EQUIPO.registrado,
  })

  const cargarPorId = useCallback(() => obtenerEquipo(id), [id])
  const carga = useCargaParaEditar(editando ? cargarPorId : null, aValores, formulario.reiniciar)

  const borrador = useBorrador({
    valores: formulario.valores,
    aplicar: formulario.setValores,
    listo: !carga.cargando,
  })

  return { ...formulario, editando, carga, borrador }
}
