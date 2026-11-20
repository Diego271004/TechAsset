import { useCallback } from 'react'
import { MENSAJES } from '../constants/messages.js'
import { TEXTOS_USUARIO } from '../constants/textosEntrada.js'
import { actualizarUsuario, crearUsuario, obtenerUsuario } from '../services/recursosService.js'
import { normalizarCorreo, validarUsuario, validarUsuarioEdicion } from '../utils/validators.js'
import { useBorrador } from './useBorrador.js'
import { useCargaParaEditar } from './useCargaParaEditar.js'
import { useFormularioDeRegistro } from './useFormularioDeRegistro.js'

export const RUTA_USUARIOS = '/usuarios'

const datosEditables = (valores) => ({
  nombres: valores.nombres.trim(),
  apellidos: valores.apellidos.trim(),
  area: valores.area.trim(),
  rol: valores.rol,
})

const NUEVO = {
  valores: {
    nombres: '',
    apellidos: '',
    correo: '',
    area: '',
    rol: '',
    habilitado: true,
    contrasena: '',
  },
  validar: validarUsuario,
  enviar: (valores, opciones) =>
    crearUsuario(
      {
        ...datosEditables(valores),
        correo: normalizarCorreo(valores.correo),
        habilitado: valores.habilitado,
        contrasena: valores.contrasena, // la contraseña no se recorta
      },
      opciones,
    ),
}

// Al editar el correo y la contraseña no se tocan.
const EDICION = {
  valores: { nombres: '', apellidos: '', area: '', rol: '' },
  validar: validarUsuarioEdicion,
  enviar: (id, valores, opciones) => actualizarUsuario(id, datosEditables(valores), opciones),
}

const aValores = ({ nombres, apellidos, area, rol }) => ({ nombres, apellidos, area, rol })
const MENSAJES_USUARIO = {
  registrado: MENSAJES.usuarioRegistrado,
  actualizado: TEXTOS_USUARIO.usuarioActualizado,
}

/** Registrar (sin id) o editar (con id) un usuario. */
export function useUsuarioForm(id) {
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
    rutaListado: RUTA_USUARIOS,
    mensajeExito: editando ? MENSAJES_USUARIO.actualizado : MENSAJES_USUARIO.registrado,
  })

  const cargarPorId = useCallback(() => obtenerUsuario(id), [id])
  const carga = useCargaParaEditar(editando ? cargarPorId : null, aValores, formulario.reiniciar)

  // Un borrador (sin la contraseña) se recupera cuando el formulario ya tiene sus valores de base (al editar, ya cargada la persona).
  const borrador = useBorrador({
    valores: formulario.valores,
    aplicar: formulario.setValores,
    listo: !carga.cargando,
  })

  return { ...formulario, editando, carga, borrador }
}
