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
const USUARIOS = { ruta: '/usuarios', texto: 'Usuarios', icono: 'usuarios', exacta: false }

export const MENU_POR_ROL = Object.freeze({
  [ROLES.administrador]: [INICIO, USUARIOS],
  [ROLES.responsable]: [INICIO],
  [ROLES.colaborador]: [INICIO],
})

export const RUTA_INICIAL_POR_ROL = Object.freeze({
  [ROLES.administrador]: '/dashboard',
  [ROLES.responsable]: '/dashboard',
  [ROLES.colaborador]: '/dashboard',
})
