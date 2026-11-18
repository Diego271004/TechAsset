/** Estados del equipo y del préstamo (decisión de diseño del caso). El texto siempre acompaña al icono y al color. */
export const ESTADOS_EQUIPO = Object.freeze([
  { id: 'disponible', texto: 'Disponible', detalle: 'Se puede solicitar.' },
  { id: 'prestado', texto: 'Prestado', detalle: 'Lo tiene alguien. Nadie más puede pedirlo.' },
  { id: 'mantenimiento', texto: 'Mantenimiento', detalle: 'En reparación. No se presta.' },
  { id: 'baja', texto: 'Baja', detalle: 'Fuera de uso. No se presta y su historial se conserva.' },
])

export const ESTADOS_PRESTAMO = Object.freeze([
  {
    id: 'pendiente',
    texto: 'Pendiente',
    detalle: 'El colaborador lo pidió y espera la respuesta de Tecnología.',
  },
  { id: 'activo', texto: 'Activo', detalle: 'Aprobado: el equipo está con el colaborador.' },
  {
    id: 'devuelto',
    texto: 'Devuelto',
    detalle: 'El equipo volvió y se anotaron las observaciones.',
  },
])

/**
 * Estados a los que se puede pasar a mano desde cada uno (espejo de Equipo.CambiarEstado del Domain). «Prestado» no
 * figura: solo cambia al aprobar o devolver un préstamo. «Baja» es terminal.
 */
export const TRANSICIONES_DE_EQUIPO = Object.freeze({
  Disponible: ['Mantenimiento', 'Baja'],
  Mantenimiento: ['Disponible', 'Baja'],
})
