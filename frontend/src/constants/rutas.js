import { TEXTOS } from './messages.js'
import { ROLES } from './navegacion.js'
import { TEXTOS_MOVIMIENTO, TEXTOS_REPORTE } from './textosSalida.js'
import { TEXTOS_EQUIPO, TEXTOS_PRESTAMO, TEXTOS_USUARIO } from './textosEntrada.js'

const { administrador, responsable, colaborador } = ROLES
const todos = [administrador, responsable, colaborador]
const gestion = [administrador, responsable]

// `contextual`: la pantalla se abre desde otra (un botón de una lista), no desde el menú.
export const RUTAS = Object.freeze([
  { ruta: '/dashboard', titulo: TEXTOS.tituloDashboard, roles: todos },
  { ruta: '/ayuda', titulo: TEXTOS.tituloAyuda, roles: todos },
  { ruta: '/usuarios', titulo: TEXTOS.tituloUsuarios, roles: [administrador] },
  {
    ruta: '/usuarios/nuevo',
    titulo: TEXTOS.tituloRegistrarUsuario,
    roles: [administrador],
    contextual: true,
  },
  {
    ruta: '/usuarios/:id/editar',
    titulo: TEXTOS_USUARIO.tituloEditar,
    roles: [administrador],
    contextual: true,
  },
  { ruta: '/equipos', titulo: TEXTOS_EQUIPO.titulo, roles: todos },
  {
    ruta: '/equipos/nuevo',
    titulo: TEXTOS_EQUIPO.tituloRegistrar,
    roles: gestion,
    contextual: true,
  },
  {
    ruta: '/equipos/:id/editar',
    titulo: TEXTOS_EQUIPO.tituloEditar,
    roles: gestion,
    contextual: true,
  },
  { ruta: '/prestamos', titulo: TEXTOS_PRESTAMO.titulo, roles: todos },
  { ruta: '/reportes', titulo: TEXTOS_REPORTE.titulo, roles: gestion },
  { ruta: '/movimientos', titulo: TEXTOS_MOVIMIENTO.titulo, roles: [administrador] },
  {
    ruta: '/prestamos/nuevo',
    titulo: TEXTOS_PRESTAMO.tituloSolicitar,
    roles: [responsable, colaborador],
    contextual: true,
  },
  {
    ruta: '/prestamos/:id/devolver',
    titulo: TEXTOS_PRESTAMO.tituloDevolucion,
    roles: [responsable],
    contextual: true,
  },
])
