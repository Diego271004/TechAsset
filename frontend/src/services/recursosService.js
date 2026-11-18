import { llamarApi } from './llamarApi.js'

/** Arma «?a=1&b=2» con los parámetros que tienen valor (los vacíos no se envían). */
export function consulta(parametros = {}) {
  const busqueda = new URLSearchParams()
  for (const [clave, valor] of Object.entries(parametros)) {
    if (valor !== undefined && valor !== null && valor !== '') busqueda.set(clave, String(valor))
  }
  const texto = busqueda.toString()
  return texto ? `?${texto}` : ''
}

const enviar = (metodo, ruta, cuerpo, { signal } = {}) =>
  llamarApi(ruta, { method: metodo, body: cuerpo, signal })

// ---- Usuarios (RF-01 a RF-04; solo el Administrador)
export const listarUsuarios = (filtro, { signal } = {}) =>
  llamarApi(`/usuarios${consulta(filtro)}`, { signal })
export const obtenerUsuario = (id, { signal } = {}) => llamarApi(`/usuarios/${id}`, { signal })
export const crearUsuario = (usuario, opciones) => enviar('POST', '/usuarios', usuario, opciones)
export const actualizarUsuario = (id, datos, opciones) =>
  enviar('PUT', `/usuarios/${id}`, datos, opciones)
export const cambiarEstadoUsuario = (id, habilitado, opciones) =>
  enviar('PATCH', `/usuarios/${id}/estado`, { habilitado }, opciones)

// ---- Equipos (RF-05 a RF-08)
export const listarEquipos = (filtro, { signal } = {}) =>
  llamarApi(`/equipos${consulta(filtro)}`, { signal })
export const obtenerEquipo = (id, { signal } = {}) => llamarApi(`/equipos/${id}`, { signal })
export const crearEquipo = (equipo, opciones) => enviar('POST', '/equipos', equipo, opciones)
export const actualizarEquipo = (id, datos, opciones) =>
  enviar('PUT', `/equipos/${id}`, datos, opciones)
export const cambiarEstadoEquipo = (id, estado, opciones) =>
  enviar('PATCH', `/equipos/${id}/estado`, { estado }, opciones)

// ---- Préstamos (RF-09 a RF-12)
export const listarPrestamos = (filtro, { signal } = {}) =>
  llamarApi(`/prestamos${consulta(filtro)}`, { signal })
export const obtenerPrestamo = (id, { signal } = {}) => llamarApi(`/prestamos/${id}`, { signal })
export const solicitarPrestamo = (datos, opciones) => enviar('POST', '/prestamos', datos, opciones)
export const registrarPrestamoDirecto = (datos, opciones) =>
  enviar('POST', '/prestamos/directo', datos, opciones)
export const aprobarPrestamo = (id, opciones) =>
  enviar('POST', `/prestamos/${id}/aprobar`, undefined, opciones)
export const rechazarPrestamo = (id, motivo, opciones) =>
  enviar('POST', `/prestamos/${id}/rechazar`, { motivo }, opciones)
export const devolverPrestamo = (id, datos, opciones) =>
  enviar('POST', `/prestamos/${id}/devolucion`, datos, opciones)

/** Colaboradores habilitados para elegir a quién se registra un préstamo directo (solo el Responsable). */
export const buscarColaboradores = (texto, { signal } = {}) =>
  llamarApi(`/colaboradores${consulta({ texto })}`, { signal })

// ---- Historial de movimientos (RF-17; solo el Administrador)
export const listarMovimientos = (filtro, { signal } = {}) =>
  llamarApi(`/movimientos${consulta(filtro)}`, { signal })

// ---- Dashboard y reportes (RF-13 a RF-16; Administrador y Responsable)
export const obtenerDashboard = ({ signal } = {}) => llamarApi('/reportes/dashboard', { signal })
export const equiposPorEstado = ({ signal } = {}) =>
  llamarApi('/reportes/equipos-por-estado', { signal })
export const equiposMasUtilizados = (limite = 5, { signal } = {}) =>
  llamarApi(`/reportes/equipos-mas-utilizados${consulta({ limite })}`, { signal })
export const prestamosPorArea = ({ signal } = {}) =>
  llamarApi('/reportes/prestamos-por-area', { signal })
