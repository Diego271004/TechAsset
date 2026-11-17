import { matchPath } from 'react-router-dom'
import { TEXTOS } from '../constants/messages.js'
import { RUTAS } from '../constants/rutas.js'

const PADRE_DE = { '/usuarios/nuevo': '/usuarios' }
const tituloDe = (ruta) => RUTAS.find((r) => r.ruta === ruta)?.titulo ?? ''

export function migasDe(pathname, rol) {
  const pantalla = RUTAS.find((r) => matchPath({ path: r.ruta, end: true }, pathname))
  if (!pantalla) return [{ texto: TEXTOS.paginaNoEncontrada }]
  if (!pantalla.roles.includes(rol)) return [{ texto: TEXTOS.sinPermisoTitulo }]
  const padre = PADRE_DE[pantalla.ruta]
  return padre ? [{ texto: tituloDe(padre), ruta: padre }, { texto: pantalla.titulo }] : []
}

export function seccionActualDe(pathname, rol) {
  const pantalla = RUTAS.find((r) => matchPath({ path: r.ruta, end: true }, pathname))
  if (!pantalla) return TEXTOS.paginaNoEncontrada
  if (!pantalla.roles.includes(rol)) return TEXTOS.sinPermisoTitulo
  return null
}
