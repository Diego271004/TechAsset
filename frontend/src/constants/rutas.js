import { TEXTOS } from './messages.js'
import { ROLES } from './navegacion.js'

const { administrador, responsable, colaborador } = ROLES

export const RUTAS = Object.freeze([
  {
    ruta: '/dashboard',
    titulo: TEXTOS.tituloDashboard,
    roles: [administrador, responsable, colaborador],
  },
  { ruta: '/ayuda', titulo: TEXTOS.tituloAyuda, roles: [administrador, responsable, colaborador] },
  { ruta: '/usuarios', titulo: TEXTOS.tituloUsuarios, roles: [administrador] },
  { ruta: '/usuarios/nuevo', titulo: TEXTOS.tituloRegistrarUsuario, roles: [administrador] },
])
