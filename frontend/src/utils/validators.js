import { CATEGORIAS } from '../constants/categorias.js'
import {
  DOMINIO_INSTITUCIONAL,
  MENSAJES,
  TEXTOS,
  mensajeDominioNoInstitucional,
} from '../constants/messages.js'
import { OPCIONES_ROL } from '../constants/navegacion.js'
import { hoyEnLima, parsearFecha } from './fechas.js'

// Cada validación devuelve el mensaje del backend (constants/messages.js es el espejo de MensajesValidacion.cs, y una
// prueba los compara) o null. Las mismas reglas se repiten en Application, en el Domain y en la base de datos.

const FORMATO_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const FORMATO_CODIGO = /^[A-Z0-9][A-Z0-9._/-]*$/
// Mismos formatos que FormatosDeTexto (backend): nombres de persona, textos con letra y textos con letra o número.
const FORMATO_NOMBRE = /^\p{L}[\p{L}\p{M} '’.-]*$/u
const CON_LETRA = /\p{L}/u
const CON_LETRA_O_NUMERO = /[\p{L}\p{N}]/u

export const LIMITES = Object.freeze({
  correo: 150,
  contrasenaLogin: 128,
  contrasenaInicialMinima: 8,
  contrasenaInicial: 72,
  nombres: 100,
  apellidos: 100,
  area: 100,
  codigoPatrimonial: 50,
  nombreEquipo: 100,
  marca: 50,
  observaciones: 500,
  motivo: 500,
})

export const normalizarCorreo = (correo) => (correo ?? '').trim().toLowerCase()
export const normalizarCodigo = (codigo) => (codigo ?? '').trim().toUpperCase()

const vacio = (valor) => (valor ?? '').trim() === ''
const esUnoDe = (opciones, valor) => opciones.some((opcion) => opcion.valor === valor)

/**
 * Texto obligatorio con largo máximo y formato: el mismo patrón para nombres, apellidos, área, nombre del equipo y
 * marca. El formato (opcional; las observaciones no lo usan) evita valores sin sentido como «12345» o «!!!».
 */
function textoObligatorio(valor, maximo, mensajeVacio, mensajeLargo, formato, mensajeFormato) {
  if (vacio(valor)) return mensajeVacio
  const texto = valor.trim()
  if (texto.length > maximo) return mensajeLargo
  return !formato || formato.test(texto) ? null : mensajeFormato
}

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

export const validarNombres = (valor) =>
  textoObligatorio(
    valor,
    LIMITES.nombres,
    MENSAJES.nombresVacios,
    MENSAJES.nombresDemasiadoLargos,
    FORMATO_NOMBRE,
    MENSAJES.nombresFormatoInvalido,
  )

export const validarApellidos = (valor) =>
  textoObligatorio(
    valor,
    LIMITES.apellidos,
    MENSAJES.apellidosVacios,
    MENSAJES.apellidosDemasiadoLargos,
    FORMATO_NOMBRE,
    MENSAJES.apellidosFormatoInvalido,
  )

export const validarArea = (valor) =>
  textoObligatorio(
    valor,
    LIMITES.area,
    MENSAJES.areaVacia,
    MENSAJES.areaDemasiadoLarga,
    CON_LETRA,
    MENSAJES.areaFormatoInvalido,
  )

export function validarRol(valor) {
  if (vacio(valor)) return MENSAJES.rolVacio
  return esUnoDe(OPCIONES_ROL, valor) ? null : MENSAJES.rolInvalido
}

export function validarCodigoPatrimonial(valor) {
  const codigo = normalizarCodigo(valor)
  if (codigo === '') return MENSAJES.codigoPatrimonialVacio
  const valido = codigo.length <= LIMITES.codigoPatrimonial && FORMATO_CODIGO.test(codigo)
  return valido ? null : MENSAJES.codigoPatrimonialInvalido
}

export const validarNombreEquipo = (valor) =>
  textoObligatorio(
    valor,
    LIMITES.nombreEquipo,
    MENSAJES.equipoNombreVacio,
    MENSAJES.equipoNombreDemasiadoLargo,
    CON_LETRA_O_NUMERO,
    MENSAJES.equipoNombreFormatoInvalido,
  )

export const validarMarca = (valor) =>
  textoObligatorio(
    valor,
    LIMITES.marca,
    MENSAJES.marcaVacia,
    MENSAJES.marcaDemasiadoLarga,
    CON_LETRA_O_NUMERO,
    MENSAJES.marcaFormatoInvalido,
  )

export function validarCategoria(valor) {
  if (vacio(valor)) return MENSAJES.categoriaVacia
  return CATEGORIAS.some((categoria) => categoria.nombre === valor)
    ? null
    : MENSAJES.categoriaInvalida
}

export const tieneErrores = (errores) => Object.values(errores).some(Boolean)

export const validarLogin = ({ correo, contrasena }) => ({
  correo: validarCorreo(correo),
  contrasena: validarContrasenaLogin(contrasena),
})

export const validarUsuario = ({ nombres, apellidos, correo, area, rol, contrasena }) => ({
  nombres: validarNombres(nombres),
  apellidos: validarApellidos(apellidos),
  correo: validarCorreo(correo, { mensajeVacio: MENSAJES.correoUsuarioVacio }),
  area: validarArea(area),
  rol: validarRol(rol),
  contrasena: validarContrasenaInicial(contrasena),
})

/** Al editar, el correo no cambia y la contraseña no se toca. */
export const validarUsuarioEdicion = ({ nombres, apellidos, area, rol }) => ({
  nombres: validarNombres(nombres),
  apellidos: validarApellidos(apellidos),
  area: validarArea(area),
  rol: validarRol(rol),
})

const datosDeEquipo = ({ nombre, categoria, marca }) => ({
  nombre: validarNombreEquipo(nombre),
  categoria: validarCategoria(categoria),
  marca: validarMarca(marca),
})

export const validarEquipo = (valores) => ({
  codigoPatrimonial: validarCodigoPatrimonial(valores.codigoPatrimonial),
  ...datosDeEquipo(valores),
})

/** El código patrimonial no se modifica: es la identidad del equipo. */
export const validarEquipoEdicion = datosDeEquipo

// ---- Fechas (dd/mm/aaaa en pantalla; RN-04 con los mismos mensajes del backend)

const comparable = ({ anio, mes, dia }) => anio * 10000 + mes * 100 + dia

/** Error de una fecha escrita: vacía o con formato inválido; null si es una fecha real. */
function errorDeFecha(texto, mensajeVacio) {
  if (vacio(texto)) return mensajeVacio
  return parsearFecha(texto) ? null : TEXTOS.fechaFormatoInvalido
}

export function validarFechaPrestamo(texto, ahora = new Date()) {
  const error = errorDeFecha(texto, MENSAJES.fechaPrestamoVacia)
  if (error) return error
  const esPasada = comparable(parsearFecha(texto)) < comparable(parsearFecha(hoyEnLima(ahora)))
  return esPasada ? MENSAJES.fechaPrestamoPasada : null
}

/** RN-04: la devolución prevista es estrictamente posterior al préstamo. */
export function validarFechaDevolucion(texto, fechaPrestamo) {
  const error = errorDeFecha(texto, MENSAJES.fechaDevolucionVacia)
  if (error) return error
  const prestamo = parsearFecha(fechaPrestamo)
  if (!prestamo) return null // el error está en la fecha del préstamo
  return comparable(parsearFecha(texto)) <= comparable(prestamo)
    ? MENSAJES.fechaDevolucionNoPosterior
    : null
}

export function validarEquipoElegido(valor) {
  return vacio(valor) ? MENSAJES.equipoVacio : null
}

export const validarPrestamo = ({ equipoId, fechaPrestamo, fechaDevolucion }, ahora) => ({
  equipoId: validarEquipoElegido(equipoId),
  fechaPrestamo: validarFechaPrestamo(fechaPrestamo, ahora),
  fechaDevolucion: validarFechaDevolucion(fechaDevolucion, fechaPrestamo),
})

export const validarPrestamoDirecto = (valores, ahora) => ({
  usuarioId: vacio(valores.usuarioId) ? MENSAJES.colaboradorVacio : null,
  ...validarPrestamo(valores, ahora),
})

/** RN-10: las observaciones son obligatorias. La fecha real: desde el préstamo y hasta hoy. */
export function validarDevolucion(
  { observaciones, fechaDevolucionReal },
  { fechaPrestamo, ahora },
) {
  const errorFecha = errorDeFecha(fechaDevolucionReal, MENSAJES.fechaDevolucionVacia)
  let fecha = errorFecha
  if (!fecha) {
    const real = comparable(parsearFecha(fechaDevolucionReal))
    if (real > comparable(parsearFecha(hoyEnLima(ahora))))
      fecha = MENSAJES.fechaDevolucionRealFutura
    else if (fechaPrestamo && real < comparable(parsearFecha(fechaPrestamo)))
      fecha = MENSAJES.fechaDevolucionRealAnterior
  }
  return {
    fechaDevolucionReal: fecha,
    observaciones: textoObligatorio(
      observaciones,
      LIMITES.observaciones,
      MENSAJES.observacionesVacias,
      MENSAJES.observacionesDemasiadoLargas,
    ),
  }
}

export const validarRechazo = ({ motivo }) => ({
  motivo: (motivo ?? '').trim().length > LIMITES.motivo ? MENSAJES.motivoDemasiadoLargo : null,
})
