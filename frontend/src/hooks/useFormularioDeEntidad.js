import { useCallback } from 'react'
import { useCargaParaEditar } from './useCargaParaEditar.js'
import { useFormularioDeRegistro } from './useFormularioDeRegistro.js'

/**
 * Registrar (sin id) o editar (con id) una entidad con el mismo formulario: usuario y equipo solo declaran qué cambia.
 *  - nuevo / edicion: { valores, validar, enviar }. `enviar(valores, opciones)` al registrar; `enviar(id, valores, opciones)` al editar.
 *  - cargar(id): trae lo que se edita; aValores(entidad): lo convierte en los valores del formulario.
 *  - mensajes: { registrado, actualizado } son los avisos al volver al listado (rutaListado).
 * Devuelve el formulario, `editando` y `carga` ({ entidad, cargando, error, recargar }).
 */
export function useFormularioDeEntidad({
  id,
  nuevo,
  edicion,
  cargar,
  aValores,
  rutaListado,
  mensajes,
}) {
  const editando = Boolean(id)
  const enviarNuevo = nuevo.enviar
  const enviarEdicion = edicion.enviar

  const enviar = useCallback(
    (valores, opciones) =>
      editando ? enviarEdicion(id, valores, opciones) : enviarNuevo(valores, opciones),
    [editando, enviarEdicion, enviarNuevo, id],
  )

  const formulario = useFormularioDeRegistro({
    valoresIniciales: editando ? edicion.valores : nuevo.valores,
    validar: editando ? edicion.validar : nuevo.validar,
    enviar,
    rutaListado,
    mensajeExito: editando ? mensajes.actualizado : mensajes.registrado,
  })

  const cargarPorId = useCallback(() => cargar(id), [cargar, id])
  const carga = useCargaParaEditar(editando ? cargarPorId : null, aValores, formulario.reiniciar)

  return { ...formulario, editando, carga }
}
