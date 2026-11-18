import { MENSAJES } from '../constants/messages.js'
import { TEXTOS_USUARIO } from '../constants/textosEntrada.js'
import { actualizarUsuario, crearUsuario, obtenerUsuario } from '../services/recursosService.js'
import { normalizarCorreo, validarUsuario, validarUsuarioEdicion } from '../utils/validators.js'
import { useFormularioDeEntidad } from './useFormularioDeEntidad.js'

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
export const useUsuarioForm = (id) =>
  useFormularioDeEntidad({
    id,
    nuevo: NUEVO,
    edicion: EDICION,
    cargar: obtenerUsuario,
    aValores,
    rutaListado: RUTA_USUARIOS,
    mensajes: MENSAJES_USUARIO,
  })
