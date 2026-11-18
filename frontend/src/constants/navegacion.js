export const ROLES = Object.freeze({
  administrador: 'Administrador',
  responsable: 'ResponsableTecnologia',
  colaborador: 'Colaborador',
})

export const NOMBRE_DE_ROL = Object.freeze({
  Administrador: 'Administrador',
  ResponsableTecnologia: 'Responsable de Tecnología',
  Colaborador: 'Colaborador',
})

export const OPCIONES_ROL = Object.keys(NOMBRE_DE_ROL).map((valor) => ({
  valor,
  etiqueta: NOMBRE_DE_ROL[valor],
}))

const INICIO = { ruta: '/dashboard', texto: 'Inicio', icono: 'dashboard', exacta: true }
const AYUDA = { ruta: '/ayuda', texto: 'Ayuda', icono: 'ayuda', exacta: true }
const USUARIOS = { ruta: '/usuarios', texto: 'Usuarios', icono: 'usuarios', exacta: false }
const EQUIPOS = { ruta: '/equipos', texto: 'Equipos', icono: 'equipos', exacta: false }
const REPORTES = { ruta: '/reportes', texto: 'Reportes', icono: 'reportes', exacta: false }
const MOVIMIENTOS = {
  ruta: '/movimientos',
  texto: 'Movimientos',
  icono: 'historial',
  exacta: false,
}
const PRESTAMOS = { ruta: '/prestamos', texto: 'Préstamos', icono: 'prestamos', exacta: false }

export const MENU_POR_ROL = Object.freeze({
  [ROLES.administrador]: [INICIO, USUARIOS, EQUIPOS, PRESTAMOS, REPORTES, MOVIMIENTOS, AYUDA],
  [ROLES.responsable]: [INICIO, EQUIPOS, PRESTAMOS, REPORTES, AYUDA],
  [ROLES.colaborador]: [INICIO, EQUIPOS, PRESTAMOS, AYUDA],
})

export const RUTA_INICIAL_POR_ROL = Object.freeze({
  [ROLES.administrador]: '/dashboard',
  [ROLES.responsable]: '/dashboard',
  [ROLES.colaborador]: '/dashboard',
})
