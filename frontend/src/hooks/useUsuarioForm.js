import { useCallback } from 'react'
import { MENSAJES } from '../constants/messages.js'
import { TEXTOS_USUARIO } from '../constants/textosEntrada.js'
import { actualizarUsuario, crearUsuario, obtenerUsuario } from '../services/recursosService.js'
import { normalizarCorreo, validarUsuario, validarUsuarioEdicion } from '../utils/validators.js'
import { useCargaParaEditar } from './useCargaParaEditar.js'
import { useFormularioDeRegistro } from './useFormularioDeRegistro.js'

export const RUTA_USUARIOS = '/usuarios'
const NUEVO = {
  nombres: '',
  apellidos: '',
  correo: '',
  area: '',
  rol: '',
  habilitado: true,
  contrasena: '',
}
const EDICION = { nombres: '', apellidos: '', area: '', rol: '' }
const aValores = ({ nombres, apellidos, area, rol }) => ({ nombres, apellidos, area, rol })

/** Registrar (sin id) o editar (con id) un usuario. Al editar el correo y la contraseña no se tocan. */
export function useUsuarioForm(id) {
  const editando = Boolean(id)

  const enviar = useCallback(
    (valores, { signal }) => {
      const datos = {
        nombres: valores.nombres.trim(),
        apellidos: valores.apellidos.trim(),
        area: valores.area.trim(),
        rol: valores.rol,
      }
      return editando
        ? actualizarUsuario(id, datos, { signal })
        : crearUsuario(
            {
              ...datos,
              correo: normalizarCorreo(valores.correo),
              habilitado: valores.habilitado,
              contrasena: valores.contrasena, // la contraseña no se recorta
            },
            { signal },
          )
    },
    [editando, id],
  )

  const formulario = useFormularioDeRegistro({
    valoresIniciales: editando ? EDICION : NUEVO,
    validar: editando ? validarUsuarioEdicion : validarUsuario,
    enviar,
    rutaListado: RUTA_USUARIOS,
    mensajeExito: editando ? TEXTOS_USUARIO.usuarioActualizado : MENSAJES.usuarioRegistrado,
  })

  const cargar = useCallback(() => obtenerUsuario(id), [id])
  const carga = useCargaParaEditar(editando ? cargar : null, aValores, formulario.reiniciar)

  return { ...formulario, editando, carga }
}
