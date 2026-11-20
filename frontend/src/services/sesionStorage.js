import { esUuid } from '../utils/identificadores.js'

export const SESION_STORAGE_KEY = 'techasset.sesion'
export const PREFIJO_BORRADOR = 'techasset.borrador.'

export function guardarSesion(sesion) {
  try {
    sessionStorage.setItem(SESION_STORAGE_KEY, JSON.stringify(sesion))
  } catch {
    // Sin almacenamiento de sesión la pantalla sigue funcionando
  }
}

export function leerSesion(ahora = Date.now()) {
  try {
    const texto = sessionStorage.getItem(SESION_STORAGE_KEY)
    if (!texto) return null
    const sesion = JSON.parse(texto)
    const valida =
      typeof sesion?.token === 'string' &&
      esUuid(sesion.usuarioId) &&
      typeof sesion.nombreCompleto === 'string' &&
      typeof sesion.rol === 'string' &&
      Date.parse(sesion.expiraEn) > ahora
    return valida ? sesion : null
  } catch {
    return null
  }
}

export function borrarSesion() {
  try {
    sessionStorage.removeItem(SESION_STORAGE_KEY)
  } catch {
    // Sin almacenamiento de sesión la pantalla sigue funcionando
  }
}

export const obtenerToken = () => leerSesion()?.token ?? null

// --- Borradores de formularios (se conservan si la sesión expira; se borran al enviar con éxito y al cerrar sesión a voluntad)

// Un campo cuyo nombre sugiere un secreto NUNCA se guarda, aunque el formulario no lo haya excluido.
const NOMBRE_SENSIBLE = /contrase|clave|password|secret|token/i

/** Los valores sin los campos que parecen secretos (contraseñas, claves, tokens). */
export function sinCamposSensibles(valores) {
  return Object.fromEntries(
    Object.entries(valores ?? {}).filter(([campo]) => !NOMBRE_SENSIBLE.test(campo)),
  )
}

const claveDeBorrador = (ruta) => `${PREFIJO_BORRADOR}${ruta}`

/** Guarda lo escrito en el formulario de `ruta`, atado a la persona que lo escribe (otra persona no lo recupera). */
export function guardarBorrador(ruta, usuarioId, valores) {
  try {
    const guardado = { usuarioId, valores: sinCamposSensibles(valores), guardadoEn: Date.now() }
    sessionStorage.setItem(claveDeBorrador(ruta), JSON.stringify(guardado))
  } catch {
    // Sin almacenamiento de sesión el borrador simplemente no se conserva
  }
}

/** Los valores guardados para `ruta`, o null si no hay, están dañados o son de otra persona (en ese caso se borran). */
export function leerBorrador(ruta, usuarioId) {
  try {
    const texto = sessionStorage.getItem(claveDeBorrador(ruta))
    if (!texto) return null
    const guardado = JSON.parse(texto)
    const propio = guardado?.usuarioId === usuarioId
    const valido = propio && guardado.valores && typeof guardado.valores === 'object'
    if (!valido) {
      borrarBorrador(ruta)
      return null
    }
    return sinCamposSensibles(guardado.valores)
  } catch {
    return null
  }
}

export function borrarBorrador(ruta) {
  try {
    sessionStorage.removeItem(claveDeBorrador(ruta))
  } catch {
    // Sin almacenamiento de sesión no hay nada que borrar
  }
}

/** Borra todos los borradores: se usa al cerrar sesión por voluntad propia (al expirar se conservan). */
export function borrarBorradores() {
  try {
    const claves = []
    for (let i = 0; i < sessionStorage.length; i += 1) {
      const clave = sessionStorage.key(i)
      if (clave?.startsWith(PREFIJO_BORRADOR)) claves.push(clave)
    }
    claves.forEach((clave) => sessionStorage.removeItem(clave))
  } catch {
    // Sin almacenamiento de sesión no hay nada que borrar
  }
}
