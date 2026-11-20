// Texto del bloque nuevo de Inicio (Administrador y Responsable): lo que pide atención y el estado del inventario.
export const TEXTOS_INICIO = Object.freeze({
  atencion: 'Para revisar hoy',
  vencidos: (cantidad) =>
    cantidad === 1 ? '1 préstamo vencido' : `${cantidad} préstamos vencidos`,
  sinVencidos: 'Ningún préstamo está vencido.',
  sinVencidosDetalle: 'Todos los equipos prestados vuelven dentro de su plazo.',
  debiaVolver: (fecha) => `Debía volver el ${fecha}`,
  conPersona: (persona) => `Lo tiene ${persona}`,
  masVencidos: (cantidad) => (cantidad === 1 ? 'y 1 más' : `y ${cantidad} más`),
  verActivos: 'Ver préstamos activos',
  estante: 'Estado del inventario',
  estanteDescripcion: 'Cada recuadro es un equipo. Entra a uno para verlo en el inventario.',
  errorEstante: 'No se pudo cargar el estado del inventario.',
  cargando: 'Cargando el estado del inventario',
  leyenda: ['Disponible', 'Prestado', 'Vencido', 'Mantenimiento', 'Baja'],
})

// Cuántos vencidos se listan con nombre; el resto se resume en «y N más».
export const VENCIDOS_VISIBLES = 3
