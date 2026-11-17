import {
  DOMINIO_INSTITUCIONAL,
  MENSAJES,
  mensajeDominioNoInstitucional,
} from '../constants/messages.js'
import { OPCIONES_ROL } from '../constants/navegacion.js'

const FORMATO_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const LIMITES = Object.freeze({
  correo: 254,
  contrasenaLogin: 128,
  contrasenaInicialMinima: 8,
  contrasenaInicial: 72,
  nombreCompleto: 120,
})

export const normalizarCorreo = (correo) => (correo ?? '').trim().toLowerCase()

const vacio = (valor) => (valor ?? '').trim() === ''
const esUnoDe = (opciones, valor) => opciones.some((opcion) => opcion.valor === valor)

export function validarCorreo(
  valor,
  { mensajeVacio = MENSAJES.correoVacio, dominio = DOMINIO_INSTITUCIONAL } = {},
) {
  const correo = normalizarCorreo(valor)
  if (correo === '') return mensajeVacio
  if (correo.length > LIMITES.correo) return MENSAJES.correoDemasiadoLargo
  if (!FORMATO_CORREO.test(correo)) return MENSAJES.correoFormatoInvalido
  if (!correo.endsWith(`@${dominio}`)) return mensajeDominioNoInstitucional(dominio)
  return null
}

export function validarContrasenaLogin(valor) {
  if ((valor ?? '') === '') return MENSAJES.contrasenaVacia
  if (valor.length > LIMITES.contrasenaLogin) return MENSAJES.contrasenaDemasiadoLarga
  return null
}

export function validarContrasenaInicial(valor) {
  if ((valor ?? '') === '') return MENSAJES.contrasenaInicialVacia
  if (valor.length > LIMITES.contrasenaInicial) return MENSAJES.contrasenaInicialDemasiadoLarga
  const cumple =
    valor.length >= LIMITES.contrasenaInicialMinima && /\p{L}/u.test(valor) && /\p{Nd}/u.test(valor)
  return cumple ? null : MENSAJES.contrasenaInicialRequisitos
}

export function validarNombreCompleto(valor) {
  if (vacio(valor)) return MENSAJES.nombreCompletoVacio
  if (valor.trim().length > LIMITES.nombreCompleto) return MENSAJES.nombreCompletoDemasiadoLargo
  return null
}

export function validarRol(valor) {
  if (vacio(valor)) return MENSAJES.rolVacio
  return esUnoDe(OPCIONES_ROL, valor) ? null : MENSAJES.rolInvalido
}

export const tieneErrores = (errores) => Object.values(errores).some(Boolean)

export const validarLogin = ({ correo, contrasena }) => ({
  correo: validarCorreo(correo),
  contrasena: validarContrasenaLogin(contrasena),
})

export const validarUsuario = ({ nombreCompleto, correo, rol, contrasena }) => ({
  nombreCompleto: validarNombreCompleto(nombreCompleto),
  correo: validarCorreo(correo, { mensajeVacio: MENSAJES.correoUsuarioVacio }),
  rol: validarRol(rol),
  contrasena: validarContrasenaInicial(contrasena),
})
